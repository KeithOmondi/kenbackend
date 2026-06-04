import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { AppError } from './utils/AppError';
import { globalErrorHandler } from './middlewares/errorMiddleware';
import { env } from './config/env';
import cookieParser from 'cookie-parser';
import authRoutes from "./features/auth/authRoutes"
import contactRouter from './features/contact/contactRoutes';
import galleryRoutes from "./features/gallery/galleryRoutes"
import heroRouter from './features/hero/heroRoutes';
import storyRouter from './features/story/storyRoutes';
import servicesRouter from './features/service/servicesRoutes';
import coverageRouter from './features/coverage/coverageRoutes';



const app: Application = express();

// ---------------- CORS (BEFORE Security Middleware) ----------------
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "Accept",
      "idempotency-key",  
    ],
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'success',
    message: 'Server is healthy and running smoothly',
  });
});

app.use("/api/v1/auth", authRoutes)
app.use('/api/v1/contact', contactRouter);
app.use("/api/v1/gallery", galleryRoutes)
app.use('/api/v1/hero', heroRouter);
app.use('/api/v1/story', storyRouter);
app.use('/api/v1/services', servicesRouter);
app.use('/api/v1/coverage', coverageRouter);

// --- Catch-all route handler for undefined paths ---
// --- Catch-all route handler for undefined paths ---
// --- Catch-all route handler for undefined paths ---
app.use((req: Request, res: Response, next: NextFunction) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

// --- Register Centralized Error Handling Middleware ---
app.use(globalErrorHandler);

export default app;