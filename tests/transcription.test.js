const test = require('node:test');
const assert = require('node:assert/strict');
const { validateAudio, normalizeTranscript } = require('../backend/models/Transcription');

test('requires an audio file', () => {
  assert.throws(() => validateAudio(undefined), error => error.status === 400 && error.code === 'AUDIO_REQUIRED');
});

test('accepts supported audio formats and rejects unsupported types', () => {
  assert.doesNotThrow(() => validateAudio({ mimetype: 'audio/mpeg' }));
  assert.throws(() => validateAudio({ mimetype: 'application/pdf' }), error => error.status === 415 && error.code === 'UNSUPPORTED_AUDIO');
});

test('normalizes provider transcript fields', () => {
  assert.deepEqual(normalizeTranscript({ text: '  Olá.  ', language: 'pt', duration: NaN }), { text: 'Olá.', language: 'pt', duration: null });
});
