import type { TJwtPayload } from "../../modules/auth/auth.interface.ts";

declare global {
  namespace Express {
    interface Request {
      user?: TJwtPayload;
    }
  }
}

export {};
