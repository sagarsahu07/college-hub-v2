const express = require('express');
const router = express.Router();
const { Assignment } = require('../models/index');
const { protect, authorize } = require('../middleware/auth');
const { uploadResource } = require('../middleware/upload');

router.get('/', protect, async (req, res) => {
  try {
    const { branch, semester, subject, page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const filter = { isActive: true };
    if (branch) filter.branch = branch;
    if (semester) filter.semester = Number(semester);
    if (subject) filter.subject = subject;
    if (req.user.role === 'student') {
      filter.branch = req.user.branch || filter.branch;
      filter.semester = req.user.semester || filter.semester;
    }

    const [assignments, total] = await Promise.all([
      Assignment.find(filter)
        .populate('subject', 'name code')
        .populate('postedBy', 'name')
        .sort('dueDate')
        .skip((pageNum - 1) * limit)
        .limit(Number(limit))
        .lean(),
      Assignment.countDocuments(filter),
    ]);

    // .lean() returns submissions[].student as a raw ObjectId, which the
    // frontend can't directly compare against the logged-in user's string id.
    // Stringify it here so `submission.student === user.id` works as expected.
    const data = assignments.map(a => ({
      ...a,
      submissions: (a.submissions || []).map(s => ({ ...s, student: s.student?.toString() })),
    }));

    res.json({ success: true, data, pagination: { total, page: pageNum, pages: Math.ceil(total / limit) } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/', protect, authorize('faculty', 'admin'), uploadResource.single('file'), async (req, res) => {
  try {
    const data = { ...req.body, postedBy: req.user._id };
    if (req.file) { data.fileUrl = req.file.path; data.filePublicId = req.file.filename; }
    const assignment = await Assignment.create(data);
    await assignment.populate(['subject', 'postedBy']);
    res.status(201).json({ success: true, message: 'Assignment posted!', data: assignment });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/:id/submit', protect, authorize('student'), uploadResource.single('file'), async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ success: false, message: 'Assignment not found.' });
    if (new Date() > new Date(assignment.dueDate)) {
      return res.status(400).json({ success: false, message: 'Submission deadline has passed.' });
    }
    const alreadySubmitted = assignment.submissions.find(s => s.student.toString() === req.user._id.toString());
    if (alreadySubmitted) return res.status(400).json({ success: false, message: 'You have already submitted.' });

    assignment.submissions.push({
      student: req.user._id,
      fileUrl: req.file?.path || '',
      submittedAt: new Date(),
    });
    await assignment.save();
    res.json({ success: true, message: 'Assignment submitted!' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
