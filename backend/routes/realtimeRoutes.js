const express = require('express');
const asyncHandler = require('../middlewares/asyncHandler');
const controller = require('../controllers/realtimeController');
const router = express.Router();
router.post('/session', asyncHandler(controller.createSession));
module.exports = router;
