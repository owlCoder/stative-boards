import assert from "node:assert/strict";
import test from "node:test";
import { solveChallenge } from "altcha-lib";
import { deriveKey } from "altcha-lib/algorithms/pbkdf2";
import { createBotChallenge, passesBotCheck } from "../src/lib/bot-check";

process.env.BETTER_AUTH_SECRET = "test-secret";

async function answer() {
  const challenge = await createBotChallenge();
  const solution = await solveChallenge({ challenge, deriveKey });
  assert.ok(solution);
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64");
  return { challenge, solution, payload: encode({ challenge, solution }), encode };
}

test("a solved challenge passes once", async () => {
  const { payload } = await answer();
  assert.equal(await passesBotCheck(payload), true);
  assert.equal(await passesBotCheck(payload), false);
});

test("missing, wrong and altered answers do not pass", async () => {
  const { challenge, solution, encode } = await answer();
  assert.equal(await passesBotCheck(undefined), false);
  assert.equal(await passesBotCheck("not base64 json"), false);
  assert.equal(await passesBotCheck(encode({ challenge, solution: { ...solution, derivedKey: "00".repeat(32) } })), false);
  const extended = { ...challenge, parameters: { ...challenge.parameters, expiresAt: challenge.parameters.expiresAt! + 3600 } };
  assert.equal(await passesBotCheck(encode({ challenge: extended, solution })), false);
});

test("the check can be switched off", async () => {
  process.env.BOT_CHECK = "off";
  assert.equal(await passesBotCheck(undefined), true);
  delete process.env.BOT_CHECK;
});
