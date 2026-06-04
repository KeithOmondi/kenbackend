import { Request, Response, NextFunction } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { AppError } from '../../utils/AppError';
import { pool } from '../../config/db';

// ─── Get all coverage data (public) ─────────────────────────────────────────
export const getCoverage = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const [mainRes, countiesRes] = await Promise.all([
    pool.query('SELECT * FROM coverage_main LIMIT 1'),
    pool.query('SELECT * FROM coverage_counties ORDER BY sort_order ASC')
  ]);
  if (!mainRes.rows[0]) return next(new AppError('Coverage content not found', 404));
  res.status(200).json({
    status: 'success',
    data: {
      main: mainRes.rows[0],
      counties: countiesRes.rows
    }
  });
});

// ─── Update main content (protected) ────────────────────────────────────────
export const updateCoverageMain = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { quote, body, stats } = req.body;
  const existing = await pool.query('SELECT id FROM coverage_main LIMIT 1');
  if (!existing.rows[0]) return next(new AppError('Coverage main not found', 404));
  const result = await pool.query(
    `UPDATE coverage_main SET
       quote = COALESCE($1, quote),
       body  = COALESCE($2, body),
       stats = COALESCE($3, stats),
       updated_at = NOW()
     WHERE id = $4
     RETURNING *`,
    [quote, body, stats, existing.rows[0].id]
  );
  res.status(200).json({ status: 'success', data: { main: result.rows[0] } });
});

// ─── Counties CRUD ──────────────────────────────────────────────────────────
export const createCounty = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { county_name, items, sort_order } = req.body;
  if (!county_name || !items) return next(new AppError('Missing county_name or items', 400));
  const result = await pool.query(
    `INSERT INTO coverage_counties (county_name, items, sort_order)
     VALUES ($1, $2, $3) RETURNING *`,
    [county_name, items, sort_order ?? 0]
  );
  res.status(201).json({ status: 'success', data: { county: result.rows[0] } });
});

export const updateCounty = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const { county_name, items, sort_order } = req.body;
  const existing = await pool.query('SELECT id FROM coverage_counties WHERE id = $1', [id]);
  if (!existing.rows[0]) return next(new AppError('County not found', 404));
  const result = await pool.query(
    `UPDATE coverage_counties SET
       county_name = COALESCE($1, county_name),
       items       = COALESCE($2, items),
       sort_order  = COALESCE($3, sort_order),
       updated_at  = NOW()
     WHERE id = $4
     RETURNING *`,
    [county_name, items, sort_order, id]
  );
  res.status(200).json({ status: 'success', data: { county: result.rows[0] } });
});

export const deleteCounty = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const existing = await pool.query('SELECT id FROM coverage_counties WHERE id = $1', [id]);
  if (!existing.rows[0]) return next(new AppError('County not found', 404));
  await pool.query('DELETE FROM coverage_counties WHERE id = $1', [id]);
  res.status(204).send();
});