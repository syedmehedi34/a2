// src/modules/auth/auth.repository.ts
import pool from "../../config/database.js";
import type { IUser } from "./auth.interface.js";
import type { SignUpBody } from "./auth.interface.js";

const getUserByEmail = async (email: string) => {
  const result = await pool.query<IUser>(
    "SELECT * FROM users WHERE email = $1",
    [email],
  );

  return result.rows[0];
};

const getUserById = async (id: number) => {
  const result = await pool.query<IUser>("SELECT * FROM users WHERE id = $1", [
    id,
  ]);

  return result.rows[0];
};

const createUser = async (payload: SignUpBody) => {
  const result = await pool.query<IUser>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [payload.name, payload.email, payload.password, payload.role],
  );

  return result.rows[0] ?? null;
};

export const authRepository = {
  getUserByEmail,
  getUserById,
  createUser,
};
