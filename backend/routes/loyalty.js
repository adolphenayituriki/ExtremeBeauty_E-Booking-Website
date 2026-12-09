const express = require('express');
const router = express.Router();
const {
  registerMember,
  loginMember,
  getMemberProfile,
  getMemberCard,
  getMemberVisits,
} = require('../controllers/loyaltyController');
const { protect: protectMember } = require('../middleware/loyaltyAuth');

router.post('/register', registerMember);
router.post('/login', loginMember);

router.get('/me', protectMember, getMemberProfile);
router.get('/me/card', protectMember, getMemberCard);
router.get('/me/visits', protectMember, getMemberVisits);

module.exports = router;
