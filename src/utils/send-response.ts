import type { Response } from "express";

type TReponse<T> = {
  statusCode: number;
  success: boolean;
  message: string;
  data?: T;
  error?: any;
};

const sendResponse = <T>(res: Response, response: TReponse<T>) => {
  const { statusCode, ...responseData } = response;

  return res.status(statusCode).json(responseData);
};

export default sendResponse;
