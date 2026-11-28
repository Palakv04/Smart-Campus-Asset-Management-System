import { Notification, NOTIFICATION_CATEGORIES, NOTIFICATION_PRIORITIES } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import {
  assertObjectId,
  buildPaginationMeta,
  parsePagination,
} from '../utils/queryHelpers.js';

export async function listNotifications(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    // Filter: personal notifications OR department-wide alerts
    const targetFilter = {
      $or: [
        { recipientUser: req.user._id },
        ...(req.user.department ? [{ recipientDepartment: req.user.department }] : []),
      ],
    };

    const filter = { ...targetFilter };

    if (req.query.unreadOnly === 'true' || req.query.isRead === 'false') {
      filter.isRead = false;
    } else if (req.query.isRead === 'true') {
      filter.isRead = true;
    }

    if (req.query.category && NOTIFICATION_CATEGORIES.includes(req.query.category)) {
      filter.category = req.query.category;
    }
    if (req.query.priority && NOTIFICATION_PRIORITIES.includes(req.query.priority)) {
      filter.priority = req.query.priority;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ ...targetFilter, isRead: false }),
    ]);

    return sendSuccess(res, {
      message: 'Notifications fetched successfully',
      data: {
        notifications,
        unreadCount,
      },
      meta: buildPaginationMeta({ page, limit, total }),
    });
  } catch (err) {
    return next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    assertObjectId(req.params.id, 'notification ID');
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      throw new ApiError(404, 'Notification not found');
    }

    const isOwnUser = notification.recipientUser && String(notification.recipientUser) === String(req.user._id);
    const isOwnDept = notification.recipientDepartment && String(notification.recipientDepartment) === String(req.user.department);

    if (!isOwnUser && !isOwnDept && req.user.role !== 'Super Admin') {
      throw new ApiError(403, 'Permission denied');
    }

    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();

    return sendSuccess(res, {
      message: 'Notification marked as read',
      data: notification,
    });
  } catch (err) {
    return next(err);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    const targetFilter = {
      $or: [
        { recipientUser: req.user._id },
        ...(req.user.department ? [{ recipientDepartment: req.user.department }] : []),
      ],
      isRead: false,
    };

    const updateRes = await Notification.updateMany(targetFilter, {
      $set: { isRead: true, readAt: new Date() },
    });

    return sendSuccess(res, {
      message: 'All notifications marked as read',
      data: { modifiedCount: updateRes.modifiedCount },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteNotification(req, res, next) {
  try {
    assertObjectId(req.params.id, 'notification ID');
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      throw new ApiError(404, 'Notification not found');
    }

    const isOwnUser = notification.recipientUser && String(notification.recipientUser) === String(req.user._id);
    if (!isOwnUser && req.user.role !== 'Super Admin') {
      throw new ApiError(403, 'Only the direct recipient or Super Admin can delete a notification');
    }

    await Notification.findByIdAndDelete(notification._id);

    return sendSuccess(res, {
      message: 'Notification deleted successfully',
      data: { id: notification._id },
    });
  } catch (err) {
    return next(err);
  }
}

export async function clearAllNotifications(req, res, next) {
  try {
    const deleteFilter =
      req.user.role === 'Super Admin' || req.user.role === 'Department Admin'
        ? {
            $or: [
              { recipientUser: req.user._id },
              ...(req.user.department ? [{ recipientDepartment: req.user.department }] : []),
            ],
          }
        : { recipientUser: req.user._id };

    const result = await Notification.deleteMany(deleteFilter);

    return sendSuccess(res, {
      message: 'Cleared all permitted notifications',
      data: { deletedCount: result.deletedCount },
    });
  } catch (err) {
    return next(err);
  }
}
