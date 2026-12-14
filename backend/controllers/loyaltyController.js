const LoyaltyMember = require('../models/LoyaltyMember');
const LoyaltyVisit = require('../models/LoyaltyVisit');
const jwt = require('jsonwebtoken');
const QRCode = require('qrcode');
const { sendLoyaltyCardWelcome } = require('../utils/mailer');

const JWT_SECRET = process.env.JWT_SECRET || 'extremebeauty_secret';

function generateToken(memberId) {
  return jwt.sign({ id: memberId, type: 'loyalty_member' }, JWT_SECRET, { expiresIn: '30d' });
}

async function createMemberWithIndexRepair(payload) {
  try {
    return await LoyaltyMember.create(payload);
  } catch (err) {
    const msg = String(err?.message || '');
    if (err?.code === 11000 && msg.includes('referralCode_1')) {
      try {
        await LoyaltyMember.collection.dropIndex('referralCode_1');
        console.log('[Loyalty Register] Dropped stale referralCode_1 index; retrying create');
      } catch (dropErr) {
        console.error('[Loyalty Register] Could not drop stale referralCode_1 index:', dropErr.message);
      }
      return await LoyaltyMember.create(payload);
    }
    throw err;
  }
}

const registerMember = async (req, res) => {
  try {
    console.log('[Loyalty Register] Request body:', JSON.stringify(req.body));
    const { firstName, lastName, email, phone, fullName } = req.body;

    let fName = (firstName || '').trim();
    let lName = (lastName || '').trim();
    if (fullName && !fName) {
      const parts = fullName.trim().split(/\s+/).filter(Boolean);
      fName = parts.shift() || '';
      lName = parts.join(' ');
    }

    if (!fName || !email) {
      console.log('[Loyalty Register] Validation failed - fName:', fName, 'email:', email);
      return res.status(400).json({ success: false, message: 'Full name and email are required' });
    }

    const existing = await LoyaltyMember.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'This email already has a loyalty card. Please sign in.' });
    }

    const member = await createMemberWithIndexRepair({
      firstName: fName,
      lastName: lName,
      email: email.toLowerCase().trim(),
      phone: (phone || '').trim(),
      agreedToTerms: true,
      agreedToTermsAt: new Date(),
    });

    const token = generateToken(member._id);

    const base = (process.env.SITE_URL || 'https://www.extremebeautyrw.com').replace(/\/$/, '');
    sendLoyaltyCardWelcome(member.email, {
      name: member.getFullName(),
      membershipId: member.membershipId,
      cardUrl: `${base}/login-rewards`,
      joinUrl: `${base}/join-rewards`,
    }).catch((e) => console.error('[Loyalty Register] welcome email failed:', e.message));

    res.status(201).json({
      success: true,
      data: {
        _id: member._id,
        membershipId: member.membershipId,
        firstName: member.firstName,
        lastName: member.lastName,
        email: member.email,
        phone: member.phone,
        stamps: member.stamps || 0,
        freeRewards: member.freeRewards || 0,
        visitCount: member.visitCount || 0,
        qrCode: member.qrCode,
        token,
      },
    });
  } catch (error) {
    console.error('[Loyalty Register] Error:', error.message, error.stack);
    res.status(400).json({ success: false, message: error.message });
  }
};

const loginMember = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const member = await LoyaltyMember.findOne({ email: email.toLowerCase().trim() });
    if (!member) {
      return res.status(401).json({ success: false, message: 'No loyalty card found for this email' });
    }

    if (member.membershipStatus === 'cancelled') {
      return res.status(403).json({ success: false, message: 'This membership has been cancelled' });
    }
    if (member.membershipStatus === 'suspended') {
      return res.status(403).json({ success: false, message: 'This membership is suspended. Please contact us.' });
    }

    const token = generateToken(member._id);

    res.json({
      success: true,
      data: {
        _id: member._id,
        membershipId: member.membershipId,
        firstName: member.firstName,
        lastName: member.lastName,
        email: member.email,
        phone: member.phone,
        stamps: member.stamps || 0,
        freeRewards: member.freeRewards || 0,
        visitCount: member.visitCount || 0,
        qrCode: member.qrCode,
        membershipStatus: member.membershipStatus,
        token,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getMemberProfile = async (req, res) => {
  try {
    const member = await LoyaltyMember.findById(req.member._id).select('-password -qrToken');
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    const recentVisits = await LoyaltyVisit.find({ member: member._id })
      .sort({ visitedAt: -1 })
      .limit(50)
      .lean();

    res.json({
      success: true,
      data: {
        member: {
          _id: member._id,
          membershipId: member.membershipId,
          firstName: member.firstName,
          lastName: member.lastName,
          email: member.email,
          phone: member.phone,
          membershipStatus: member.membershipStatus,
          qrCode: member.qrCode,
          stamps: member.stamps || 0,
          freeRewards: member.freeRewards || 0,
          rewardsRedeemed: member.rewardsRedeemed || 0,
          visitCount: member.visitCount || 0,
          lastVisitAt: member.lastVisitAt,
          createdAt: member.createdAt,
        },
        recentVisits,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getMemberCard = async (req, res) => {
  try {
    const member = await LoyaltyMember.findById(req.member._id).select('+qrToken');
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    const base = (process.env.SITE_URL || 'https://www.extremebeautyrw.com').replace(/\/$/, '');
    const scanUrl = `${base}/admin/loyalty/scan?token=${encodeURIComponent(member.qrToken)}&mid=${encodeURIComponent(member.membershipId)}`;
    const qrCodeDataUrl = await QRCode.toDataURL(scanUrl, {
      width: 900,
      margin: 2,
      color: { dark: '#1a1a1a', light: '#ffffff' },
    });

    res.json({
      success: true,
      data: {
        membershipId: member.membershipId,
        fullName: member.getFullName(),
        qrCode: qrCodeDataUrl,
        stamps: member.stamps || 0,
        freeRewards: member.freeRewards || 0,
        rewardsRedeemed: member.rewardsRedeemed || 0,
        visitCount: member.visitCount || 0,
        membershipStatus: member.membershipStatus,
        createdAt: member.createdAt,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getMemberVisits = async (req, res) => {
  try {
    const visits = await LoyaltyVisit.find({ member: req.member._id })
      .sort({ visitedAt: -1 })
      .limit(50)
      .lean();

    res.json({ success: true, data: { visits } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  registerMember,
  loginMember,
  getMemberProfile,
  getMemberCard,
  getMemberVisits,
};
