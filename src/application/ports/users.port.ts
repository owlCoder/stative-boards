import type { UserDto } from "@/domain/types";

export interface UsersRepo {
  findById(id: string): Promise<UserDto | null>;
  findByEmail(email: string): Promise<UserDto | null>;
  updateProfile(id: string, patch: { firstName: string; lastName: string; email: string }): Promise<void>;
}
