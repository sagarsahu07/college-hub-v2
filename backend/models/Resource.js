const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters'],
  },
  type: {
    type: String,
    required: true,
    enum: ['notes', 'pyq', 'assignment', 'book', 'video_link', 'other'],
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
  fileUrl: {
    type: String,
    default: '',
  },
  filePublicId: {
    type: String,
    default: '',
  },
  videoUrl: {
    type: String,
    default: '',
  },
  fileType: {
    type: String,
    enum: ['pdf', 'doc', 'image', 'video', 'link', 'other'],
    default: 'pdf',
  },
  fileSize: Number,
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  approvedAt: Date,
  rejectionReason: String,
  downloadCount: {
    type: Number,
    default: 0,
  },
  viewCount: {
    type: Number,
    default: 0,
  },
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  tags: [String],
  year: Number,  // for PYQs
  examType: {    // for PYQs
    type: String,
    enum: ['mid-term', 'end-term', 'quiz', 'practical', 'other'],
  },
}, {
  timestamps: true,
});

// Indexes for fast filtering
resourceSchema.index({ branch: 1, semester: 1, type: 1, status: 1 });
resourceSchema.index({ subject: 1, status: 1 });
resourceSchema.index({ uploadedBy: 1 });
resourceSchema.index({ status: 1, createdAt: -1 });
resourceSchema.index({ downloadCount: -1 });
resourceSchema.index({ title: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('Resource', resourceSchema);
