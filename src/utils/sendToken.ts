import { Response } from 'express';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

// Define the payload contract for your tokens
interface TokenPayload {
  id: string | number;
  role?: string;
}

/**
 * Signs a JWT with the specified payload and secret configuration
 */
const signToken = (payload: TokenPayload, secret: string, expiresIn: string): string => {
  // Spreading {...payload} forces TypeScript to recognize it as a plain object,
  // and typecasting expiresIn ensures it matches jsonwebtoken's SignOptions contract.
  return jwt.sign({ ...payload }, secret, { 
    expiresIn: expiresIn as SignOptions['expiresIn'] 
  });
};

/**
 * Generates Access + Refresh tokens, embeds the refresh token in an HTTP-Only cookie,
 * and streams back a success payload.
 */
export const sendToken = (
  user: { id: string | number; email: string; role?: string },
  statusCode: number,
  res: Response
) => {
  const payload: TokenPayload = { id: user.id, role: user.role };

  // 1. Generate structural tokens
  const accessToken = signToken(payload, env.JWT_ACCESS_SECRET, env.JWT_ACCESS_EXPIRES_IN);
  const refreshToken = signToken(payload, env.JWT_REFRESH_SECRET, env.JWT_REFRESH_EXPIRES_IN);

  // 2. Build secure cookie configurations for the Refresh Token
  const cookieOptions = {
    expires: new Date(
      Date.now() + Number(env.JWT_REFRESH_COOKIE_EXPIRES_IN) * 24 * 60 * 60 * 1000 // Added Number() parsing safeguard
    ),
    httpOnly: true, // Prevents client-side scripts (XSS) from reading the cookie
    secure: env.NODE_ENV === 'production', // Sent only over HTTPS in production
    sameSite: (env.NODE_ENV === 'production' ? 'strict' : 'lax') as 'strict' | 'lax' | 'none', // CSRF mitigation
  };

  // 3. Mount the refresh token as a cookie payload
  res.cookie('refreshToken', refreshToken, cookieOptions);

  // 4. Return the data along with the short-lived access token in the response body
  res.status(statusCode).json({
    status: 'success',
    accessToken,
    data: {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    },
  });
};