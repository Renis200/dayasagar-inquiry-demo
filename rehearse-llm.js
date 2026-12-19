const assert = require("node:assert/strict");
const { createWorkflow } = require("./workflow");

const samples = [
  ["Would someone be able to show us around a five-bedroom villa this Sunday?", "5 BHK villa", "visit", "Priority buyer"],
  ["What's the all-in amount for a three-bedroom apartment?", "3 BHK", "pricing", "Interested buyer"],
  ["We're only gathering ideas for a two-bedroom home and aren't ready to buy.", "2 BHK", "browse", "Browsing"],
  ["We sell backlinks and SEO packages for property company websites.", "Unspecified", "irrelevant", "Archived"]
];

async function run() {
  const crm = createWorkflow();
  const base = "http://127.0.0.1:3100";
  const config = await (await fetch(base + "/model")).json();
  assert.equal(config.enabled, true, "Start the demo with a model configured.");
  let failures = 0;
  for (const [inquiry, property, intent, stage] of samples) {
    const start = Date.now();
    const response = await fetch(base + "/extract", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ inquiry })
    });
    if (!response.ok) throw Error("Model extraction returned HTTP " + response.status);
    const extracted = await response.json();
    const { record } = crm.submit({ name: "Sample buyer", email: "test@example.com", inquiry, consent: true }, extracted);
    const pass = extracted.property === property && extracted.intent === intent && record.stage === stage;
    if (!pass) failures++;
    console.log(JSON.stringify({ pass, inquiry, extracted, stage: record.stage, elapsedMs: Date.now() - start }));
  }
  assert.equal(failures, 0, "One or more sample inquiries were routed incorrectly.");
}
run().catch(error => { console.error(error.message); process.exitCode = 1; });
