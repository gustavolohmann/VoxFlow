const AppError = require('../models/AppError');
const { normalizeTranscript } = require('../models/Transcription');
const config = require('../config');
async function transcribe(file, language) {
  if (!config.openaiApiKey) throw new AppError(503, 'TRANSCRIPTION_NOT_CONFIGURED', 'A transcrição ainda não está configurada. Adicione OPENAI_API_KEY ao arquivo .env do backend.');
  const form = new FormData();
  form.append('file', new Blob([file.buffer], { type: file.mimetype }), file.originalname);
  form.append('model', config.transcriptionModel);
  form.append('response_format', 'json');
  if (language) form.append('language', language);
  let response;
  try {
    response = await fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${config.openaiApiKey}` }, body: form, signal: AbortSignal.timeout(120000) });
  } catch (error) {
    throw new AppError(502, 'TRANSCRIPTION_PROVIDER_UNAVAILABLE', 'Não foi possível conectar ao serviço de transcrição. Tente novamente.', { cause: error.name });
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const status = response.status === 429 ? 503 : 502;
    throw new AppError(status, 'TRANSCRIPTION_PROVIDER_ERROR', payload.error?.message || 'O serviço de transcrição recusou o arquivo. Verifique a chave, o formato e os limites da conta.');
  }
  const data = await response.json().catch(() => null);
  if (!data || typeof data.text !== 'string') throw new AppError(502, 'INVALID_PROVIDER_RESPONSE', 'O serviço retornou uma resposta inválida.');
  return normalizeTranscript({ text: data.text, language: data.language });
}
module.exports = { transcribe };
