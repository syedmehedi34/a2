// src / modules / auth / auth.interface.ts;
import type z from "zod";
import type { authValidation } from "./auth.validation.js";

export const USER_ROLES = ["attendee", "organizer"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface IUser {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export interface ISignUpResponse extends Omit<IUser, "password"> {}

export interface ISignInResponse {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: UserRole;
  };
}

export type TJwtPayload = z.infer<typeof authValidation.jwtPayloadSchema>;
export type SignUpBody = z.infer<typeof authValidation.signUpSchema.body>;
export type SignInBody = z.infer<typeof authValidation.signInSchema.body>;
