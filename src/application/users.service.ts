import type { UpdateProfileInput } from "@/domain/validation/user.schema";
import type { UserDto } from "@/domain/types";
import { usersRepo } from "@/infrastructure/repositories/users.repo";
import { fail, ok, type ActionResult } from "@/lib/action-result";

export const usersService = {
  getById: (id: string) => usersRepo.findById(id),
  getByEmail: (email: string) => usersRepo.findByEmail(email),

  async updateMyProfile(userId: string, input: UpdateProfileInput): Promise<ActionResult<UserDto>> {
    const existing = await usersRepo.findById(userId);
    if (!existing) return fail("Korisnik ne postoji");
    const email = input.email ?? existing.email;
    if (email !== existing.email) {
      const other = await usersRepo.findByEmail(email);
      if (other && other.id !== userId) return fail("Nalog sa ovom email adresom već postoji");
    }
    const patch = { firstName: input.firstName, lastName: input.lastName, email };
    await usersRepo.updateProfile(userId, patch);
    return ok({ id: userId, ...patch });
  },
};
