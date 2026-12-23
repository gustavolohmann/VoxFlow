const realtimeService = require('../services/realtimeService');
const AppError = require('../models/AppError');

async function createSession(req, res) {
  const language = typeof req.body.language === 'string' ? req.body.language.trim() : '';
  if (language && !/^[a-z]{2,3}$/.test(language)) {
    throw new AppError(400, 'INVALID_LANGUAGE', 'Informe um código de idioma válido, como pt ou en.');
  }
  const data = await realtimeService.createTranscriptionSecret(language || null);
  res.set('Cache-Control', 'no-store').json({ data });
}

module.exports = { createSession };
