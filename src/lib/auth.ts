import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/infrastructure/db/client";
import { accounts, sessions, users, verifications } from "@/infrastructure/db/schema";

/** Set ALLOW_SIGNUP=false to close registration; invitation links keep working. */
export const signupAllowed = () => process.env.ALLOW_SIGNUP !== "false";

/**
 * The auth HTTP routes are deliberately not mounted: sign-in and sign-up go
 * through server actions, which apply the signup rule and login throttling.
 */
export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user: users, session: sessions, account: accounts, verification: verifications },
  }),
  emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128 },
  user: {
    additionalFields: {
      firstName: { type: "string", required: true },
      lastName: { type: "string", required: true },
    },
  },
  session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
  advanced: { cookiePrefix: "stative-boards", database: { generateId: () => crypto.randomUUID() } },
  telemetry: { enabled: false },
  plugins: [nextCookies()],
});
