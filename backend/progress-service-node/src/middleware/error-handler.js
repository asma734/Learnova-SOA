function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof SyntaxError && error.status === 400 && error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON invalide' });
  }
  if (error?.code === 11000) return res.status(400).json({ error: 'Progression déjà existante' });
  if (error?.status) return res.status(error.status).json({ error: error.message });
  return res.status(500).json({ error: 'Erreur interne' });
}

module.exports = errorHandler;
