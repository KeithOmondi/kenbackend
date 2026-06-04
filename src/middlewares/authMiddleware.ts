import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { catchAsync } from '../utils/catchAsync';


// Define the payload contract locally for clean, self-contained verification types
export interface DecodedUser {
  id: string | number;
  role?: string;
}

/**
 * Protects routes by validating the incoming Bearer Access Token
 */
export const protect = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  let token: string | undefined;

  // 1. Extract token from the Authorization header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // 2. If no token is provided, deny access
  if (!token) {
    return next(new AppError('You are not logged in. Please log in to gain access.', 401));
  }

  // 3. Verify the token signature and integrity
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as DecodedUser;
    
    // 4. Attach the user payload to the request object safely
    req.user = {
      id: decoded.id,
      role: decoded.role,
    };
    
    next();
  } catch (error) {
    // Intercept explicit JWT exceptions cleanly
    if (error instanceof jwt.TokenExpiredError) {
      return next(new AppError('Your session has expired. Please refresh your token.', 401));
    }
    return next(new AppError('Invalid token. Access denied.', 401));
  }
});

/**
 * Restricts access to specific user roles (Role-Based Access Control)
 * Must be mounted AFTER the protect middleware
 */
export const restrictTo = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !req.user.role || !roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }
    next();
  };
};