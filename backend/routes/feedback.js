const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { makeLimiter } = require('../utils/limiter');
const {
  submitFeedback, getPublicReviews, getFeedback, updateFeedback, deleteFeedback,
} = require('../controllers/feedbackController');

// Each entry emails the studio: a few an hour per connection is plenty for real clients.
const limitSubmissions = makeLimiter({
  max: 5,
  countIf: (res) => res.statusCode === 201,
  message: 'Thank you! We already received several messages from this connection. Please try again later or WhatsApp us.',
});

router.get('/reviews', getPublicReviews);
router.post('/', limitSubmissions, submitFeedback);
router.get('/', protect, getFeedback);
router.put('/:id', protect, updateFeedback);
router.delete('/:id', protect, deleteFeedback);

module.exports = router;
