import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';

const MONGO_DUPLICATE_KEY = 11000;

export function notFound(req, res, next) {
  next(new AppError(404, 'NOT_FOUND', 'Route not found'));
}

/** Converts known library errors to an AppError. Returns null for anything unexpected. */
function toAppError(err) {
  if (err instanceof AppError) return err;

  if (err instanceof ZodError) {
    const fields = {};
    for (const issue of err.issues) {
      if (issue.path.length > 0) fields[issue.path.join('.')] ??= issue.message;
    }
    // Problems with the request as a whole belong to no single field.
    if (Object.keys(fields).length === 0) {
      return new AppError(400, 'VALIDATION_ERROR', err.issues[0].message);
    }
    return new AppError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields', fields);
  }

  if (err.code === MONGO_DUPLICATE_KEY) {
    const fields = {};
    for (const name of Object.keys(err.keyPattern ?? {})) {
      fields[name] = `This ${name} is already in use`;
    }
    return new AppError(409, 'DUPLICATE', 'That record already exists', fields);
  }

  if (err.type === 'entity.parse.failed') {
    return new AppError(400, 'VALIDATION_ERROR', 'Request body is not valid JSON');
  }

  // Other bad requests caught by Express itself, such as a body that is too large.
  if (err.status >= 400 && err.status < 500) {
    return new AppError(err.status, 'VALIDATION_ERROR', 'The request could not be read');
  }

  return null;
}

// Express recognises error handlers by their four parameters, so `next` must stay.
export function errorHandler(err, req, res, next) {
  let appError = toAppError(err);
  if (!appError) {
    console.error(err);
    appError = new AppError(500, 'INTERNAL', 'Something went wrong');
  }

  const { status, code, message, fields } = appError;
  res.status(status).json({ error: { code, message, fields } });
}
