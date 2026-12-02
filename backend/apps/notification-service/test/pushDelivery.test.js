const assert = require('node:assert/strict');
const test = require('node:test');

const NotificationPreference = require('../models/preference.model');
const PushToken = require('../models/pushToken.model');
const { sendPushNotifications } = require('../services/pushDelivery');

test('role notifications are pushed only to registered devices with enabled, unmuted preferences', async () => {
  const originals = {
    pushFind: PushToken.find,
    preferenceFind: NotificationPreference.find,
    fetch: global.fetch,
  };
  const devices = [
    { token: 'ExponentPushToken[enabled]', userId: 'user-1' },
    { token: 'ExponentPushToken[muted]', userId: 'user-2' },
    { token: 'ExponentPushToken[disabled]', userId: 'user-3' },
  ];
  let messages;
  PushToken.find = (filter) => {
    assert.deepEqual(filter, { role: 'user' });
    return { lean: async () => devices };
  };
  NotificationPreference.find = (filter) => {
    assert.deepEqual(filter, { userId: { $in: ['user-1', 'user-2', 'user-3'] } });
    return {
      lean: async () => [
        { userId: 'user-1', inAppEnabled: true, mutedTypes: [] },
        { userId: 'user-2', inAppEnabled: true, mutedTypes: ['event.published'] },
        { userId: 'user-3', inAppEnabled: false, mutedTypes: [] },
      ],
    };
  };
  global.fetch = async (url, options) => {
    assert.equal(url, 'https://exp.host/--/api/v2/push/send');
    messages = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({ data: messages.map(() => ({ status: 'ok', id: 'ticket-1' })) }),
    };
  };

  try {
    await sendPushNotifications({
      _id: { toString: () => 'notification-1' },
      recipientRole: 'user',
      title: 'New event published',
      message: 'A new event has been published.',
      type: 'event.published',
      data: { screen: 'event-details' },
    });

    assert.equal(messages.length, 1);
    assert.equal(messages[0].to, 'ExponentPushToken[enabled]');
    assert.deepEqual(messages[0].data, {
      screen: 'event-details',
      notificationId: 'notification-1',
    });
  } finally {
    PushToken.find = originals.pushFind;
    NotificationPreference.find = originals.preferenceFind;
    global.fetch = originals.fetch;
  }
});
