import { z } from "zod";
import { USER_ROLES } from "./auth.interface.js";

const signUpSchema = {
  body: z.object({
    name: z.string().min(1),
    email: z.email(),
    password: z.string().min(1),
    role: z.enum(USER_ROLES).optional().default("attendee"),
  }),
};

const signInSchema = {
  body: z.object({
    email: z.email(),
    password: z.string().min(1),
  }),
};

const jwtPayloadSchema = z.object({
  id: z.number(),
  role: z.enum(USER_ROLES),
});

export const authValidation = {
  signUpSchema,
  signInSchema,
  jwtPayloadSchema,
};
