// src/middlewares/validate-request.ts
import type { Request, RequestHandler } from "express";
import type { ZodType } from "zod";

interface RequestSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

type RequestPart = "body" | "query" | "params";

// In Express 5, req.query is a getter-only property,
// so we overwrite it safely using Object.defineProperty
const assignParsed = (req: Request, key: RequestPart, value: unknown): void => {
  Object.defineProperty(req, key, {
    value,
    writable: true,
    configurable: true,
    enumerable: true,
  });
};

// Validation middleware factory: validates body, query and params against Zod schemas
export const validateRequest = ({
  body,
  query,
  params,
}: RequestSchemas): RequestHandler => {
  // Validation order: params first, so an invalid :id is caught before the body
  const schemas: [RequestPart, ZodType | undefined][] = [
    ["params", params],
    ["query", query],
    ["body", body],
  ];

  return (req, _res, next) => {
    for (const [key, schema] of schemas) {
      // Skip parts that have no schema defined
      if (!schema) continue;

      const result = schema.safeParse(req[key]);

      // Forward the ZodError to the global error handler
      if (!result.success) {
        return next(result.error);
      }

      // Replace the raw input with the parsed data (coerced, defaulted, stripped)
      assignParsed(req, key, result.data);
    }

    next();
  };
};

export default validateRequest;
