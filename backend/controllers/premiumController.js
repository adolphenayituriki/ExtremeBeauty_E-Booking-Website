const PremiumRequest = require('../models/PremiumRequest');
const { logChange } = require('../utils/audit');

const STATUSES = ['pending', 'contacted', 'approved', 'declined'];

const createPremiumRequest = async (req, res) => {
  try {
    const { name, email, phone, interest, message } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Name is required' });
    }
    if (!email || !String(email).trim()) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
      return res.status(400).json({ success: false, message: 'Enter a valid email address' });
    }

    const request = await PremiumRequest.create({
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      phone: phone ? String(phone).trim() : undefined,
      interest: interest ? String(interest).trim() : undefined,
      message: message ? String(message).trim() : undefined,
    });

    res.status(201).json({ success: true, data: request });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getPremiumRequests = async (req, res) => {
  try {
    const requests = await PremiumRequest.find().sort({ createdAt: -1 });
    res.json({ success: true, data: requests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updatePremiumRequest = async (req, res) => {
  try {
    const { status, adminNote } = req.body || {};
    const update = {};

    if (status !== undefined) {
      if (!STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid status value' });
      }
      update.status = status;
    }
    if (adminNote !== undefined) {
      update.adminNote = String(adminNote || '').trim();
    }
    if (!Object.keys(update).length) {
      return res.status(400).json({ success: false, message: 'Nothing to update' });
    }

    const request = await PremiumRequest.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!request) {
      return res.status(404).json({ success: false, message: 'Premium request not found' });
    }

    logChange(req, update.status ? 'updated status' : 'updated', 'PremiumRequest', request._id, {
      name: request.name,
      email: request.email,
      ...update,
    });

    res.json({ success: true, data: request });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const deletePremiumRequest = async (req, res) => {
  try {
    const request = await PremiumRequest.findByIdAndDelete(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Premium request not found' });
    }

    logChange(req, 'deleted', 'PremiumRequest', request._id, {
      name: request.name,
      email: request.email,
      status: request.status,
    });

    res.json({ success: true, message: 'Premium request deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { createPremiumRequest, getPremiumRequests, updatePremiumRequest, deletePremiumRequest };
