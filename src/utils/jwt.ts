// src/utils/jwt.ts
import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";

import { env } from "../config/env.js";
import type { TJwtPayload } from "../modules/auth/auth.interface.js";
import { authValidation } from "../modules/auth/auth.validation.js";
import AppError from "./app-error.js";

// Pinning the algorithm prevents algorithm-confusion attacks on verify
const JWT_ALGORITHM = "HS256";

// "undefined" is removed because exactOptionalPropertyTypes forbids passing it explicitly
type TExpiresIn = NonNullable<SignOptions["expiresIn"]>;

// Sign a short payload ({ id, role }) as required by the specification
export const generateToken = (payload: TJwtPayload): string => {
  const options: SignOptions = {
    algorithm: JWT_ALGORITHM,
    expiresIn: env.jwt_expires_in as TExpiresIn,
  };

  return jwt.sign(payload, env.jwt_secret, options);
};

// Verify signature and expiry, then make sure the payload has the expected shape
export const verifyToken = (token: string): TJwtPayload => {
  let decoded: unknown;

  try {
    decoded = jwt.verify(token, env.jwt_secret, {
      algorithms: [JWT_ALGORITHM],
    });
  } catch {
    throw new AppError(
      "Your session is invalid or has expired. Please log in again.",
      401,
    );
  }

  const parsed = authValidation.jwtPayloadSchema.safeParse(decoded);

  if (!parsed.success) {
    throw new AppError(
      "Invalid authentication token. Please log in again.",
      401,
    );
  }

  return parsed.data;
};
