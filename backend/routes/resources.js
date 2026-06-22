const express = require('express');
const router = express.Router();
const Resource = require('../models/Resource');
const { Download, Bookmark } = require('../models/index');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { uploadResource, deleteFile } = require('../middleware/upload');
const { notify } = require('../utils/notify');

// Whitelist of sortable fields — prevents arbitrary/unsafe sort injection via query params
const SORT_WHITELIST = {
  newest: '-createdAt',
  oldest: 'createdAt',
  downloads: '-downloadCount',
  popular: '-downloadCount -viewCount',
  views: '-viewCount',
};
const safeSort = (key) => SORT_WHITELIST[key] || SORT_WHITELIST.newest;

// GET /api/resources — public, with filters + pagination + safe sorting
router.get('/', optionalAuth, async (req, res) => {
  try {
    const {
      type, branch, semester, subject, status, tags,
      search, page = 1, limit = 12, sort = 'newest',
    } = req.query;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 12)); // cap limit to prevent abuse

    const filter = {};
    if (type) filter.type = type;
    if (branch) filter.branch = branch;
    if (semester) filter.semester = Number(semester);
    if (subject) filter.subject = subject;
    if (tags) filter.tags = { $in: tags.split(',').map(t => t.trim().toLowerCase()) };

    // Public only sees approved; faculty/admin can see all / filter by status
    if (!req.user || req.user.role === 'student') {
      filter.status = 'approved';
    } else if (status) {
      filter.status = status;
    }

    if (search) {
      filter.$text = { $search: search };
    }

    const skip = (pageNum - 1) * limitNum;

    const [resources, total] = await Promise.all([
      Resource.find(filter)
        .populate('subject', 'name code')
        .populate('uploadedBy', 'name role')
        .sort(safeSort(sort))
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Resource.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: resources,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/resources/trending — most downloaded + liked in recent period
router.get('/trending', async (req, res) => {
  try {
    const resources = await Resource.aggregate([
      { $match: { status: 'approved' } },
      { $addFields: { likeCount: { $size: { $ifNull: ['$likes', []] } } } },
      { $sort: { downloadCount: -1, likeCount: -1, viewCount: -1 } },
      { $limit: 8 },
      { $lookup: { from: 'subjects', localField: 'subject', foreignField: '_id', as: 'subject' } },
      { $unwind: { path: '$subject', preserveNullAndEmptyArrays: true } },
      { $lookup: { from: 'users', localField: 'uploadedBy', foreignField: '_id', as: 'uploadedBy' } },
      { $unwind: { path: '$uploadedBy', preserveNullAndEmptyArrays: true } },
      { $project: { 'uploadedBy.password': 0, 'uploadedBy.email': 0 } },
    ]);
    res.json({ success: true, data: resources });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/resources/recommended — personalized to the logged-in user's branch/semester,
// excluding resources they've already downloaded. Falls back to trending for guests.
router.get('/recommended', optionalAuth, async (req, res) => {
  try {
    if (!req.user) {
      const fallback = await Resource.find({ status: 'approved' })
        .sort('-downloadCount').limit(8)
        .populate('subject', 'name code').lean();
      return res.json({ success: true, data: fallback });
    }

    const downloaded = await Download.find({ user: req.user._id }).distinct('resource');

    const filter = {
      status: 'approved',
      _id: { $nin: downloaded },
    };
    if (req.user.branch) filter.branch = req.user.branch;
    if (req.user.semester) filter.semester = req.user.semester;

    let recommendations = await Resource.find(filter)
      .sort('-downloadCount -viewCount')
      .limit(8)
      .populate('subject', 'name code')
      .populate('uploadedBy', 'name')
      .lean();

    // If not enough branch/semester matches, top up with general trending (still excluding downloaded)
    if (recommendations.length < 8) {
      const existingIds = recommendations.map(r => r._id.toString());
      const topUp = await Resource.find({
        status: 'approved',
        _id: { $nin: [...downloaded, ...existingIds] },
      })
        .sort('-downloadCount')
        .limit(8 - recommendations.length)
        .populate('subject', 'name code')
        .populate('uploadedBy', 'name')
        .lean();
      recommendations = [...recommendations, ...topUp];
    }

    res.json({ success: true, data: recommendations });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/resources/:id
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id)
      .populate('subject', 'name code')
      .populate('uploadedBy', 'name role avatar')
      .populate('approvedBy', 'name');

    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    if (resource.status !== 'approved' && (!req.user || req.user.role === 'student')) {
      return res.status(403).json({ success: false, message: 'Resource not available.' });
    }

    // Increment view count
    await Resource.findByIdAndUpdate(req.params.id, { $inc: { viewCount: 1 } });

    let bookmarked = false;
    if (req.user) {
      bookmarked = !!(await Bookmark.exists({ user: req.user._id, resource: resource._id }));
    }

    res.json({ success: true, data: resource, bookmarked });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/resources — faculty/admin upload only
router.post('/', protect, authorize('faculty', 'admin'), uploadResource.single('file'), async (req, res) => {
  try {
    const { title, description, type, subject, branch, semester, videoUrl, tags, year, examType } = req.body;

    if (!req.file && !videoUrl) {
      return res.status(400).json({ success: false, message: 'Please upload a file or provide a video URL.' });
    }

    const resourceData = {
      title, description, type, subject, branch,
      semester: Number(semester),
      uploadedBy: req.user._id,
      tags: tags ? tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean) : [],
      year: year ? Number(year) : undefined,
      examType,
    };

    if (req.file) {
      resourceData.fileUrl = req.file.path;
      resourceData.filePublicId = req.file.filename;
      resourceData.fileSize = req.file.size;
      resourceData.fileType = req.file.mimetype.includes('pdf') ? 'pdf' : 'image';
    }

    if (videoUrl) {
      resourceData.videoUrl = videoUrl;
      resourceData.fileType = 'link';
    }

    // Faculty/admin uploads are auto-approved
    if (req.user.role !== 'student') {
      resourceData.status = 'approved';
      resourceData.approvedBy = req.user._id;
      resourceData.approvedAt = new Date();
    }

    const resource = await Resource.create(resourceData);
    await resource.populate('subject', 'name code');

    res.status(201).json({
      success: true,
      message: req.user.role === 'student'
        ? 'Upload submitted for approval!'
        : 'Resource uploaded and published!',
      data: resource,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/resources/:id/download — track download + log history
router.post('/:id/download', protect, async (req, res) => {
  try {
    const resource = await Resource.findByIdAndUpdate(
      req.params.id,
      { $inc: { downloadCount: 1 } },
      { new: true }
    );
    if (!resource) return res.status(404).json({ success: false, message: 'Not found.' });

    // Log to download history (used for "My Downloads" and recommendations)
    await Download.create({ user: req.user._id, resource: resource._id });

    res.json({ success: true, fileUrl: resource.fileUrl });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/resources/:id/like
router.post('/:id/like', protect, async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) return res.status(404).json({ success: false, message: 'Not found.' });

    const liked = resource.likes.includes(req.user._id);
    if (liked) {
      resource.likes.pull(req.user._id);
    } else {
      resource.likes.push(req.user._id);
    }
    await resource.save();

    // Notify the uploader (skip self-likes)
    if (!liked && resource.uploadedBy.toString() !== req.user._id.toString()) {
      await notify({
        user: resource.uploadedBy,
        type: 'resource_liked',
        title: 'Someone liked your resource',
        message: `"${resource.title}" just got a new like.`,
        link: `/resources/${resource._id}`,
        relatedResource: resource._id,
      });
    }

    res.json({ success: true, liked: !liked, likeCount: resource.likes.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/resources/:id/status — faculty/admin only, notifies uploader
router.patch('/:id/status', protect, authorize('faculty', 'admin'), async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    const resource = await Resource.findByIdAndUpdate(
      req.params.id,
      {
        status,
        approvedBy: req.user._id,
        approvedAt: new Date(),
        ...(rejectionReason && { rejectionReason }),
      },
      { new: true }
    ).populate('uploadedBy', 'name email');

    if (resource?.uploadedBy) {
      await notify({
        user: resource.uploadedBy._id,
        type: status === 'approved' ? 'resource_approved' : 'resource_rejected',
        title: status === 'approved' ? 'Your upload was approved! 🎉' : 'Your upload needs changes',
        message: status === 'approved'
          ? `"${resource.title}" is now live for everyone to see.`
          : `"${resource.title}" was rejected. ${rejectionReason || ''}`.trim(),
        link: `/resources/${resource._id}`,
        relatedResource: resource._id,
      });
    }

    res.json({ success: true, message: `Resource ${status}!`, data: resource });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/resources/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) return res.status(404).json({ success: false, message: 'Not found.' });

    const isOwner = resource.uploadedBy.toString() === req.user._id.toString();
    if (!isOwner && !['faculty', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    if (resource.filePublicId) await deleteFile(resource.filePublicId);
    await resource.deleteOne();
    await Bookmark.deleteMany({ resource: resource._id });

    res.json({ success: true, message: 'Resource deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
