// src/modules/auth/auth.service.ts
import bcrypt from "bcrypt";

import AppError from "../../utils/app-error.js";
import { generateToken } from "../../utils/jwt.js";
import type {
  IPublicUser,
  ISignInResponse,
  SignInBody,
  SignUpBody,
} from "./auth.interface.js";
import { authRepository } from "./auth.repository.js";

// Spec allows 8 to 12 salt rounds
const SALT_ROUNDS = 10;

// Compared against when the email does not exist, so login takes about the
// same time either way and attackers cannot discover which emails are registered
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("dummy-password", SALT_ROUNDS);

// PostgreSQL error code for a unique constraint violation
const PG_UNIQUE_VIOLATION = "23505";

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === PG_UNIQUE_VIOLATION;

const signUpUser = async (payload: SignUpBody): Promise<IPublicUser> => {
  // Cheap early check, so we skip the expensive bcrypt hash for known duplicates
  const existingUser = await authRepository.getUserByEmail(payload.email);
  if (existingUser) {
    throw new AppError("Email is already registered", 409);
  }

  const hashedPassword = await bcrypt.hash(payload.password, SALT_ROUNDS);

  try {
    return await authRepository.createUser({
      ...payload,
      password: hashedPassword,
    });
  } catch (error) {
    // Two simultaneous signups can both pass the check above; the DB constraint decides
    if (isUniqueViolation(error)) {
      throw new AppError("Email is already registered", 409);
    }
    throw error;
  }
};

const signInUser = async (payload: SignInBody): Promise<ISignInResponse> => {
  const user = await authRepository.getUserByEmail(payload.email);

  // Always run bcrypt, even for unknown emails, to keep response time consistent
  const isPasswordValid = await bcrypt.compare(
    payload.password,
    user?.password ?? DUMMY_PASSWORD_HASH,
  );

  // Same message for both failures, so attackers learn nothing about which part was wrong
  if (!user || !isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  const token = generateToken({ id: user.id, role: user.role });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = {
  signUpUser,
  signInUser,
};
