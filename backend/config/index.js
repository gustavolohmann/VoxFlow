const dotenv = require('dotenv');
dotenv.config();
const integer = (value, fallback) => Number.isInteger(Number(value)) ? Number(value) : fallback;
module.exports = Object.freeze({
  port: integer(process.env.PORT, 3000),
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  transcriptionModel: process.env.OPENAI_TRANSCRIPTION_MODEL || 'gpt-4o-mini-transcribe',
  maxAudioMb: Math.max(1, integer(process.env.MAX_AUDIO_MB, 25))
});
