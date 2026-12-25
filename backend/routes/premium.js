const express = require('express');
const router = express.Router();
const {
  createPremiumRequest, checkApplicant, getMembershipStatus, requestStatusLink,
} = require('../controllers/premiumController');

const { makeLimiter } = require('../utils/limiter');

// Each application sends two emails: only successful ones count, so typos never lock anyone out.
const limitApplications = makeLimiter({
  max: 5,
  countIf: (res) => res.statusCode === 201,
  message: 'Too many applications from this connection. Please call or WhatsApp us instead.',
});

// Stops anyone from testing lots of emails to see which ones have applied.
const limitChecks = makeLimiter({
  max: 30,
  message: 'Too many attempts. Please wait a little or call or WhatsApp us.',
});

// Private member page: a token is unguessable, but limit attempts anyway.
const limitStatus = makeLimiter({
  max: 60,
  message: 'Too many attempts. Please wait a little and try again.',
});

// "Email me my link": each request sends an email.
const limitLinks = makeLimiter({
  max: 5,
  message: 'Too many requests. Please wait a little or call or WhatsApp us.',
});

router.post('/check', limitChecks, checkApplicant);
router.get('/status/:token', limitStatus, getMembershipStatus);
router.post('/link', limitLinks, requestStatusLink);
router.post('/', limitApplications, createPremiumRequest);

module.exports = router;
