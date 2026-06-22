// routes/subjects.js
const express = require('express');
const subjectRouter = express.Router();
const { Subject } = require('../models/index');
const { protect, authorize } = require('../middleware/auth');

subjectRouter.get('/', async (req, res) => {
  try {
    const { branch, semester } = req.query;
    const filter = { isActive: true };
    if (branch) filter.branch = branch;
    if (semester) filter.semester = Number(semester);
    const subjects = await Subject.find(filter).sort('name').lean();
    res.json({ success: true, data: subjects });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

subjectRouter.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const subject = await Subject.create(req.body);
    res.status(201).json({ success: true, message: 'Subject created!', data: subject });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

subjectRouter.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, data: subject });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

subjectRouter.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    await Subject.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true, message: 'Subject removed.' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = subjectRouter;
