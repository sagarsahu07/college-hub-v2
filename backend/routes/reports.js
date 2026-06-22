const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { Report } = require('../models/index');
const Resource = require('../models/Resource');
const { protect, authorize } = require('../middleware/auth');
const { notify } = require('../utils/notify');

// POST /api/reports — any logged-in user reports a resource
router.post('/', protect, [
  body('resource').notEmpty().withMessage('Resource ID is required'),
  body('reason').isIn(['copyright', 'spam', 'inappropriate', 'wrong_category', 'broken_link', 'duplicate', 'other'])
    .withMessage('Invalid reason'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const { resource, reason, details } = req.body;

    const resourceDoc = await Resource.findById(resource);
    if (!resourceDoc) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    const existing = await Report.findOne({ resource, reportedBy: req.user._id, status: 'pending' });
    if (existing) {
      return res.status(409).json({ success: false, message: 'You have already reported this resource. It is pending review.' });
    }

    const report = await Report.create({
      resource, reportedBy: req.user._id, reason, details,
    });

    res.status(201).json({ success: true, message: 'Report submitted. Our team will review it shortly.', data: report });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/reports — admin/faculty only, with filters
router.get('/', protect, authorize('admin', 'faculty'), async (req, res) => {
  try {
    const { status = 'pending', page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const filter = {};
    if (status !== 'all') filter.status = status;

    const [reports, total] = await Promise.all([
      Report.find(filter)
        .populate('resource', 'title type branch semester fileUrl status')
        .populate('reportedBy', 'name email')
        .populate('reviewedBy', 'name')
        .sort('-createdAt')
        .skip((pageNum - 1) * limit)
        .limit(Number(limit))
        .lean(),
      Report.countDocuments(filter),
    ]);

    res.json({ success: true, data: reports, pagination: { total, page: pageNum, pages: Math.ceil(total / limit) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/reports/:id — admin/faculty resolves a report
router.patch('/:id', protect, authorize('admin', 'faculty'), [
  body('status').isIn(['reviewed', 'dismissed', 'actioned']).withMessage('Invalid status'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const { status, reviewNote, removeResource } = req.body;

    const report = await Report.findById(req.params.id).populate('resource');
    if (!report) return res.status(404).json({ success: false, message: 'Report not found.' });

    report.status = status;
    report.reviewedBy = req.user._id;
    report.reviewedAt = new Date();
    if (reviewNote) report.reviewNote = reviewNote;
    await report.save();

    if (status === 'actioned' && removeResource && report.resource) {
      await Resource.findByIdAndUpdate(report.resource._id, { status: 'rejected', rejectionReason: 'Removed after report review.' });
    }

    await notify({
      user: report.reportedBy,
      type: 'report_resolved',
      title: 'Your report has been reviewed',
      message: `Your report on "${report.resource?.title || 'a resource'}" was marked as ${status}.`,
    });

    res.json({ success: true, message: 'Report updated.', data: report });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
