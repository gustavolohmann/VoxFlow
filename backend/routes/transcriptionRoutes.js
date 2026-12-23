const express = require('express');
const multer = require('multer');
const config = require('../config');
const controller = require('../controllers/transcriptionController');
const asyncHandler = require('../middlewares/asyncHandler');
const AppError = require('../models/AppError');
const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.maxAudioMb * 1024 * 1024, files: 1 } });
router.post('/', (req, res, next) => upload.single('audio')(req, res, error => {
  if (!error) return next();
  if (error.code === 'LIMIT_FILE_SIZE') return next(new AppError(413, 'FILE_TOO_LARGE', `O arquivo excede o limite de ${config.maxAudioMb} MB.`));
  next(new AppError(400, 'INVALID_UPLOAD', 'Não foi possível receber o arquivo de áudio.'));
}), asyncHandler(controller.create));
module.exports = router;
