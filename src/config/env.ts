import dotenv from "dotenv";
import { z } from "zod";
import type { SignOptions } from "jsonwebtoken";

// Load environment variables
dotenv.config();

// Define environment variables schema
const envSchema = z.object({
  PORT: z.string().default("5000"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z.string().min(1, "JWT_SECRET is required"),
  JWT_EXPIRES_IN: z.string().min(1, "JWT_EXPIRES_IN is required"),
});

// Validate environment variables
const parsedEnv = envSchema.safeParse(process.env);

// Handle validation errors
if (!parsedEnv.success) {
  console.error("\n❌ Invalid environment variables:");
  console.error(z.treeifyError(parsedEnv.error));
  process.exit(1);
}

// Export validated environment variables
export const env = {
  port: parsedEnv.data.PORT,
  database_url: parsedEnv.data.DATABASE_URL,
  jwt_secret: parsedEnv.data.JWT_SECRET,
  jwt_expires_in: parsedEnv.data.JWT_EXPIRES_IN as SignOptions["expiresIn"],
};
