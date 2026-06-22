const mongoose = require('mongoose');

// ── Subject ───────────────────────────────────────────────────────────────────
const subjectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  code: {
    type: String,
    trim: true,
    uppercase: true,
  },
  branch: {
    type: String,
    required: true,
    enum: ['CSE', 'ECE', 'ME', 'Civil', 'EEE', 'IT', 'MBA', 'MCA', 'Other'],
  },
  semester: {
    type: Number,
    required: true,
    min: 1,
    max: 8,
  },
  description: String,
  isActive: {
    type: Boolean,
    default: true,
  },
}, { timestamps: true });

subjectSchema.index({ branch: 1, semester: 1 });
subjectSchema.index({ name: 'text', code: 'text' });

// ── Notice ────────────────────────────────────────────────────────────────────
const noticeSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  message: {
    type: String,
    required: true,
    maxlength: 5000,
  },
  category: {
    type: String,
    enum: ['exam', 'event', 'holiday', 'general', 'urgent', 'result'],
    default: 'general',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium',
  },
  targetBranch: {
    type: String,
    enum: ['ALL', 'CSE', 'ECE', 'ME', 'Civil', 'EEE', 'IT', 'MBA', 'MCA'],
    default: 'ALL',
  },
  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  expiresAt: Date,
  attachmentUrl: String,
}, { timestamps: true });

noticeSchema.index({ targetBranch: 1, isActive: 1, createdAt: -1 });
noticeSchema.index({ priority: 1, createdAt: -1 });

// ── Assignment ────────────────────────────────────────────────────────────────
const assignmentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  description: {
    type: String,
    maxlength: 2000,
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true,
  },
  branch: {
    type: String,
    required: true,
    enum: ['CSE', 'ECE', 'ME', 'Civil', 'EEE', 'IT', 'MBA', 'MCA', 'Other'],
  },
  semester: {
    type: Number,
    required: true,
    min: 1,
    max: 8,
  },
  fileUrl: String,
  filePublicId: String,
  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  dueDate: {
    type: Date,
    required: true,
  },
  maxMarks: {
    type: Number,
    default: 10,
  },
  submissions: [{
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    fileUrl: String,
    submittedAt: { type: Date, default: Date.now },
    marks: Number,
    feedback: String,
  }],
  isActive: {
    type: Boolean,
    default: true,
  },
}, { timestamps: true });

assignmentSchema.index({ branch: 1, semester: 1, dueDate: 1 });
assignmentSchema.index({ postedBy: 1 });

// ── Bookmark ──────────────────────────────────────────────────────────────────
const bookmarkSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  resource: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resource',
    required: true,
  },
}, { timestamps: true });

bookmarkSchema.index({ user: 1, resource: 1 }, { unique: true });
bookmarkSchema.index({ user: 1, createdAt: -1 });

// ── Report ────────────────────────────────────────────────────────────────────
const reportSchema = new mongoose.Schema({
  resource: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resource',
    required: true,
  },
  reportedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  reason: {
    type: String,
    required: true,
    enum: ['copyright', 'spam', 'inappropriate', 'wrong_category', 'broken_link', 'duplicate', 'other'],
  },
  details: {
    type: String,
    maxlength: 1000,
  },
  status: {
    type: String,
    enum: ['pending', 'reviewed', 'dismissed', 'actioned'],
    default: 'pending',
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  reviewedAt: Date,
  reviewNote: String,
}, { timestamps: true });

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ resource: 1 });
reportSchema.index({ reportedBy: 1, resource: 1 });

// ── Notification ──────────────────────────────────────────────────────────────
const notificationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  type: {
    type: String,
    enum: [
      'resource_approved', 'resource_rejected', 'new_notice',
      'assignment_posted', 'assignment_due_soon', 'resource_liked',
      'report_resolved', 'account_role_changed', 'system',
    ],
    required: true,
  },
  title: {
    type: String,
    required: true,
    maxlength: 150,
  },
  message: {
    type: String,
    required: true,
    maxlength: 500,
  },
  link: String, // frontend route to navigate to, e.g. /resources/:id
  relatedResource: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resource',
  },
  isRead: {
    type: Boolean,
    default: false,
  },
}, { timestamps: true });

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ user: 1, createdAt: -1 });
// Auto-expire notifications after 90 days to keep the collection lean
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

// ── Download (history log) ───────────────────────────────────────────────────
const downloadSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  resource: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resource',
    required: true,
  },
}, { timestamps: true });

downloadSchema.index({ user: 1, createdAt: -1 });
downloadSchema.index({ resource: 1, createdAt: -1 });

module.exports = {
  Subject: mongoose.model('Subject', subjectSchema),
  Notice: mongoose.model('Notice', noticeSchema),
  Assignment: mongoose.model('Assignment', assignmentSchema),
  Bookmark: mongoose.model('Bookmark', bookmarkSchema),
  Report: mongoose.model('Report', reportSchema),
  Notification: mongoose.model('Notification', notificationSchema),
  Download: mongoose.model('Download', downloadSchema),
};
