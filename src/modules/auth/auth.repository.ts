// src/modules/auth/auth.repository.ts
import pool from "../../config/database.js";
import type { CreateUserInput, IPublicUser, IUser } from "./auth.interface.js";

// Static column list (no user input) so the password hash is never selected by accident
const PUBLIC_COLUMNS = "id, name, email, role, created_at, updated_at";

// Includes the password hash, only for login verification
const getUserByEmail = async (email: string): Promise<IUser | undefined> => {
  const result = await pool.query<IUser>(
    "SELECT * FROM users WHERE email = $1",
    [email],
  );

  return result.rows[0];
};

// Used by the auth middleware, so no password hash is needed
const getUserById = async (id: number): Promise<IPublicUser | undefined> => {
  const result = await pool.query<IPublicUser>(
    `SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = $1`,
    [id],
  );

  return result.rows[0];
};

const createUser = async (payload: CreateUserInput): Promise<IPublicUser> => {
  const result = await pool.query<IPublicUser>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING ${PUBLIC_COLUMNS}`,
    [payload.name, payload.email, payload.password, payload.role],
  );

  const user = result.rows[0];

  // An INSERT ... RETURNING always yields a row, so this is purely defensive
  if (!user) throw new Error("User insert did not return a row");

  return user;
};

export const authRepository = {
  getUserByEmail,
  getUserById,
  createUser,
};
