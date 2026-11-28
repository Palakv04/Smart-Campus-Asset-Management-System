import mongoose from 'mongoose';

export const NOTIFICATION_CATEGORIES = [
  'Asset Alerts',
  'Maintenance Updates',
  'Assignment Alerts',
  'Notice Updates',
  'System Alerts',
  'User Activities',
];
export const NOTIFICATION_PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];

const notificationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
      maxlength: [200, 'Notification title cannot exceed 200 characters'],
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: {
        values: NOTIFICATION_CATEGORIES,
        message: '{VALUE} is not a valid notification category',
      },
      default: 'System Alerts',
    },
    priority: {
      type: String,
      enum: {
        values: NOTIFICATION_PRIORITIES,
        message: '{VALUE} is not a valid notification priority',
      },
      default: 'Medium',
    },
    recipientUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    recipientDepartment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
    relatedEntityType: {
      type: String,
      enum: ['Asset', 'Assignment', 'MaintenanceTicket', 'Notice', 'DisplayScreen', 'User', null],
      default: null,
    },
    relatedEntityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    relatedRoute: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

notificationSchema.pre('validate', function validateTarget(next) {
  if (!this.recipientUser && !this.recipientDepartment) {
    this.invalidate(
      'recipientUser',
      'Notification must target either a recipientUser or a recipientDepartment'
    );
  }
  next();
});

notificationSchema.index({ recipientUser: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ recipientDepartment: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ category: 1, priority: 1 });

export const Notification =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
export default Notification;
