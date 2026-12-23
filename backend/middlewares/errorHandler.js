function notFound(req, res) { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Endpoint não encontrado.' } }); }
function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status = Number.isInteger(error.status) ? error.status : 500;
  const code = error.code || 'INTERNAL_ERROR';
  const message = status >= 500 && !error.code ? 'Ocorreu um erro interno. Tente novamente.' : error.message;
  if (status >= 500) console.error('[VoxFlow]', error);
  res.status(status).json({ error: { code, message, ...(error.details ? { details: error.details } : {}) } });
}
module.exports = { notFound, errorHandler };
