const express = require('express');
const router = express.Router();
const { Bookmark } = require('../models/index');
const { protect } = require('../middleware/auth');

// GET /api/bookmarks — current user's bookmarked resources
router.get('/', protect, async (req, res) => {
  try {
    const { page = 1, limit = 12 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);

    const [bookmarks, total] = await Promise.all([
      Bookmark.find({ user: req.user._id })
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
      Bookmark.countDocuments({ user: req.user._id }),
    ]);

    // Filter out bookmarks whose resource was deleted
    const data = bookmarks.filter(b => b.resource).map(b => ({ ...b.resource, bookmarkedAt: b.createdAt, bookmarkId: b._id }));

    res.json({
      success: true,
      data,
      pagination: { total, page: pageNum, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/bookmarks/:resourceId — toggle bookmark
router.post('/:resourceId', protect, async (req, res) => {
  try {
    const existing = await Bookmark.findOne({ user: req.user._id, resource: req.params.resourceId });

    if (existing) {
      await existing.deleteOne();
      return res.json({ success: true, bookmarked: false, message: 'Bookmark removed.' });
    }

    await Bookmark.create({ user: req.user._id, resource: req.params.resourceId });
    res.json({ success: true, bookmarked: true, message: 'Resource bookmarked!' });
  } catch (err) {
    // Duplicate key race condition — treat as already bookmarked
    if (err.code === 11000) {
      return res.json({ success: true, bookmarked: true, message: 'Already bookmarked.' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/bookmarks/check/:resourceId — is this resource bookmarked by current user?
router.get('/check/:resourceId', protect, async (req, res) => {
  try {
    const exists = await Bookmark.exists({ user: req.user._id, resource: req.params.resourceId });
    res.json({ success: true, bookmarked: !!exists });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
