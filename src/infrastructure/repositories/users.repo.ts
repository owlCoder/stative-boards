import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/infrastructure/db/client";
import { users } from "@/infrastructure/db/schema";
import type { UsersRepo } from "@/application/ports";
import { fullName, type UserDto } from "@/domain/types";

const dtoColumns = {
  id: users.id,
  firstName: users.firstName,
  lastName: users.lastName,
  email: users.email,
};

const findByIdCached = cache(async (id: string): Promise<UserDto | null> => {
  const rows = await db.select(dtoColumns).from(users).where(eq(users.id, id)).limit(1);
  return rows[0] ?? null;
});

export const usersRepo: UsersRepo = {
  findById: findByIdCached,

  async findByEmail(email) {
    const rows = await db.select(dtoColumns).from(users).where(eq(users.email, email)).limit(1);
    return rows[0] ?? null;
  },

  async updateProfile(id, patch) {
    await db.update(users).set({ ...patch, name: fullName(patch) }).where(eq(users.id, id));
  },
};
