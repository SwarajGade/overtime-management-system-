import { z } from "zod";
import { PERMISSION_GROUPS } from "../types/permissions";

const permissionCodes = Object.values(PERMISSION_GROUPS).flat();
const accessSchema = {
  employeeId: z.number().int().positive("Select an employee"),
  permissions: z.array(z.enum(permissionCodes)),
  departmentIds: z.array(z.number().int().positive()),
  employeeIds: z.array(z.number().int().positive()),
};

export const roleSchema = z.enum([
  "ADMIN",
  "SUPERVISOR",
  "PRODUCTION_MANAGER",
  "GENERAL_MANAGER",
  "MANAGEMENT",
]);

const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must contain at least 3 characters")
  .max(50, "Username cannot exceed 50 characters")
  .regex(
    /^[a-zA-Z0-9._-]+$/,
    "Only letters, numbers, dots, underscores and hyphens are allowed"
  );

const fullNameSchema = z
  .string()
  .trim()
  .min(1, "Full name is required")
  .max(150, "Full name cannot exceed 150 characters");

const emailSchema = z
  .string()
  .trim()
  .max(150, "Email cannot exceed 150 characters")
  .refine(
    (value) =>
      value === "" || z.email().safeParse(value).success,
    "Enter a valid email address"
  );

export const passwordRequirements = "Use at least 8 characters with a letter, a number, and a special character.";

export const passwordSchema = z
  .string()
  .min(8, "Password must contain at least 8 characters")
  .max(72, "Password is too long")
  .refine(
    (value) => /\p{L}/u.test(value) && /\p{Nd}/u.test(value) && /[\p{P}\p{S}]/u.test(value),
    passwordRequirements
  )
  .refine(
    (value) => new TextEncoder().encode(value).length <= 72,
    "Password cannot exceed 72 UTF-8 bytes"
  );

export const createUserSchema = z
  .object({
    username: usernameSchema,
    fullName: fullNameSchema,
    email: emailSchema,
    role: roleSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    ...accessSchema,
  })
  .refine(
    (data) => data.password === data.confirmPassword,
    {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }
  );

export const updateUserSchema = z.object({
  fullName: fullNameSchema,
  email: emailSchema,
  role: roleSchema,
  ...accessSchema,
});

export const resetPasswordSchema = z
  .object({
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine(
    (data) => data.newPassword === data.confirmPassword,
    {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }
  );

export type CreateUserFormValues = z.infer<
  typeof createUserSchema
>;

export type UpdateUserFormValues = z.infer<
  typeof updateUserSchema
>;

export type ResetPasswordFormValues = z.infer<
  typeof resetPasswordSchema
>;
