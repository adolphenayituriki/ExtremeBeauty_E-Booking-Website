const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getAvailability, getBookings, getBooking, trackBooking, trackByPhone, createBooking, createPhoneBooking, updateBooking, deleteBooking } = require('../controllers/bookingController');

router.get('/availability', getAvailability);
router.get('/track/:ref', trackBooking);
router.get('/track/phone/:phone', trackByPhone);
// Full booking lists hold client names, emails and phones: admin only.
router.get('/', protect, getBookings);
router.get('/:id', protect, getBooking);
router.post('/', createBooking);
router.post('/manual', protect, createPhoneBooking);
router.put('/:id', protect, updateBooking);
router.delete('/:id', protect, deleteBooking);

module.exports = router;
