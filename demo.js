const samples = {
  visit: ["Asha", "asha@example.com", "I'm interested in a 5 BHK villa. Can we visit this Saturday?"],
  pricing: ["Dev", "dev@example.com", "Can you share the price and floor plan for a 3 BHK?"],
  browse: ["Noor", "noor@example.com", "I'm just browsing 2 BHK homes for now."],
  irrelevant: ["Sam", "sam@example.com", "We offer SEO services and backlinks for your website."]
};
const crm = createWorkflow();
const get = id => document.getElementById(id);
const modelConfig = location.protocol === "http:"
  ? fetch("/model").then(response => response.json()).catch(() => ({}))
  : Promise.resolve({});
modelConfig.then(config => {
  if (config.enabled) get("mode").textContent = "Extraction mode · " + config.name;
});

function loadSample() {
  const [name, email, inquiry] = samples[get("sample").value];
  get("name").value = name;
  get("email").value = email;
  get("inquiry").value = inquiry;
  get("consent").checked = ["visit", "pricing"].includes(get("sample").value);
}

function render() {
  get("clock").textContent = "Demo clock · +" + crm.hours + " hours";
  const list = get("records");
  list.replaceChildren();
  const visible = crm.records.filter(row => row.stage !== "Archived" || get("archive").checked);
  if (!visible.length) list.textContent = "No inquiries in this view.";
  for (const row of visible) {
    const item = document.createElement("article");
    const heading = document.createElement("strong");
    heading.textContent = row.name + " · " + row.property;
    const details = document.createElement("p");
    details.textContent = row.stage + " · " + row.owner + (row.duplicates ? " · " + row.duplicates + " duplicate(s) merged" : "");
    const followUp = document.createElement("p");
    if (row.followUp) followUp.textContent = "Simulated message: " + row.followUp;
    else if (row.closed) followUp.textContent = "Buyer replied. Scheduled follow-up stopped.";
    else if (row.due !== null) followUp.textContent = "Follow-up scheduled for hour " + row.due + ".";
    else followUp.textContent = "No automated follow-up scheduled.";
    item.append(heading, details, followUp);
    if (!row.closed && row.due !== null && !row.followUp) {
      const reply = document.createElement("button");
      reply.type = "button";
      reply.textContent = "Simulate buyer reply";
      reply.addEventListener("click", () => { crm.markReplied(row.id); render(); });
      item.append(reply);
    }
    list.append(item);
  }
}

document.querySelector("form").addEventListener("submit", async event => {
  event.preventDefault();
  const input = {
    name: get("name").value.trim(), email: get("email").value,
    inquiry: get("inquiry").value.trim(), consent: get("consent").checked
  };
  if (!input.name || !input.inquiry) {
    get("result").textContent = "Enter a name and an inquiry.";
    return;
  }
  get("submit").disabled = true;
  get("result").textContent = "Reading inquiry…";
  try {
    let extracted = extract(input.inquiry);
    let source = "Offline rules";
    const config = await modelConfig;
    if (config.enabled) {
      try {
        const response = await fetch("/extract", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ inquiry: input.inquiry })
        });
        if (!response.ok) throw Error("Model unavailable");
        extracted = await response.json();
        source = "LLM · " + config.name;
      } catch {
        source = "Offline fallback · model unavailable";
      }
    }
    const { record, action } = crm.submit(input, extracted);
    get("result").textContent = source + " → " + record.property + " / " + record.intent + " → " + action + " #" + record.id + " · " + record.stage;
    render();
  } finally {
    get("submit").disabled = false;
  }
});
get("sample").addEventListener("change", loadSample);
get("archive").addEventListener("change", render);
get("advance").addEventListener("click", () => {
  const count = crm.advance(24);
  get("events").textContent = count ? count + " follow-up(s) logged in the simulator." : "No new follow-ups were due.";
  render();
});
loadSample();
render();
