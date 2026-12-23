const config = require('../config');
function getStatus() { return { service: 'VoxFlow API', status: 'ok', transcriptionConfigured: Boolean(config.openaiApiKey), model: config.transcriptionModel, maxAudioMb: config.maxAudioMb }; }
module.exports = { getStatus };
