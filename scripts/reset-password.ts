/**
 * Account recovery for the person who runs the server: sets a new temporary
 * password and signs the account out everywhere.
 *
 *   npm run reset-password -- --email person@example.com
 */
import { randomBytes } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { accounts, sessions, users } from "../src/infrastructure/db/schema";

async function main() {
  const at = process.argv.indexOf("--email");
  const email = at === -1 ? "" : (process.argv[at + 1] ?? "").trim().toLowerCase();
  if (!email) throw new Error("Usage: reset-password --email person@example.com");
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");

  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    const db = drizzle(pool);
    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (!user) throw new Error(`No account with the address ${email}`);

    const password = randomBytes(12).toString("base64url");
    const hash = await hashPassword(password);
    await db.transaction(async (tx) => {
      const updated = await tx
        .update(accounts)
        .set({ password: hash, updatedAt: new Date() })
        .where(and(eq(accounts.userId, user.id), eq(accounts.providerId, "credential")))
        .returning({ id: accounts.id });
      if (updated.length === 0) throw new Error("This account has no password sign-in");
      await tx.delete(sessions).where(eq(sessions.userId, user.id));
    });
    console.log(`Temporary password for ${email}: ${password}`);
    console.log("Change it in the account settings after signing in.");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
