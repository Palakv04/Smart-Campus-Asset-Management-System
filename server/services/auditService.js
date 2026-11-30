import { AssetHistory } from '../models/AssetHistory.js';
import { Notification } from '../models/Notification.js';
import { emitToUser, emitToDepartment } from '../utils/socketEmitter.js';

export async function recordAssetHistory(
  {
    asset,
    department = null,
    actor,
    action,
    description = '',
    previousValue = '',
    newValue = '',
    relatedEntityType = null,
    relatedEntityId = null,
    metadata = {},
  },
  session = null
) {
  const doc = {
    asset,
    department,
    actor,
    action,
    description,
    previousValue,
    newValue,
    relatedEntityType,
    relatedEntityId,
    metadata,
    occurredAt: new Date(),
  };

  if (session) {
    const [created] = await AssetHistory.create([doc], { session });
    return created;
  }
  return AssetHistory.create(doc);
}

export async function dispatchNotification(
  {
    title,
    message,
    category = 'System Alerts',
    priority = 'Medium',
    recipientUser = null,
    recipientDepartment = null,
    relatedEntityType = null,
    relatedEntityId = null,
    relatedRoute = '',
  },
  session = null
) {
  if (!recipientUser && !recipientDepartment) return null;

  const doc = {
    title,
    message,
    category,
    priority,
    recipientUser,
    recipientDepartment,
    relatedEntityType,
    relatedEntityId,
    relatedRoute,
  };

  let created;
  if (session) {
    const [docCreated] = await Notification.create([doc], { session });
    created = docCreated;
  } else {
    created = await Notification.create(doc);
  }

  // Real-time notification delivery via Socket.IO
  try {
    if (recipientUser) {
      emitToUser(recipientUser, 'notification:new', created);
    }
    if (recipientDepartment) {
      emitToDepartment(recipientDepartment, 'notification:new', created);
    }
  } catch {
    // Socket emission errors must never fail business logic
  }

  return created;
}
