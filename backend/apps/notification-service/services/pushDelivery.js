const NotificationPreference = require('../models/preference.model');
const PushToken = require('../models/pushToken.model');

const expoPushUrl = 'https://exp.host/--/api/v2/push/send';
const maxBatchSize = 100;

async function findRecipientDevices(notification) {
  const recipientFilters = [];
  if (notification.recipientId) recipientFilters.push({ userId: notification.recipientId });
  if (notification.recipientRole) recipientFilters.push({ role: notification.recipientRole });
  const filter = recipientFilters.length === 1 ? recipientFilters[0] : { $or: recipientFilters };
  return PushToken.find(filter).lean();
}

async function sendPushBatch(messages, devices) {
  const response = await fetch(expoPushUrl, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Accept-Encoding': 'gzip, deflate',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(messages),
  });
  if (!response.ok) {
    throw new Error(`Expo Push Service returned HTTP ${response.status}`);
  }

  const result = await response.json();
  if (!Array.isArray(result.data) || result.data.length !== messages.length) {
    throw new Error('Expo Push Service returned an invalid ticket response');
  }

  const failures = [];
  for (const [index, ticket] of result.data.entries()) {
    if (ticket.status === 'ok') continue;
    if (ticket.details?.error === 'DeviceNotRegistered') {
      await PushToken.deleteOne({ token: devices[index].token });
      continue;
    }
    failures.push(ticket.message || 'Expo Push Service rejected a notification');
  }
  if (failures.length) {
    throw new Error(`Expo Push Service rejected ${failures.length} notification(s): ${failures.join('; ')}`);
  }
}

async function sendPushNotifications(notification) {
  const devices = await findRecipientDevices(notification);
  if (!devices.length) {
    console.warn('[Notification] Push delivery skipped: no registered device tokens');
    return;
  }

  const userIds = [...new Set(devices.map(({ userId }) => userId))];
  const preferences = await NotificationPreference.find({ userId: { $in: userIds } }).lean();
  const preferencesByUser = new Map(preferences.map((preference) => [preference.userId, preference]));
  const eligibleDevices = devices.filter((device) => {
    const preference = preferencesByUser.get(device.userId);
    return preference?.inAppEnabled !== false &&
      !(preference?.mutedTypes ?? []).includes(notification.type);
  });
  if (!eligibleDevices.length) {
    console.warn('[Notification] Push delivery skipped: all devices have disabled or muted this notification');
    return;
  }

  for (let offset = 0; offset < eligibleDevices.length; offset += maxBatchSize) {
    const batch = eligibleDevices.slice(offset, offset + maxBatchSize);
    const messages = batch.map(({ token }) => ({
      to: token,
      sound: 'default',
      title: notification.title,
      body: notification.message,
      data: {
        ...notification.data,
        notificationId: notification._id.toString(),
      },
    }));
    await sendPushBatch(messages, batch);
  }
}

module.exports = { sendPushNotifications };
