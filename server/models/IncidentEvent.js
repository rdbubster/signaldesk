import mongoose from 'mongoose';

const incidentEventSchema = new mongoose.Schema(
  {
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: true,
      index: true,
    },
    eventType: {
      type: String,
      enum: [
        'CREATED',
        'STATUS_CHANGED',
        'OWNER_ASSIGNED',
        'NOTE_ADDED',
        'POSTMORTEM_SAVED',
      ],
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    author: {
      type: String,
      default: 'System',
      trim: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

export default mongoose.model('IncidentEvent', incidentEventSchema);
