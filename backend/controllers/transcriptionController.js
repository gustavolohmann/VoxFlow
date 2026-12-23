const transcriptionService = require('../services/transcriptionService');
const { validateAudio } = require('../models/Transcription');
async function create(req, res) {
  validateAudio(req.file);
  const language = typeof req.body.language === 'string' ? req.body.language.trim() : '';
  if (language && !/^[a-z]{2,3}(-[A-Z]{2})?$/.test(language)) {
    const error = new Error('Informe um código de idioma válido, como pt ou en.'); error.status = 400; error.code = 'INVALID_LANGUAGE'; throw error;
  }
  const result = await transcriptionService.transcribe(req.file, language || null);
  res.status(200).json({ data: result, meta: { model: require('../config').transcriptionModel } });
}
module.exports = { create };
