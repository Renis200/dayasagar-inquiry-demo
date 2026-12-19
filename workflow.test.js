const test = require("node:test");
const assert = require("node:assert/strict");
const { extract, createWorkflow } = require("./workflow");

const submit = (crm, inquiry, consent = true) =>
  crm.submit({ name: "Asha", email: "asha@example.com", inquiry, consent }, extract(inquiry));

test("routes a villa viewing request, merges repeats and produces only one follow-up", () => {
  const crm = createWorkflow();
  const inquiry = "Can I visit a 5 BHK villa this Saturday?";
  const { record } = submit(crm, inquiry);
  assert.equal(record.stage, "Priority buyer");
  assert.equal(record.property, "5 BHK villa");
  assert.equal(submit(crm, inquiry).action, "Duplicate merged");
  assert.equal(crm.records.length, 1);
  assert.equal(crm.advance(1), 0);
  assert.equal(crm.advance(1), 1);
  assert.match(record.followUp, /site visit/);
  assert.equal(crm.advance(24), 0);
});

test("browse, archived, opted-out and replied inquiries produce no follow-up", () => {
  const crm = createWorkflow();
  assert.equal(submit(crm, "Just browsing a 2 BHK; no visit planned").record.stage, "Browsing");
  assert.equal(submit(crm, "We sell SEO services").record.stage, "Archived");
  assert.equal(submit(crm, "What is the price for a 3 BHK?", false).record.due, null);
  const { record } = submit(crm, "Can I visit a 3 BHK?");
  crm.markReplied(record.id);
  assert.equal(crm.advance(48), 0);
});

test("inquiries for more than one property leave property unspecified", () => {
  assert.deepEqual(extract("Do you have pricing for a 2 BHK or 3 BHK?"), {
    property: "Unspecified", intent: "pricing"
  });
});
