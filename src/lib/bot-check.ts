/**
 * Keeps scripts out of the sign-in and sign-up forms with an ALTCHA
 * proof-of-work challenge: self-hosted, no third party and no tracking.
 * The browser has to do a little work before the server looks at the form.
 */
import { createHmac } from "node:crypto";
import { createChallenge, randomInt, verifySolution } from "altcha-lib";
import { deriveKey } from "altcha-lib/algorithms/pbkdf2";

const ALGORITHM = "PBKDF2/SHA-256";
/** PBKDF2 iterations per attempt, and the range the answer is picked from. */
const COST = 1_000;
const MIN_COUNTER = 1_000;
const MAX_COUNTER = 3_000;
const LIFETIME_MS = 10 * 60 * 1000;

/** Solutions already spent, until they would have expired anyway. Per server instance. */
const spent = new Map<string, number>();

/** On unless switched off, e.g. for an installation served over plain HTTP. */
export function botCheckEnabled(): boolean {
  return process.env.BOT_CHECK !== "off";
}

/** Separate keys for the two signatures, both derived from the session secret. */
function key(purpose: string): string {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET is not set");
  return createHmac("sha256", secret).update(`altcha:${purpose}`).digest("hex");
}

export function createBotChallenge() {
  return createChallenge({
    algorithm: ALGORITHM,
    cost: COST,
    counter: randomInt(MAX_COUNTER, MIN_COUNTER),
    deriveKey,
    expiresAt: new Date(Date.now() + LIFETIME_MS),
    hmacSignatureSecret: key("challenge"),
    hmacKeySignatureSecret: key("solution"),
  });
}

/** True for a correct, unexpired solution that has not been used before. */
export async function passesBotCheck(payload: unknown): Promise<boolean> {
  if (!botCheckEnabled()) return true;
  if (typeof payload !== "string" || payload.length > 4_000) return false;
  try {
    const { challenge, solution } = JSON.parse(Buffer.from(payload, "base64").toString("utf8"));
    const result = await verifySolution({
      challenge,
      solution,
      deriveKey,
      hmacSignatureSecret: key("challenge"),
      hmacKeySignatureSecret: key("solution"),
    });
    if (!result.verified) return false;

    const now = Date.now();
    for (const [signature, until] of spent) if (until <= now) spent.delete(signature);
    if (spent.has(challenge.signature)) return false;
    spent.set(challenge.signature, now + LIFETIME_MS);
    return true;
  } catch {
    return false;
  }
}
