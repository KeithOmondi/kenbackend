import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { catchAsync } from '../../utils/catchAsync';
import { AppError } from '../../utils/AppError';
import { pool } from '../../config/db';
import { sendToken } from '../../utils/sendToken';
import { env } from '../../config/env';
import { DecodedUser } from '../../middlewares/authMiddleware';

/**
 * @desc    Register a new user
 * @route   POST /api/v1/auth/register
 */
export const register = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { name, email, password } = req.body;

  // 1. Basic validation
  if (!name || !email || !password) {
    return next(new AppError('Please provide name, email, and password', 400));
  }

  // 2. Check if user already exists in PostgreSQL database
  const userCheck = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (userCheck.rows.length > 0) {
    return next(new AppError('Email is already registered', 400));
  }

  // 3. Hash the password
  const salt = await bcrypt.genSalt(12);
  const hashedPassword = await bcrypt.hash(password, salt);

  // 4. Insert user into the database (defaulting role to 'user')
  const newUser = await pool.query(
    'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
    [name, email, hashedPassword, 'user']
  );

  const user = newUser.rows[0];

  // 5. Generate and send tokens (Corrected statusCode typo from 211 to 201)
  sendToken(user, 201, res); 
});

/**
 * @desc    Login existing user
 * @route   POST /api/v1/auth/login
 */
export const login = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { email, password } = req.body;

  // 1. Check if email and password exist
  if (!email || !password) {
    return next(new AppError('Please provide email and password', 400));
  }

  // 2. Fetch user and explicitly check password existence
  const userQuery = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = userQuery.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return next(new AppError('Incorrect email or password', 401));
  }

  // 3. If everything is correct, send tokens to client
  sendToken(
    { id: user.id, email: user.email, role: user.role },
    200,
    res
  );
});

/**
 * @desc    Get new access token using the HttpOnly Refresh Token cookie
 * @route   POST /api/v1/auth/refresh
 */
export const refreshToken = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  // 1. Get the refresh token from secure incoming cookies
  const token = req.cookies?.refreshToken;

  if (!token) {
    return next(new AppError('No refresh token found. Please sign in again.', 401));
  }

  try {
    // 2. Verify the token signature against the Refresh Secret
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET) as DecodedUser;

    // 3. Check if user still exists in the database
    const userQuery = await pool.query('SELECT id, email, role FROM users WHERE id = $1', [decoded.id]);
    const user = userQuery.rows[0];

    if (!user) {
      return next(new AppError('The user belonging to this token no longer exists.', 401));
    }

    // 4. Everything is fine, issue a brand new short-lived Access Token
    const accessToken = jwt.sign(
      { id: user.id, role: user.role },
      env.JWT_ACCESS_SECRET,
      { expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'] } // Fixed: Typecasted to satisfy SignOptions overload contract
    );

    res.status(200).json({
      status: 'success',
      accessToken
    });
  } catch (error) {
    return next(new AppError('Invalid or expired refresh token. Please sign in again.', 401));
  }
});


export const getMe = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const userQuery = await pool.query(
    'SELECT id, name, email, role FROM users WHERE id = $1',
    [req.user?.id]
  );
  const user = userQuery.rows[0];

  if (!user) {
    return next(new AppError('User not found', 404));
  }

  const accessToken = jwt.sign(
    { id: user.id, role: user.role },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'] }
  );

  res.status(200).json({
    status: 'success',
    accessToken,
    data: { user },
  });
});

/**
 * @desc    Logout user by clearing the HttpOnly cookie
 * @route   POST /api/v1/auth/logout
 */
export const logout = catchAsync(async (req: Request, res: Response) => {
  res.cookie('refreshToken', 'loggedout', {
    expires: new Date(Date.now() + 10 * 1000), // expires in 10 seconds
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.NODE_ENV === 'production' ? 'strict' : 'lax',
  });

  res.status(200).json({
    status: 'success',
    message: 'User logged out cleanly'
  });
});