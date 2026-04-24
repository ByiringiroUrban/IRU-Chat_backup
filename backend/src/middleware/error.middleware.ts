import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { ZodError } from "zod";
import { logger } from "../config/logger";

export const errorHandler = (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof ZodError) {
    return res.status(StatusCodes.BAD_REQUEST).json({
      message: "Validation failed",
      issues: error.issues
    });
  }

  logger.error("Unhandled error", { error });
  return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ message: "Internal server error" });
};
