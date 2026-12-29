import { test } from "node:test";
import assert from "node:assert/strict";
import { textMetrics, validateInput, localResult, executeTask, exportResults } from "../src/workflow.mjs";

test("input validation and metrics", () => {
  assert.equal(textMetrics(" Hello world ").words, 2);
  assert.match(validateInput(" ", ["email"]), /source text/i);
  assert.match(validateInput("x".repeat(12001), ["email"]), /limit/i);
  assert.match(validateInput("text", []), /select/i);
  assert.match(validateInput("text", ["fake"]), /valid/i);
  assert.equal(validateInput("text", ["email"]), "");
});
test("local outputs use supplied facts without fetching", async () => {
  const text = "The release is Friday. Testing is complete.";
  const email = localResult("email", text);
  assert.match(email, /release is Friday/);
  const result = await executeTask({ task: "summarize", text, mode: "local", fetchImpl: () => { throw Error("network forbidden"); } });
  assert.equal(result.source, "local");
  assert.match(result.result, /Testing is complete/);
});
test("AI and server demo outcomes preserve real source status", async () => {
  for (let source of ["ai", "demo", "unexpected"]) {
    const result = await executeTask({ task: "keypoints", text: "hello", mode: "ai", apiBase: "https://example.com", fetchImpl: async (url, options) => {
      assert.equal(url, "https://example.com/keypoints");
      assert.deepEqual(JSON.parse(options.body), { text: "hello" });
      return { ok: true, json: async () => ({ result: "example output", source }) };
    }});
    assert.equal(result.source, source === "unexpected" ? "unknown" : source);
  }
});
test("rejects malformed, empty, failed, and cancelled responses", async () => {
  for (const response of [{ ok: true, json: async () => ({result:""}) }, {ok:false,status:500,json:async()=>({error:"Unavailable"})}, {ok:true,json:async()=>{throw Error("bad")}}]) {
    await assert.rejects(executeTask({ task:"email",text:"hello",mode:"ai",fetchImpl:async()=>response }));
  }
  const controller = new AbortController(); controller.abort();
  await assert.rejects(executeTask({task:"email",text:"hello",mode:"local",signal:controller.signal}), {name:"AbortError"});
});
test("export includes successful results and provenance only", () => {
  const markdown = exportResults([{task:"email",status:"done",source:"local",result:"Draft"}, {task:"keypoints",status:"error",error:"secret"}]);
  assert.match(markdown,/Source: Local preview/); assert.match(markdown,/Draft/); assert.doesNotMatch(markdown,/secret/);
});
