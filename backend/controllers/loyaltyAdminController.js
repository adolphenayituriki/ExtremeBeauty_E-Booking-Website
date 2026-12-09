const LoyaltyMember = require('../models/LoyaltyMember');
const LoyaltyVisit = require('../models/LoyaltyVisit');

const getLoyaltyDashboard = async (req, res) => {
  try {
    const [totalMembers, activeMembers, totalVisits, rewardsAvailable, recentMembers, recentVisits] = await Promise.all([
      LoyaltyMember.countDocuments(),
      LoyaltyMember.countDocuments({ membershipStatus: 'active' }),
      LoyaltyVisit.countDocuments(),
      LoyaltyMember.aggregate([{ $group: { _id: null, total: { $sum: '$freeRewards' } } }]),
      LoyaltyMember.find().sort({ createdAt: -1 }).limit(6).select('membershipId firstName lastName email phone stamps freeRewards visitCount createdAt membershipStatus').lean(),
      LoyaltyVisit.find().populate('member', 'membershipId firstName lastName').sort({ visitedAt: -1 }).limit(8).lean(),
    ]);

    res.json({
      success: true,
      data: {
        stats: {
          totalMembers,
          activeMembers,
          totalVisits,
          rewardsAvailable: rewardsAvailable[0]?.total || 0,
        },
        recentMembers,
        recentVisits,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getMembers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const skip = (page - 1) * limit;
    const search = (req.query.search || '').trim();

    const query = {};
    if (search) {
      query.$or = [
        { membershipId: { $regex: search, $options: 'i' } },
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    const [members, total] = await Promise.all([
      LoyaltyMember.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).select('-password -qrToken').lean(),
      LoyaltyMember.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: { members, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getMemberById = async (req, res) => {
  try {
    const member = await LoyaltyMember.findById(req.params.id).select('-password -qrToken').lean();
    if (!member) return res.status(404).json({ success: false, message: 'Member not found' });

    const visits = await LoyaltyVisit.find({ member: member._id }).sort({ visitedAt: -1 }).limit(20).lean();
    res.json({ success: true, data: { member, visits } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const scanQRCode = async (req, res) => {
  try {
    const { qrToken, membershipId } = req.body;
    if (!qrToken && !membershipId) {
      return res.status(400).json({ success: false, message: 'QR code or membership ID is required' });
    }

    let member;
    if (qrToken) member = await LoyaltyMember.findOne({ qrToken });
    else member = await LoyaltyMember.findOne({ membershipId: membershipId.toUpperCase().trim() });

    if (!member) return res.status(404).json({ success: false, message: 'Member not found' });

    res.json({
      success: true,
      data: {
        _id: member._id,
        membershipId: member.membershipId,
        fullName: member.getFullName(),
        email: member.email,
        phone: member.phone,
        stamps: member.stamps || 0,
        freeRewards: member.freeRewards || 0,
        visitCount: member.visitCount || 0,
        membershipStatus: member.membershipStatus,
        lastVisitAt: member.lastVisitAt,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const confirmVisit = async (req, res) => {
  try {
    const { memberId, service, note } = req.body;
    if (!memberId || !service) {
      return res.status(400).json({ success: false, message: 'Member and service are required' });
    }

    const member = await LoyaltyMember.findById(memberId);
    if (!member) return res.status(404).json({ success: false, message: 'Member not found' });
    if (member.membershipStatus !== 'active') {
      return res.status(400).json({ success: false, message: 'This membership is not active' });
    }

    const wasAt = member.stamps || 0;
    member.stamps = wasAt + 1;
    member.visitCount = (member.visitCount || 0) + 1;
    member.lastVisitAt = new Date();

    let rewardEarned = false;
    if (member.stamps >= 3) {
      member.stamps = 0;
      member.freeRewards = (member.freeRewards || 0) + 1;
      rewardEarned = true;
    }

    await member.save();

    const visit = await LoyaltyVisit.create({
      member: member._id,
      service: service.trim(),
      note: (note || '').trim(),
      visitedAt: new Date(),
      recordedBy: req.admin?._id,
      recordedByName: req.admin?.name,
      rewardEarned,
    });

    res.status(201).json({
      success: true,
      data: {
        visit,
        member: {
          _id: member._id,
          membershipId: member.membershipId,
          fullName: member.getFullName(),
          stamps: member.stamps,
          freeRewards: member.freeRewards,
          visitCount: member.visitCount,
        },
        rewardEarned,
        message: rewardEarned
          ? 'Visit recorded. Customer earned a FREE service!'
          : `Visit recorded. ${3 - member.stamps} more visit(s) until a free service.`,
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const redeemFreeReward = async (req, res) => {
  try {
    const member = await LoyaltyMember.findById(req.params.id);
    if (!member) return res.status(404).json({ success: false, message: 'Member not found' });
    if ((member.freeRewards || 0) < 1) {
      return res.status(400).json({ success: false, message: 'No free reward available to redeem' });
    }

    member.freeRewards -= 1;
    member.rewardsRedeemed = (member.rewardsRedeemed || 0) + 1;
    await member.save();

    res.json({
      success: true,
      data: { freeRewards: member.freeRewards, rewardsRedeemed: member.rewardsRedeemed },
      message: 'Free service redeemed successfully.',
    });
  } catch (error) {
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
      { new: true }
    ).select('-password -qrToken');
    if (!member) return res.status(404).json({ success: false, message: 'Member not found' });
    res.json({ success: true, data: member });
  } catch (error) {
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
};
