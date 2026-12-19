import type { RequestHandler } from "express";
import type { ZodType } from "zod";

interface RequestSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

export const validateRequest = ({
  body,
  query,
  params,
}: RequestSchemas): RequestHandler => {
  return (req, _res, next) => {
    if (body) {
      const result = body.safeParse(req.body);

      if (!result.success) {
        return next(result.error);
      }

      req.body = result.data;
    }

    if (query) {
      const result = query.safeParse(req.query);

      if (!result.success) {
        return next(result.error);
      }
    }

    if (params) {
      const result = params.safeParse(req.params);

      if (!result.success) {
        return next(result.error);
      }
    }

    next();
  };
};

export default validateRequest;
