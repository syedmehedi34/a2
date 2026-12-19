// src/modules/auth/auth.interface.ts
import type { z } from "zod";

import type { USER_ROLES } from "./auth.constant.js";
import type { authValidation } from "./auth.validation.js";

// Union type derived from the constant: "attendee" | "organizer"
export type UserRole = (typeof USER_ROLES)[number];

// Full database row (includes the password hash, so keep it internal)
export interface IUser {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

// Safe version of a user that can be sent to clients
export type IPublicUser = Omit<IUser, "password">;

// Data needed to insert a new user (password must already be hashed)
export type CreateUserInput = Pick<
  IUser,
  "name" | "email" | "password" | "role"
>;

export interface ISignInResponse {
  token: string;
  user: Pick<IUser, "id" | "name" | "email" | "role">;
}

export type TJwtPayload = z.infer<typeof authValidation.jwtPayloadSchema>;
export type SignUpBody = z.infer<typeof authValidation.signUpSchema.body>;
export type SignInBody = z.infer<typeof authValidation.signInSchema.body>;
