import { Request, Response, NextFunction } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { AppError } from '../../utils/AppError';
import { pool } from '../../config/db';

// ─── Get both origin and timeline ────────────────────────────────────────────
export const getStoryContent = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const [originRes, timelineRes] = await Promise.all([
    pool.query('SELECT * FROM story_content LIMIT 1'),
    pool.query('SELECT * FROM story_timeline ORDER BY sort_order ASC')
  ]);

  if (!originRes.rows[0]) {
    return next(new AppError('Story content not found', 404));
  }

  res.status(200).json({
    status: 'success',
    data: {
      origin: originRes.rows[0],
      timeline: timelineRes.rows
    }
  });
});

// ─── Update origin section (protected) ───────────────────────────────────────
export const updateOriginContent = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { origin_label, origin_title, origin_emphasis, origin_body, origin_quote, origin_detail } = req.body;

  const existing = await pool.query('SELECT id FROM story_content LIMIT 1');
  if (!existing.rows[0]) return next(new AppError('Story content not found', 404));

  const result = await pool.query(
    `UPDATE story_content SET
       origin_label    = COALESCE($1, origin_label),
       origin_title    = COALESCE($2, origin_title),
       origin_emphasis = COALESCE($3, origin_emphasis),
       origin_body     = COALESCE($4, origin_body),
       origin_quote    = COALESCE($5, origin_quote),
       origin_detail   = COALESCE($6, origin_detail),
       updated_at      = NOW()
     WHERE id = $7
     RETURNING *`,
    [origin_label, origin_title, origin_emphasis, origin_body, origin_quote, origin_detail, existing.rows[0].id]
  );

  res.status(200).json({ status: 'success', data: { origin: result.rows[0] } });
});

// ─── Timeline CRUD ──────────────────────────────────────────────────────────
export const createTimelineEntry = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { year, heading, description, tag, dot, active, is_now, sort_order } = req.body;

  if (!year || !heading || !description || !tag || !dot) {
    return next(new AppError('Missing required fields: year, heading, description, tag, dot', 400));
  }

  const result = await pool.query(
    `INSERT INTO story_timeline (year, heading, description, tag, dot, active, is_now, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [year, heading, description, tag, dot, active ?? false, is_now ?? false, sort_order ?? 0]
  );

  res.status(201).json({ status: 'success', data: { entry: result.rows[0] } });
});

export const updateTimelineEntry = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const { year, heading, description, tag, dot, active, is_now, sort_order } = req.body;

  const existing = await pool.query('SELECT id FROM story_timeline WHERE id = $1', [id]);
  if (!existing.rows[0]) return next(new AppError('Timeline entry not found', 404));

  const result = await pool.query(
    `UPDATE story_timeline SET
       year        = COALESCE($1, year),
       heading     = COALESCE($2, heading),
       description = COALESCE($3, description),
       tag         = COALESCE($4, tag),
       dot         = COALESCE($5, dot),
       active      = COALESCE($6, active),
       is_now      = COALESCE($7, is_now),
       sort_order  = COALESCE($8, sort_order)
     WHERE id = $9
     RETURNING *`,
    [year, heading, description, tag, dot, active, is_now, sort_order, id]
  );

  res.status(200).json({ status: 'success', data: { entry: result.rows[0] } });
});

export const deleteTimelineEntry = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const existing = await pool.query('SELECT id FROM story_timeline WHERE id = $1', [id]);
  if (!existing.rows[0]) return next(new AppError('Timeline entry not found', 404));

  await pool.query('DELETE FROM story_timeline WHERE id = $1', [id]);
  res.status(204).send();
});