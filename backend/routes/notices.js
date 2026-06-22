// routes/notices.js
const express = require('express');
const noticeRouter = express.Router();
const { Notice } = require('../models/index');
const { protect, authorize, optionalAuth } = require('../middleware/auth');

noticeRouter.get('/', optionalAuth, async (req, res) => {
  try {
    const { branch, category, page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const filter = { isActive: true };

    // Both conditions are $or clauses, so they must be combined under $and —
    // otherwise the second assignment would silently overwrite the first
    // (a single filter object can only hold one top-level $or key).
    const andClauses = [];
    if (branch && branch !== 'ALL') {
      andClauses.push({ $or: [{ targetBranch: branch }, { targetBranch: 'ALL' }] });
    }
    andClauses.push({ $or: [{ expiresAt: { $gt: new Date() } }, { expiresAt: null }] });
    filter.$and = andClauses;

    if (category) filter.category = category;

    const [notices, total] = await Promise.all([
      Notice.find(filter)
        .populate('postedBy', 'name role')
        .sort('-priority -createdAt')
        .skip((pageNum - 1) * limit)
        .limit(Number(limit))
        .lean(),
      Notice.countDocuments(filter),
    ]);
    res.json({ success: true, data: notices, pagination: { total, page: pageNum, pages: Math.ceil(total / limit) } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

noticeRouter.post('/', protect, authorize('faculty', 'admin'), async (req, res) => {
  try {
    const notice = await Notice.create({ ...req.body, postedBy: req.user._id });
    await notice.populate('postedBy', 'name role');
    res.status(201).json({ success: true, message: 'Notice posted!', data: notice });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

noticeRouter.delete('/:id', protect, authorize('faculty', 'admin'), async (req, res) => {
  try {
    await Notice.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Notice deleted.' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = noticeRouter;
