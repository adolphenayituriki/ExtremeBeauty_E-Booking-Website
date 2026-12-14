const LoyaltyMember = require('../models/LoyaltyMember');
const LoyaltyVisit = require('../models/LoyaltyVisit');
const { sendLoyaltyVisitRecorded, sendLoyaltyRewardRedeemed, sendLoyaltyStatusUpdate, sendLoyaltyAccountDeleted } = require('../utils/mailer');

const SITE_BASE = (process.env.SITE_URL || 'https://www.extremebeautyrw.com').replace(/\/$/, '');

const STAMPS_PER_REWARD = 3;
// A second visit for the same member within this window is almost always a double scan / double click.
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;
// Old visit documents have no `kind`, so "paid visit" means anything that is not a redemption.
const PAID_VISIT = { kind: { $ne: 'redemption' } };

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const memberSummary = (member) => ({
  _id: member._id,
  membershipId: member.membershipId,
  firstName: member.firstName,
  lastName: member.lastName,
  fullName: member.getFullName(),
  email: member.email,
  phone: member.phone,
  stamps: member.stamps || 0,
  freeRewards: member.freeRewards || 0,
  rewardsRedeemed: member.rewardsRedeemed || 0,
  visitCount: member.visitCount || 0,
  membershipStatus: member.membershipStatus,
  lastVisitAt: member.lastVisitAt,
  createdAt: member.createdAt,
});

