import { Request, Response, NextFunction } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { AppError } from '../../utils/AppError';
import { pool } from '../../config/db';
import { uploadToCloudinary, deleteFromCloudinary } from '../../config/cloudinary';

/**
 * @desc  Get hero content (public)
 * @route GET /api/v1/hero
 */
export const getHeroContent = catchAsync(async (req: Request, res: Response) => {
  const result = await pool.query('SELECT * FROM hero_content LIMIT 1');
  const hero = result.rows[0];

  if (!hero) {
    return res.status(404).json({ status: 'fail', message: 'Hero content not found' });
  }

  res.status(200).json({
    status: 'success',
    data: { hero },
  });
});

/**
 * @desc  Update hero text fields (protected)
 * @route PATCH /api/v1/hero
 */
export const updateHeroContent = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const {
    tag_line,
    headline,
    headline_emphasis,
    subtitle,
    primary_btn_label,
    primary_btn_href,
    secondary_btn_label,
    secondary_btn_href,
    image_alt,
    counties,
  } = req.body;

  // Fetch existing row
  const existing = await pool.query('SELECT * FROM hero_content LIMIT 1');
  if (!existing.rows[0]) {
    return next(new AppError('Hero content not found', 404));
  }

  const current = existing.rows[0];

  const result = await pool.query(
    `UPDATE hero_content SET
      tag_line           = COALESCE($1, tag_line),
      headline           = COALESCE($2, headline),
      headline_emphasis  = COALESCE($3, headline_emphasis),
      subtitle           = COALESCE($4, subtitle),
      primary_btn_label  = COALESCE($5, primary_btn_label),
      primary_btn_href   = COALESCE($6, primary_btn_href),
      secondary_btn_label = COALESCE($7, secondary_btn_label),
      secondary_btn_href = COALESCE($8, secondary_btn_href),
      image_alt          = COALESCE($9, image_alt),
      counties           = COALESCE($10, counties),
      updated_at         = NOW()
    WHERE id = $11
    RETURNING *`,
    [
      tag_line        ?? null,
      headline        ?? null,
      headline_emphasis ?? null,
      subtitle        ?? null,
      primary_btn_label  ?? null,
      primary_btn_href   ?? null,
      secondary_btn_label ?? null,
      secondary_btn_href  ?? null,
      image_alt       ?? null,
      counties ? JSON.stringify(counties) : null,
      current.id,
    ]
  );

  res.status(200).json({
    status: 'success',
    data: { hero: result.rows[0] },
  });
});

/**
 * @desc  Upload hero image (protected)
 * @route PATCH /api/v1/hero/image
 */
export const updateHeroImage = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  if (!req.file) {
    return next(new AppError('Please upload an image file', 400));
  }

  const existing = await pool.query('SELECT * FROM hero_content LIMIT 1');
  if (!existing.rows[0]) {
    return next(new AppError('Hero content not found', 404));
  }

  const current = existing.rows[0];

  if (current.image_public_id) {
    await deleteFromCloudinary(current.image_public_id);
  }

  console.log('Cloudinary config:', {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key:    process.env.CLOUDINARY_API_KEY,
    secret_set: !!process.env.CLOUDINARY_API_SECRET,
    secret_len: process.env.CLOUDINARY_API_SECRET?.length,
  });

  console.log('Uploading file:', {
    originalname: req.file.originalname,
    mimetype:     req.file.mimetype,
    size:         req.file.size,
    folder:       'ken-mutua-farms/hero',
  });

  const uploaded = await uploadToCloudinary(req.file, 'ken-mutua-farms/hero');

  console.log('Cloudinary upload result:', {
    public_id:  uploaded.public_id,
    secure_url: uploaded.secure_url,
  });

  const result = await pool.query(
    `UPDATE hero_content SET
      image_url       = $1,
      image_public_id = $2,
      updated_at      = NOW()
    WHERE id = $3
    RETURNING *`,
    [uploaded.secure_url, uploaded.public_id, current.id]
  );

  res.status(200).json({
    status: 'success',
    data: { hero: result.rows[0] },
  });
});