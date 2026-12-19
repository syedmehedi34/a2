// src/modules/auth/auth.validation.ts
import { z } from "zod";

import { DEFAULT_USER_ROLE, USER_ROLES } from "./auth.constant.js";

// Normalize before validating so "  Sarah@X.com " and "sarah@x.com" are the same account
const emailField = z.string().trim().toLowerCase().pipe(z.email());

const signUpSchema = {
  body: z.object({
    name: z.string().trim().min(1).max(100),
    email: emailField,
    // bcrypt only reads the first 72 bytes, so longer input adds no security
    password: z.string().min(6).max(72),
    // Falls back to the default role when the field is missing
    role: z.enum(USER_ROLES).default(DEFAULT_USER_ROLE),
  }),
};

const signInSchema = {
  body: z.object({
    email: emailField,
    password: z.string().min(1),
  }),
};

// Shape of the data stored inside the JWT
const jwtPayloadSchema = z.object({
  id: z.number().int().positive(),
  role: z.enum(USER_ROLES),
});

export const authValidation = {
  signUpSchema,
  signInSchema,
  jwtPayloadSchema,
};
