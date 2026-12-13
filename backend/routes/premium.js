const express = require('express');
const router = express.Router();
const { createPremiumRequest } = require('../controllers/premiumController');

router.post('/', createPremiumRequest);

module.exports = router;
