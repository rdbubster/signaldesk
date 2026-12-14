import mongoose from 'mongoose';

const postmortemSchema = new mongoose.Schema(
  {
    rootCause: { type: String, default: '', trim: true },
    resolution: { type: String, default: '', trim: true },
    preventiveAction: { type: String, default: '', trim: true },
    lessonsLearned: { type: String, default: '', trim: true },
    documentedAt: { type: Date },
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    incidentCode: {
      type: String,
      unique: true,
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Affected service is required'],
    },
    severity: {
      type: String,
      enum: ['Critical', 'High', 'Medium', 'Low'],
      required: true,
    },
    status: {
      type: String,
      enum: ['Open', 'Acknowledged', 'Investigating', 'Resolved'],
      default: 'Open',
    },
    owner: {
      type: String,
      default: 'Unassigned',
      trim: true,
    },
    environment: {
      type: String,
      enum: ['Production', 'Staging', 'Development'],
      default: 'Production',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    postmortem: {
      type: postmortemSchema,
      default: () => ({}),
    },
  },
  { timestamps: true }
);

export default mongoose.model('Incident', incidentSchema);
