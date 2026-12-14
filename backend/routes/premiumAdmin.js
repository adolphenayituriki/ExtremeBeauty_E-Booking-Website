const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getPremiumRequests,
  updatePremiumRequest,
  recordPayment,
  deletePayment,
  deletePremiumRequest,
} = require('../controllers/premiumController');

router.get('/', protect, getPremiumRequests);
router.put('/:id', protect, updatePremiumRequest);
router.post('/:id/payments', protect, recordPayment);
router.delete('/:id/payments/:paymentId', protect, deletePayment);
router.delete('/:id', protect, deletePremiumRequest);

module.exports = router;
