const AppError = require('./AppError');
const ALLOWED_TYPES = new Set(['audio/mpeg','audio/mp3','audio/mp4','audio/m4a','audio/wav','audio/x-wav','audio/webm','audio/ogg','audio/flac','audio/x-m4a','video/mp4','video/webm']);
function validateAudio(file) {
  if (!file) throw new AppError(400, 'AUDIO_REQUIRED', 'Selecione um arquivo de áudio para transcrever.');
  if (!ALLOWED_TYPES.has(file.mimetype)) throw new AppError(415, 'UNSUPPORTED_AUDIO', 'Formato não suportado. Use MP3, MP4/M4A, WAV, WebM, OGG ou FLAC.');
}
function normalizeTranscript({ text, language, duration }) { return { text: String(text || '').trim(), language: language || null, duration: Number.isFinite(duration) ? duration : null }; }
module.exports = { validateAudio, normalizeTranscript };
