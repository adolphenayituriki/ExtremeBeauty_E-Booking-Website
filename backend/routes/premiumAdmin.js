const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getPremiumRequests,
  updatePremiumRequest,
  deletePremiumRequest,
} = require('../controllers/premiumController');

router.get('/', protect, getPremiumRequests);
router.put('/:id', protect, updatePremiumRequest);
router.delete('/:id', protect, deletePremiumRequest);

module.exports = router;
