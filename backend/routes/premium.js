const express = require('express');
const router = express.Router();
const {
  createPremiumRequest, checkApplicant, getMembershipStatus, requestStatusLink,
} = require('../controllers/premiumController');

const HOUR = 60 * 60 * 1000;
const clientIp = (req) => (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.ip || 'unknown';

// Small in-memory limiter (per server instance). countIf decides which responses use up the allowance.
const makeLimiter = ({ max, message, countIf = () => true }) => {
  const hits = new Map();
  return (req, res, next) => {
    const ip = clientIp(req);
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter((t) => now - t < HOUR);
    if (recent.length >= max) return res.status(429).json({ success: false, message });
    hits.set(ip, recent);
    res.on('finish', () => {
      if (!countIf(res)) return;
      if (hits.size > 5000) hits.clear(); // keep memory bounded
      hits.set(ip, [...(hits.get(ip) || []), Date.now()]);
    });
    return next();
  };
};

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
