const express = require('express');
const router = express.Router();
const {
  getLoyaltyDashboard,
  getMembers,
  getMemberById,
  scanQRCode,
  confirmVisit,
  redeemFreeReward,
  updateMemberStatus,
  deleteMember,
} = require('../controllers/loyaltyAdminController');
const { protect } = require('../middleware/auth');

router.get('/dashboard', protect, getLoyaltyDashboard);
router.get('/members', protect, getMembers);
router.get('/members/:id', protect, getMemberById);
router.put('/members/:id/status', protect, updateMemberStatus);
router.delete('/members/:id', protect, deleteMember);
router.post('/members/:id/redeem', protect, redeemFreeReward);
router.post('/scan', protect, scanQRCode);
router.post('/visits', protect, confirmVisit);

module.exports = router;
