const jwt = require('jsonwebtoken');
const LoyaltyMember = require('../models/LoyaltyMember');

const JWT_SECRET = process.env.JWT_SECRET || 'extremebeauty_secret';

const protect = async (req, res, next) => {
  let token;
  
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  
  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'loyalty_member') {
      return res.status(401).json({ success: false, message: 'Invalid token type' });
    }
    req.member = await LoyaltyMember.findById(decoded.id).select('-password -qrToken');
    if (!req.member) {
      return res.status(401).json({ success: false, message: 'Not authorized, member not found' });
    }
    if (req.member.membershipStatus === 'cancelled') {
      return res.status(403).json({ success: false, message: 'Membership cancelled' });
    }
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
  }
};

const optionalAuth = async (req, res, next) => {
  let token;
  
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  
  if (!token) {
    return next();
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type === 'loyalty_member') {
      req.member = await LoyaltyMember.findById(decoded.id).select('-password -qrToken');
    }
  } catch (error) {
    // Token invalid, continue without auth
  }
  
  next();
};

module.exports = { protect, optionalAuth };