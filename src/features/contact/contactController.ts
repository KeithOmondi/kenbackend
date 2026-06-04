import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { catchAsync } from '../../utils/catchAsync';
import { pool } from '../../config/db';
import { AppError } from '../../utils/AppError';

// 1. Structural validation schema mirroring frontend options
// 1. Structural validation schema mirroring frontend options
const inquirySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .min(2, "Name must be at least 2 characters long"),
    
  phone: z
    .string()
    .trim()
    .min(1, "Phone/WhatsApp number is required")
    .min(9, "Invalid contact signature format"),
    
  // Using .catch(null) or standard chaining ensures safety
  service: z.string().trim().nullable().optional(),
  message: z.string().trim().nullable().optional(),
});

/**
 * @desc    Submit a new contact or product order inquiry
 * @route   POST /api/v1/contact
 */
export const createInquiry = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  console.log('createInquiry hit:', req.body);

  const parsedBody = inquirySchema.safeParse(req.body);
  
  if (!parsedBody.success) {
    return next(new AppError('Invalid submission entries', 400));
  }

  const { name, phone, service, message } = parsedBody.data;

  const queryText = `
    INSERT INTO contact_inquiries (name, phone, service, message)
    VALUES ($1, $2, $3, $4)
    RETURNING id, name, phone, service, created_at
  `;
  
  const result = await pool.query(queryText, [name, phone, service || null, message || null]);
  console.log('DB insert result:', result.rows); // ← add this
  
  const savedInquiry = result.rows[0];

  res.status(201).json({
    status: 'success',
    message: 'Inquiry received successfully',
    data: { inquiry: savedInquiry }
  });
});

/**
 * @desc    Fetch all inquiries (Protected Admin feature tracking dashboard)
 * @route   GET /api/v1/contact
 */
export const getAllInquiries = catchAsync(async (req: Request, res: Response) => {
  const queryText = `SELECT * FROM contact_inquiries ORDER BY created_at DESC`;
  const result = await pool.query(queryText);

  res.status(200).json({
    status: 'success',
    results: result.rows.length,
    data: {
      inquiries: result.rows
    }
  });
});