const getLoyaltyDashboard = async (req, res) => {
  try {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const listFields = 'membershipId firstName lastName email phone stamps freeRewards visitCount createdAt lastVisitAt membershipStatus';

    const [
      totalMembers, activeMembers, totalVisits, visitsThisMonth, newMembersThisMonth,
      rewardTotals, recentMembers, recentVisits, rewardReadyMembers,
    ] = await Promise.all([
      LoyaltyMember.countDocuments(),
      LoyaltyMember.countDocuments({ membershipStatus: 'active' }),
      LoyaltyVisit.countDocuments(PAID_VISIT),
      LoyaltyVisit.countDocuments({ ...PAID_VISIT, visitedAt: { $gte: monthStart } }),
      LoyaltyMember.countDocuments({ createdAt: { $gte: monthStart } }),
      LoyaltyMember.aggregate([{ $group: { _id: null, available: { $sum: '$freeRewards' }, redeemed: { $sum: '$rewardsRedeemed' } } }]),
      LoyaltyMember.find().sort({ createdAt: -1 }).limit(6).select(listFields).lean(),
      LoyaltyVisit.find().populate('member', 'membershipId firstName lastName').sort({ visitedAt: -1 }).limit(8).lean(),
      LoyaltyMember.find({ freeRewards: { $gt: 0 }, membershipStatus: 'active' }).sort({ lastVisitAt: -1 }).limit(6).select(listFields).lean(),
    ]);

    res.json({
      success: true,
      data: {
        stats: {
          totalMembers,
          activeMembers,
          suspendedMembers: totalMembers - activeMembers,
          totalVisits,
          visitsThisMonth,
          newMembersThisMonth,
          rewardsAvailable: rewardTotals[0]?.available || 0,
          rewardsRedeemed: rewardTotals[0]?.redeemed || 0,
        },
        recentMembers,
        recentVisits,
        rewardReadyMembers,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getMembers = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const skip = (page - 1) * limit;
    const search = String(req.query.search || '').trim().slice(0, 80);
    const filter = String(req.query.filter || 'all');

    const query = {};
    if (search) {
      const rx = { $regex: escapeRegex(search), $options: 'i' };
      query.$or = [{ membershipId: rx }, { firstName: rx }, { lastName: rx }, { email: rx }, { phone: rx }];
    }
    if (filter === 'reward') query.freeRewards = { $gt: 0 };
    else if (filter === 'active' || filter === 'suspended') query.membershipStatus = filter;

    const [members, total] = await Promise.all([
      LoyaltyMember.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).select('-password -qrToken -qrCode').lean(),
      LoyaltyMember.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: { members, pagination: { page, limit, total, pages: Math.max(Math.ceil(total / limit), 1) } },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getMemberById = async (req, res) => {
  try {
    const member = await LoyaltyMember.findById(req.params.id).select('-password -qrToken -qrCode').lean();
    if (!member) return res.status(404).json({ success: false, message: 'Member not found' });

    const visits = await LoyaltyVisit.find({ member: member._id }).sort({ visitedAt: -1 }).limit(30).lean();
    res.json({ success: true, data: { member, visits } });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, message: 'Member not found' });
    res.status(500).json({ success: false, message: error.message });
  }
};

const scanQRCode = async (req, res) => {
  try {
    const qrToken = typeof req.body.qrToken === 'string' ? req.body.qrToken.trim() : '';
    const membershipId = typeof req.body.membershipId === 'string' ? req.body.membershipId.toUpperCase().trim() : '';
    if (!qrToken && !membershipId) {
      return res.status(400).json({ success: false, message: 'QR code or membership ID is required' });
    }

    // Prefer the secret token; fall back to the membership ID (manual lookup).
    let member = qrToken ? await LoyaltyMember.findOne({ qrToken }) : null;
    if (!member && membershipId) member = await LoyaltyMember.findOne({ membershipId });
    if (!member) return res.status(404).json({ success: false, message: 'No loyalty member found for this card' });

    res.json({ success: true, data: memberSummary(member) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const confirmVisit = async (req, res) => {
  try {
    const { memberId, note, force } = req.body;
    const service = typeof req.body.service === 'string' ? req.body.service.trim() : '';
    if (!memberId || !service) {
      return res.status(400).json({ success: false, message: 'Member and service are required' });
    }

    const member = await LoyaltyMember.findById(memberId);
    if (!member) return res.status(404).json({ success: false, message: 'Member not found' });
    if (member.membershipStatus !== 'active') {
      return res.status(400).json({ success: false, message: 'This membership is suspended. Reactivate it before recording visits.' });
    }

    if (!force && member.lastVisitAt && Date.now() - member.lastVisitAt.getTime() < DUPLICATE_WINDOW_MS) {
      const mins = Math.max(1, Math.round((Date.now() - member.lastVisitAt.getTime()) / 60000));
      return res.status(409).json({
        success: false,
        code: 'RECENT_VISIT',
        message: `A visit was already recorded for this member ${mins} minute${mins === 1 ? '' : 's'} ago.`,
      });
    }

    member.stamps = (member.stamps || 0) + 1;
    member.visitCount = (member.visitCount || 0) + 1;
    member.lastVisitAt = new Date();

    let rewardEarned = false;
    if (member.stamps >= STAMPS_PER_REWARD) {
      member.stamps = 0;
      member.freeRewards = (member.freeRewards || 0) + 1;
      rewardEarned = true;
    }

    await member.save();

    const visit = await LoyaltyVisit.create({
      member: member._id,
      service,
      note: String(note || '').trim().slice(0, 300),
      visitedAt: new Date(),
      recordedBy: req.admin?._id,
      recordedByName: req.admin?.name,
      rewardEarned,
      kind: 'visit',
    });

    sendLoyaltyVisitRecorded(member.email, {
      name: member.getFullName(),
      service,
      stamps: member.stamps || 0,
      freeRewards: member.freeRewards || 0,
      rewardEarned,
      cardUrl: `${SITE_BASE}/login-rewards`,
    }).catch((e) => console.error('[Loyalty] visit email failed:', e.message));

    const left = STAMPS_PER_REWARD - member.stamps;
    res.status(201).json({
      success: true,
      data: {
        visit,
        member: memberSummary(member),
        rewardEarned,
        message: rewardEarned
          ? '3rd visit complete. The customer earned a FREE service that is waiting for their 4th visit!'
          : `Visit recorded. ${left} more visit${left === 1 ? '' : 's'} until a free service.`,
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const redeemFreeReward = async (req, res) => {
  try {
    // Atomic: two staff members redeeming at the same moment cannot take the same reward twice.
    const member = await LoyaltyMember.findOneAndUpdate(
      { _id: req.params.id, freeRewards: { $gt: 0 }, membershipStatus: 'active' },
      { $inc: { freeRewards: -1, rewardsRedeemed: 1 } },
      { new: true },
    );
    if (!member) {
      const exists = await LoyaltyMember.findById(req.params.id).select('membershipStatus freeRewards').lean();
      if (!exists) return res.status(404).json({ success: false, message: 'Member not found' });
      if (exists.membershipStatus !== 'active') return res.status(400).json({ success: false, message: 'This membership is suspended' });
      return res.status(400).json({ success: false, message: 'No free reward available to redeem' });
    }

    const service = typeof req.body?.service === 'string' && req.body.service.trim() ? req.body.service.trim() : 'Free service';
    await LoyaltyVisit.create({
      member: member._id,
      service,
      note: 'Free service redeemed',
      visitedAt: new Date(),
      recordedBy: req.admin?._id,
      recordedByName: req.admin?.name,
      kind: 'redemption',
    });

    sendLoyaltyRewardRedeemed(member.email, {
      name: member.getFullName(),
      service,
      freeRewards: member.freeRewards || 0,
      cardUrl: `${SITE_BASE}/login-rewards`,
    }).catch((e) => console.error('[Loyalty] redeem email failed:', e.message));

    res.json({
      success: true,
      data: { freeRewards: member.freeRewards, rewardsRedeemed: member.rewardsRedeemed, member: memberSummary(member) },
      message: 'Free service redeemed successfully.',
    });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, message: 'Member not found' });
    res.status(400).json({ success: false, message: error.message });
  }
};

const updateMemberStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }
    const member = await LoyaltyMember.findByIdAndUpdate(
      req.params.id,
      { membershipStatus: status },
      { new: true },
    ).select('-password -qrToken -qrCode');
    if (!member) return res.status(404).json({ success: false, message: 'Member not found' });

    sendLoyaltyStatusUpdate(member.email, {
      name: member.getFullName(),
      status,
      cardUrl: `${SITE_BASE}/login-rewards`,
    }).catch((e) => console.error('[Loyalty] status email failed:', e.message));

    res.json({ success: true, data: member });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, message: 'Member not found' });
    res.status(400).json({ success: false, message: error.message });
  }
};

const deleteMember = async (req, res) => {
  try {
    const member = await LoyaltyMember.findById(req.params.id).select('-password -qrToken');
    if (!member) return res.status(404).json({ success: false, message: 'Member not found' });

    const snapshot = {
      email: member.email,
      name: member.getFullName(),
      membershipId: member.membershipId,
      visitCount: member.visitCount || 0,
      rewardsRedeemed: member.rewardsRedeemed || 0,
    };

    await Promise.all([
      LoyaltyVisit.deleteMany({ member: member._id }),
      LoyaltyMember.deleteOne({ _id: member._id }),
    ]);

    sendLoyaltyAccountDeleted(snapshot.email, {
      name: snapshot.name,
      membershipId: snapshot.membershipId,
      visitCount: snapshot.visitCount,
      rewardsRedeemed: snapshot.rewardsRedeemed,
    }).catch((e) => console.error('[Loyalty] delete email failed:', e.message));

    res.json({ success: true, message: 'Loyalty account deleted.' });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, message: 'Member not found' });
    res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
  getLoyaltyDashboard,
  getMembers,
  getMemberById,
  scanQRCode,
  confirmVisit,
  redeemFreeReward,
  updateMemberStatus,
  deleteMember,
};
