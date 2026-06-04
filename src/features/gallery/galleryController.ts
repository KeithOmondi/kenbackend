import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { pool } from '../../config/db';
import { catchAsync } from '../../utils/catchAsync';
import { AppError } from '../../utils/AppError';
import { uploadToCloudinary } from '../../config/cloudinary';

// Zod validation configuration tailored to look at parsed text fields from FormData
const galleryItemSchema = z.object({
  label: z.string().trim().min(3, 'Label description must be at least 3 characters long'),
  caption: z.string().trim().min(10, 'Caption detailing farm event context must be comprehensive'),
  category: z.string().trim().min(2, 'A distinct classification label category must be defined'),
  location_tag: z.string().trim().min(2, 'Regional location identification tracking parameters required')
});

/**
 * @desc    Get all gallery records with optional classification category filtering
 * @route   GET /api/v1/gallery
 * @access  Public
 */
export const getGalleryItems = catchAsync(async (req: Request, res: Response) => {
  const { category } = req.query;
  
  let queryText = 'SELECT id, image_url AS image, label, caption, category, location_tag AS location, created_at FROM farm_gallery_items WHERE is_active = true';
  const queryParams: unknown[] = [];

  if (category && category !== 'All') {
    queryText += ' AND category = $1';
    queryParams.push(category);
  }

  // Ordering by id DESC to show newest additions first on production timelines
  queryText += ' ORDER BY id DESC';
  const result = await pool.query(queryText, queryParams);

  res.status(200).json({
    status: 'success',
    results: result.rows.length,
    data: {
      items: result.rows
    }
  });
});

/**
 * @desc    Publish a new media record tracking update using integrated binary file uploads
 * @route   POST /api/v1/gallery
 * @access  Private/Admin
 */
export const addGalleryItem = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  // 1. Check for asset presence inside the request stream processed by Multer
  if (!req.file) {
    return next(new AppError('A valid image file asset upload is required for this gallery entry.', 400));
  }

  // 2. Validate concurrent text form inputs matching database tracking requirements
  const validationResult = galleryItemSchema.safeParse(req.body);
  if (!validationResult.success) {
    const firstIssueMessage = validationResult.error.issues[0]?.message || 'Invalid structural asset payload configurations.';
    return next(new AppError(firstIssueMessage, 400));
  }

  const { label, caption, category, location_tag } = validationResult.data;

  // 3. Pipe binary buffer array directly to Cloudinary sub-folders
  let uploadResult;
  try {
    uploadResult = await uploadToCloudinary(req.file, 'ken_mutua_farms/gallery');
  } catch (err) {
    return next(new AppError('Cloudinary asset stream storage allocation failed.', 502));
  }

  // 4. Record new entries safely using the structural remote secure optimization URL
  const secureImageUrl = uploadResult.secure_url;

  const queryText = `
    INSERT INTO farm_gallery_items (image_url, label, caption, category, location_tag)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, image_url AS image, label, caption, category, location_tag AS location, created_at
  `;

  const result = await pool.query(queryText, [secureImageUrl, label, caption, category, location_tag]);

  res.status(201).json({
    status: 'success',
    data: {
      item: result.rows[0]
    }
  });
});

/**
 * @desc    Modify fields or swap binary files for an existing gallery record
 * @route   PUT /api/v1/gallery/:id
 * @access  Private/Admin
 */
export const updateGalleryItem = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;

  // 1. Verify existence of target asset before initializing updates
  const checkQuery = 'SELECT id, image_url FROM farm_gallery_items WHERE id = $1 AND is_active = true';
  const checkResult = await pool.query(checkQuery, [id]);
  
  if (checkResult.rows.length === 0) {
    return next(new AppError('No active gallery item found matching the provided record index.', 404));
  }

  // 2. Validate textual properties payload
  const validationResult = galleryItemSchema.safeParse(req.body);
  if (!validationResult.success) {
    const firstIssueMessage = validationResult.error.issues[0]?.message || 'Invalid form text properties provided.';
    return next(new AppError(firstIssueMessage, 400));
  }

  const { label, caption, category, location_tag } = validationResult.data;
  let secureImageUrl = checkResult.rows[0].image_url;

  // 3. Conditional Asset Processing: Overwrite image parameters only if a new file stream is present
  if (req.file) {
    try {
      const uploadResult = await uploadToCloudinary(req.file, 'ken_mutua_farms/gallery');
      secureImageUrl = uploadResult.secure_url;
    } catch (err) {
      return next(new AppError('Uploading new binary media asset payload to Cloudinary failed.', 502));
    }
  }

  // 4. Commit values down to relational columns
  const updateQuery = `
    UPDATE farm_gallery_items
    SET image_url = $1, label = $2, caption = $3, category = $4, location_tag = $5, updated_at = NOW()
    WHERE id = $6 AND is_active = true
    RETURNING id, image_url AS image, label, caption, category, location_tag AS location, created_at
  `;

  const result = await pool.query(updateQuery, [secureImageUrl, label, caption, category, location_tag, id]);

  res.status(200).json({
    status: 'success',
    data: {
      item: result.rows[0]
    }
  });
});

/**
 * @desc    Execute safe metadata soft-deletions on target timeline records
 * @route   DELETE /api/v1/gallery/:id
 * @access  Private/Admin
 */
export const deleteGalleryItem = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;

  const deleteQuery = `
    UPDATE farm_gallery_items
    SET is_active = false, updated_at = NOW()
    WHERE id = $1 AND is_active = true
    RETURNING id
  `;
  
  const result = await pool.query(deleteQuery, [id]);

  if (result.rows.length === 0) {
    return next(new AppError('Target asset record not found or already purged from live matrices.', 404));
  }

  // 204 No Content response layout for clean REST fulfillment
  res.status(204).json({
    status: 'success',
    data: null
  });
});