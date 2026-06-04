import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';

// Helper to format errors in Development environment
const sendErrorDev = (err: any, res: Response) => {
  res.status(err.statusCode || 500).json({
    status: err.status || 'error',
    error: err,
    message: err.message,
    stack: err.stack,
  });
};

// Helper to format errors in Production environment
const sendErrorProd = (err: any, res: Response) => {
  // Operational, trusted error: send clean message to client
  if (err.isOperational) {
    res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
    });
  } else {
    // Programming or other unknown error: don't leak details to user
    console.error('💥 CRITICAL PRODUCTION ERROR:', err);
    
    res.status(500).json({
      status: 'error',
      message: 'Something went very wrong on our end.',
    });
  }
};

// Central Express error handling middleware signature (4 parameters)
export const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  if (env.NODE_ENV === 'development') {
    sendErrorDev(err, res);
  } else {
    // Optional: Cast third-party library errors (like Postgres or Zod syntax errors) 
    // into AppError instances before passing to production renderer.
    let error = { ...err, message: err.message };
    
    sendErrorProd(error, res);
  }
};