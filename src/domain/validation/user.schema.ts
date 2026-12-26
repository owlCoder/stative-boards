import { z } from "zod";

export const nameSchema = z.string().trim().min(1, "Obavezno polje").max(100);

export const emailSchema = z.string().trim().toLowerCase().email("Neispravna email adresa").max(255);

export const passwordSchema = z
  .string()
  .min(8, "Lozinka mora imati najmanje 8 znakova")
  .max(128, "Lozinka je predugačka");

export const registerSchema = z.object({
  firstName: nameSchema,
  lastName: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const updateProfileSchema = z.object({
  firstName: nameSchema,
  lastName: nameSchema,
  email: emailSchema.optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Unesite trenutnu lozinku"),
  newPassword: passwordSchema,
});
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Unesite lozinku"),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  token: z.string().min(1).max(200),
  password: passwordSchema,
});
