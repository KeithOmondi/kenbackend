import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('8000').transform((val) => parseInt(val, 10)),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  
  DATABASE_URL: z.string({
    message: "DATABASE_URL is required to connect to PostgreSQL"
  }).url({ message: "DATABASE_URL must be a valid URL" }),

  FRONTEND_URL: z.string({
    message: "FRONTEND_URL is required for CORS configuration"
  }).url({ message: "FRONTEND_URL must be a valid URL" }),

  // --- JWT Configurations ---
  JWT_ACCESS_SECRET: z.string({ message: "JWT_ACCESS_SECRET is required" }).min(32),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  
  JWT_REFRESH_SECRET: z.string({ message: "JWT_REFRESH_SECRET is required" }).min(32),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  JWT_REFRESH_COOKIE_EXPIRES_IN: z.string().transform((val) => parseInt(val, 10)),

  // --- Cloudinary Configurations ---
  CLOUDINARY_CLOUD_NAME: z.string({ message: "CLOUDINARY_CLOUD_NAME is required" }),
  CLOUDINARY_API_KEY: z.string({ message: "CLOUDINARY_API_KEY is required" }),
  CLOUDINARY_API_SECRET: z.string({ message: "CLOUDINARY_API_SECRET is required" }),
});

const envServer = envSchema.safeParse(process.env);

if (!envServer.success) {
  console.error('❌ Invalid environment variables:');
  console.error(JSON.stringify(envServer.error.format(), null, 2));
  process.exit(1);
}

export const env = envServer.data;