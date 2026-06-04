import { Request, Response, NextFunction } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { AppError } from '../../utils/AppError';
import { pool } from '../../config/db';

// ─── Get all services (public) ──────────────────────────────────────────────
export const getServices = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const result = await pool.query(
    'SELECT * FROM services ORDER BY sort_order ASC'
  );
  res.status(200).json({
    status: 'success',
    data: { services: result.rows }
  });
});

// ─── Create service (protected) ─────────────────────────────────────────────
export const createService = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { icon, name, description, tags, highlight, sort_order } = req.body;
  if (!icon || !name || !description || !tags) {
    return next(new AppError('Missing required fields: icon, name, description, tags', 400));
  }
  const result = await pool.query(
    `INSERT INTO services (icon, name, description, tags, highlight, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [icon, name, description, tags, highlight ?? false, sort_order ?? 0]
  );
  res.status(201).json({ status: 'success', data: { service: result.rows[0] } });
});

// ─── Update service (protected) ─────────────────────────────────────────────
export const updateService = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const { icon, name, description, tags, highlight, sort_order } = req.body;
  const existing = await pool.query('SELECT id FROM services WHERE id = $1', [id]);
  if (!existing.rows[0]) return next(new AppError('Service not found', 404));

  const result = await pool.query(
    `UPDATE services SET
       icon        = COALESCE($1, icon),
       name        = COALESCE($2, name),
       description = COALESCE($3, description),
       tags        = COALESCE($4, tags),
       highlight   = COALESCE($5, highlight),
       sort_order  = COALESCE($6, sort_order),
       updated_at  = NOW()
     WHERE id = $7
     RETURNING *`,
    [icon, name, description, tags, highlight, sort_order, id]
  );
  res.status(200).json({ status: 'success', data: { service: result.rows[0] } });
});

// ─── Delete service (protected) ─────────────────────────────────────────────
export const deleteService = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const existing = await pool.query('SELECT id FROM services WHERE id = $1', [id]);
  if (!existing.rows[0]) return next(new AppError('Service not found', 404));
  await pool.query('DELETE FROM services WHERE id = $1', [id]);
  res.status(204).send();
});