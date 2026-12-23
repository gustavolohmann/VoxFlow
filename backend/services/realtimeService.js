const AppError = require('../models/AppError');
const config = require('../config');

async function createTranscriptionSecret(language) {
  if (!config.openaiApiKey) {
    throw new AppError(503, 'TRANSCRIPTION_NOT_CONFIGURED', 'Adicione OPENAI_API_KEY ao .env do backend para habilitar a transcrição ao vivo.');
  }

  const transcription = { model: 'gpt-live-transcribe' };
  if (language) transcription.language = language;

  let response;
  try {
    response = await fetch('https://api.openai.com/v1/realtime/client_secrets', {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.openaiApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ session: { type: 'transcription', audio: { input: { transcription, turn_detection: null } } } }),
      signal: AbortSignal.timeout(20000)
    });
  } catch (error) {
    throw new AppError(502, 'REALTIME_PROVIDER_UNAVAILABLE', 'Não foi possível conectar ao serviço de transcrição ao vivo.');
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.value) {
    throw new AppError(response.status === 429 ? 503 : 502, 'REALTIME_SESSION_FAILED', payload?.error?.message || 'Não foi possível iniciar uma sessão de transcrição.');
  }
  return { value: payload.value, expiresAt: payload.expires_at };
}

module.exports = { createTranscriptionSecret };
