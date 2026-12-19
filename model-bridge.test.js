const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { spawn } = require("node:child_process");
const { once } = require("node:events");

test("model bridge validates results before returning extracted fields", { skip: process.env.DAYASAGAR_TEST_BRIDGE !== "1" }, async t => {
  let answer = { property: "5 BHK villa", intent: "visit" };
  let sent;
  const mock = http.createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    sent = JSON.parse(body);
    response.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(answer) } }] }));
  });
  mock.listen(8087, "127.0.0.1");
  await once(mock, "listening");
  t.after(() => mock.close());

  const server = spawn(process.execPath, ["server.js"], {
    cwd: __dirname, env: { ...process.env, DAYASAGAR_LLAMA_CPP: "1" }, stdio: ["ignore", "pipe", "pipe"]
  });
  t.after(() => server.kill());
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => { throw Error("Demo server could not start."); })
  ]);
  const request = () => fetch("http://127.0.0.1:3100/extract", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ inquiry: "Could we see the villa on Sunday?" })
  });
  const result = await request();
  assert.deepEqual(await result.json(), answer);
  assert.equal(sent.response_format.type, "json_schema");
  assert.equal(sent.messages[1].content, "Could we see the villa on Sunday?");
  answer = { property: "8 BHK", intent: "visit" };
  assert.equal((await request()).status, 502);
});
