import mongoose from 'mongoose';
import { STATUSES, WORK_MODES } from '../constants.js';

const statusChangeSchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const jobApplicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    company: { type: String, required: true, trim: true, maxlength: 100 },
    role: { type: String, required: true, trim: true, maxlength: 100 },
    status: { type: String, enum: STATUSES, default: 'applied' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    workMode: { type: String, enum: WORK_MODES, default: 'onsite' },
    jobUrl: { type: String, trim: true, default: '' },
    appliedOn: { type: Date, default: null },
    followUpOn: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
    statusHistory: { type: [statusChangeSchema], default: [] },
  },
  { timestamps: true, toJSON: { versionKey: false } },
);

// Document-level check: path validators only run for modified paths, so a change to
// appliedOn alone would otherwise skip the comparison.
jobApplicationSchema.pre('validate', function checkDateOrder() {
  if (this.appliedOn && this.followUpOn && this.followUpOn < this.appliedOn) {
    this.invalidate('followUpOn', 'Follow-up date cannot be before the applied date');
  }
});

jobApplicationSchema.index({ user: 1, status: 1 });
jobApplicationSchema.index({ user: 1, createdAt: -1 });
jobApplicationSchema.index({ user: 1, followUpOn: 1 });

export default mongoose.model('JobApplication', jobApplicationSchema);
