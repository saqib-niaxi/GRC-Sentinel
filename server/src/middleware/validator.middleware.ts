import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';

/**
 * Middleware to check validation results
 * Use after express-validator checks
 */
export function validateRequest(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map((error) => {
      if (error.type === 'field') {
        return {
          field: error.path,
          message: error.msg,
        };
      }
      return { message: error.msg };
    });

    res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errorMessages,
    });
    return;
  }

  next();
}
