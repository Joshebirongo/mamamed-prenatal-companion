export const notFoundHandler = (req, res) => res.status(404).json({ status: 'error', message: 'Route not found.' });

export const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error?.type === 'entity.parse.failed' || (error instanceof SyntaxError && error.status === 400 && 'body' in error)) {
    return res.status(400).json({ status: 'error', message: 'Invalid JSON request body.' });
  }
  if (['SequelizeValidationError', 'SequelizeUniqueConstraintError'].includes(error?.name)) {
    return res.status(400).json({ status: 'error', message: 'The submitted data is invalid or conflicts with an existing record.' });
  }
  const code = Number.isInteger(error?.statusCode) && error.statusCode >= 400 && error.statusCode < 500 ? error.statusCode : 500;
  return res.status(code).json({ status: 'error', message: code < 500 ? error.message : 'An unexpected error occurred.' });
};