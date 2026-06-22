const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Resource = require('../models/Resource');
const { Download, Bookmark, Notification } = require('../models/index');
const { protect } = require('../middleware/auth');
const { uploadAvatar } = require('../middleware/upload');

// GET /api/users/my-uploads
router.get('/my-uploads', protect, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const filter = { uploadedBy: req.user._id };
    if (status) filter.status = status;

    const [resources, total] = await Promise.all([
      Resource.find(filter)
        .populate('subject', 'name code')
        .sort('-createdAt')
        .skip((pageNum - 1) * limit)
        .limit(Number(limit))
        .lean(),
      Resource.countDocuments(filter),
    ]);
    res.json({ success: true, data: resources, pagination: { total, page: pageNum, pages: Math.ceil(total / limit) } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/users/downloads — download history for the current user
router.get('/downloads', protect, async (req, res) => {
  try {
    const { page = 1, limit = 12 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);

    const [downloads, total] = await Promise.all([
      Download.find({ user: req.user._id })
        .populate({
          path: 'resource',
          populate: [
            { path: 'subject', select: 'name code' },
            { path: 'uploadedBy', select: 'name role' },
          ],
        })
        .sort('-createdAt')
        .skip((pageNum - 1) * limit)
        .limit(Number(limit))
        .lean(),
      Download.countDocuments({ user: req.user._id }),
    ]);

    const data = downloads.filter(d => d.resource).map(d => ({ ...d.resource, downloadedAt: d.createdAt }));

    res.json({ success: true, data, pagination: { total, page: pageNum, pages: Math.ceil(total / limit) } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/users/dashboard — summary stats + recent activity for the logged-in user's dashboard
router.get('/dashboard', protect, async (req, res) => {
  try {
    const userId = req.user._id;

    const [
      uploadCount, approvedCount, pendingCount, rejectedCount,
      downloadCount, bookmarkCount, unreadNotifications,
      recentUploads, recentDownloads,
    ] = await Promise.all([
      Resource.countDocuments({ uploadedBy: userId }),
      Resource.countDocuments({ uploadedBy: userId, status: 'approved' }),
      Resource.countDocuments({ uploadedBy: userId, status: 'pending' }),
      Resource.countDocuments({ uploadedBy: userId, status: 'rejected' }),
      Download.countDocuments({ user: userId }),
      Bookmark.countDocuments({ user: userId }),
      Notification.countDocuments({ user: userId, isRead: false }),
      Resource.find({ uploadedBy: userId }).sort('-createdAt').limit(5).populate('subject', 'name').lean(),
      Download.find({ user: userId }).sort('-createdAt').limit(5).populate('resource', 'title type').lean(),
    ]);

    // Total likes received across all of this user's uploads
    const likeAgg = await Resource.aggregate([
      { $match: { uploadedBy: userId } },
      { $project: { likeCount: { $size: { $ifNull: ['$likes', []] } } } },
      { $group: { _id: null, total: { $sum: '$likeCount' } } },
    ]);
    const totalLikesReceived = likeAgg[0]?.total || 0;

    res.json({
      success: true,
      data: {
        stats: {
          uploadCount, approvedCount, pendingCount, rejectedCount,
          downloadCount, bookmarkCount, unreadNotifications, totalLikesReceived,
        },
        recentUploads,
        recentDownloads: recentDownloads.filter(d => d.resource),
      },
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/users/avatar
router.post('/avatar', protect, uploadAvatar.single('avatar'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });
    const user = await User.findByIdAndUpdate(req.user._id, { avatar: req.file.path }, { new: true });
    res.json({ success: true, avatarUrl: user.avatar });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
