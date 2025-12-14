import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';

export const validateRequest = (req: Request, res: Response, next: NextFunction) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map((error) => {
      if ('path' in error) {
        return `${error.path}: ${error.msg}`;
      }
      return error.msg;
    });

    return res.status(400).json({
      success: false,
      message: 'Dados inválidos',
      errors: errorMessages,
    });
  }

  next();
};
