const express = require('express');
const adminRouter = express.Router();
const User = require('../models/User');
const Resource = require('../models/Resource');
const { Notice, Assignment, Report, Download, Bookmark } = require('../models/index');
const { protect, authorize } = require('../middleware/auth');
const { deleteFile } = require('../middleware/upload');
const { notify } = require('../utils/notify');

// Escapes regex metacharacters in user-supplied search strings before they're used
// to build a RegExp — without this, a malicious search string (e.g. "(a+)+$") could
// trigger catastrophic backtracking and hang the event loop (ReDoS).
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

adminRouter.use(protect, authorize('admin'));

// ── Dashboard stats ──────────────────────────────────────────────────────────
adminRouter.get('/stats', async (req, res) => {
  try {
    const [
      users, resources, pendingResources, notices, assignments,
      pendingReports, totalDownloads,
    ] = await Promise.all([
      User.countDocuments(),
      Resource.countDocuments({ status: 'approved' }),
      Resource.countDocuments({ status: 'pending' }),
      Notice.countDocuments({ isActive: true }),
      Assignment.countDocuments({ isActive: true }),
      Report.countDocuments({ status: 'pending' }),
      Download.countDocuments(),
    ]);

    const topResources = await Resource.find({ status: 'approved' })
      .sort('-downloadCount').limit(5).populate('subject', 'name').lean();

    const recentUsers = await User.find().sort('-createdAt').limit(5).lean();

    // Breakdown by role
    const usersByRole = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ]);

    // Breakdown by branch
    const resourcesByBranch = await Resource.aggregate([
      { $match: { status: 'approved' } },
      { $group: { _id: '$branch', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Uploads over the last 30 days (for a trend chart)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const uploadsTrend = await Resource.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    // New users over the last 30 days
    const usersTrend = await User.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      success: true,
      data: {
        users, resources, pendingResources, notices, assignments,
        pendingReports, totalDownloads,
        topResources, recentUsers, usersByRole, resourcesByBranch,
        uploadsTrend, usersTrend,
      },
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── Pending resources (approval queue) ──────────────────────────────────────
adminRouter.get('/pending', async (req, res) => {
  try {
    const resources = await Resource.find({ status: 'pending' })
      .populate('subject', 'name code')
      .populate('uploadedBy', 'name email branch')
      .sort('-createdAt').lean();
    res.json({ success: true, data: resources });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── All resources (admin resource management table) ────────────────────────
adminRouter.get('/resources', async (req, res) => {
  try {
    const { status, branch, type, search, page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const filter = {};
    if (status) filter.status = status;
    if (branch) filter.branch = branch;
    if (type) filter.type = type;
    if (search) filter.title = new RegExp(escapeRegex(search), 'i');

    const [resources, total] = await Promise.all([
      Resource.find(filter)
        .populate('subject', 'name code')
        .populate('uploadedBy', 'name email role')
        .sort('-createdAt')
        .skip((pageNum - 1) * limit)
        .limit(Number(limit))
        .lean(),
      Resource.countDocuments(filter),
    ]);
    res.json({ success: true, data: resources, pagination: { total, page: pageNum, pages: Math.ceil(total / limit) } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── Delete any resource (admin moderation) ──────────────────────────────────
adminRouter.delete('/resources/:id', async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) return res.status(404).json({ success: false, message: 'Resource not found.' });

    if (resource.filePublicId) await deleteFile(resource.filePublicId);
    await resource.deleteOne();
    await Bookmark.deleteMany({ resource: resource._id });

    res.json({ success: true, message: 'Resource removed.' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── Manage users ─────────────────────────────────────────────────────────────
adminRouter.get('/users', async (req, res) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const filter = {};
    if (role) filter.role = role;
    if (search) {
      const safeSearch = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: safeSearch }, { email: safeSearch }];
    }

    const [users, total] = await Promise.all([
      User.find(filter).sort('-createdAt').skip((pageNum - 1) * limit).limit(Number(limit)).lean(),
      User.countDocuments(filter),
    ]);
    res.json({ success: true, data: users, pagination: { total, page: pageNum, pages: Math.ceil(total / limit) } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

adminRouter.patch('/users/:id/toggle', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    user.isActive = !user.isActive;
    await user.save();
    res.json({ success: true, message: `User ${user.isActive ? 'activated' : 'deactivated'}.`, isActive: user.isActive });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

adminRouter.patch('/users/:id/role', async (req, res) => {
  try {
    const { role } = req.body;
    if (!['student', 'faculty', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role.' });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });

    await notify({
      user: user._id,
      type: 'account_role_changed',
      title: 'Your account role has changed',
      message: `You are now registered as a ${role} on College Hub.`,
    });

    res.json({ success: true, message: 'Role updated.', user });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = adminRouter;
