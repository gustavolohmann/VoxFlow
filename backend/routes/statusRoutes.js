const express = require('express');
const router = express.Router();
router.get('/', require('../controllers/statusController').get);
module.exports = router;
