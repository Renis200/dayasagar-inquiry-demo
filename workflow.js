const fields = {
  property: ["2 BHK", "3 BHK", "5 BHK villa", "Unspecified"],
  intent: ["visit", "pricing", "browse", "irrelevant", "unclear"]
};

function extract(inquiry) {
  const text = inquiry.toLowerCase();
  const products = [
    [/\b2\s*bhk\b/, "2 BHK"], [/\b3\s*bhk\b/, "3 BHK"],
    [/\b(?:5\s*bhk|villa)\b/, "5 BHK villa"]
  ].filter(([pattern]) => pattern.test(text));
  const property = products.length === 1 ? products[0][1] : "Unspecified";
  let intent = "unclear";
  if (/\b(just looking|just browsing|only browsing|no plans|not interested|no visit|not ready|not looking to|don'?t want)\b/.test(text)) intent = "browse";
  else if (/\b(visit|viewing|tour|site visit)\b/.test(text)) intent = "visit";
  else if (/\b(price|pricing|cost|availability|floor plan|budget|brochure)\b/.test(text)) intent = "pricing";
  else if (/\b(browsing|exploring|looking around)\b/.test(text)) intent = "browse";
  else if (property === "Unspecified" && /\b(backlinks|seo services|crypto investment|guest post)\b/.test(text)) intent = "irrelevant";
  return { property, intent };
}

function createWorkflow() {
  const records = [];
  let elapsedHours = 0;
  const routes = {
    visit: { stage: "Priority buyer", owner: "Sales", after: 2 },
    pricing: { stage: "Interested buyer", owner: "Sales", after: 24 },
    browse: { stage: "Browsing", owner: "Nurture" },
    irrelevant: { stage: "Archived", owner: "Review archive" },
    unclear: { stage: "Needs review", owner: "Intake" }
  };
  const templates = {
    visit: "Thanks for your inquiry about {property}. What days and times suit you for a site visit?",
    pricing: "Thanks for your inquiry about {property}. Could you share your preferred area and move-in timeline so our team can help?"
  };
  function submit(input, extracted) {
    const { property, intent } = extracted;
    const email = input.email.trim().toLowerCase();
    const signature = input.inquiry.trim().toLowerCase().replace(/\s+/g, " ");
    const existing = records.find(row => row.email === email && row.signature === signature);
    if (existing) {
      existing.duplicates += 1;
      return { record: existing, action: "Duplicate merged" };
    }
    const route = routes[intent];
    const record = {
      id: records.length + 1, name: input.name.trim(), email, signature, property, intent,
      stage: route.stage, owner: route.owner, duplicates: 0,
      due: input.consent && route.after ? elapsedHours + route.after : null,
      followUp: "", consent: input.consent, closed: false
    };
    records.unshift(record);
    return { record, action: intent === "irrelevant" ? "Moved to archive" : "CRM record created" };
  }
  function advance(hours) {
    elapsedHours += hours;
    let count = 0;
    for (const record of records) {
      if (record.closed || record.followUp || record.due === null || record.due > elapsedHours) continue;
      const property = record.property === "Unspecified" ? "our homes" : record.property;
      record.followUp = "Hi " + record.name + ", " + templates[record.intent].replace("{property}", property);
      count += 1;
    }
    return count;
  }
  function markReplied(id) {
    const record = records.find(row => row.id === id);
    if (record) record.closed = true;
  }
  return { records, submit, advance, markReplied, get hours() { return elapsedHours; } };
}

if (typeof module !== "undefined") module.exports = { fields, extract, createWorkflow };
