import type { Response } from "express";

type TResponse<T> = {
  statusCode: number;
  success: boolean;
  message: string;
  data?: T;
  error?: unknown;
};

const sendResponse = <T>(res: Response, response: TResponse<T>) => {
  const { statusCode, ...responseData } = response;

  return res.status(statusCode).json(responseData);
};

export default sendResponse;
