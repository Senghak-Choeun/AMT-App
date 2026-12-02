const assert = require('node:assert/strict');
const test = require('node:test');
const jwt = require('jsonwebtoken');

process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/notification-test';
process.env.JWT_SECRET = 'notification-test-secret';
process.env.INTERNAL_API_KEY = 'notification-test-key';

const app = require('../app');
const Notification = require('../models/notification.model');
const NotificationPreference = require('../models/preference.model');
const NotificationReceipt = require('../models/notificationReceipt.model');
const PushToken = require('../models/pushToken.model');
const eventConsumer = require('../services/eventConsumer');
const pushDelivery = require('../services/pushDelivery');

const notificationId = '507f1f77bcf86cd799439011';
let server;
let url;

function token(claims = {}) {
  return jwt.sign({ id: 'user-1', role: 'user', ...claims }, process.env.JWT_SECRET, { algorithm: 'HS256' });
}

async function request(path, { method = 'GET', auth = token(), body } = {}) {
  const headers = auth ? { Authorization: `Bearer ${auth}` } : {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${url}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: response.status === 204 ? null : await response.json() };
}

test.before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  url = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));

test('internal event ingestion requires key and creates valid producer events', async () => {
  const originalPublishEvent = eventConsumer.publishEvent;
  let created;
  eventConsumer.publishEvent = async (event) => { created = event; return null; };
  try {
    const denied = await fetch(`${url}/api/v1/internal/events`, { method: 'POST' });
    assert.equal(denied.status, 401);

    const accepted = await fetch(`${url}/api/v1/internal/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-internal-api-key': 'notification-test-key' },
      body: JSON.stringify({ event_id: 'event-service:1:published', type: 'event.published', recipient_role: 'user' }),
    });
    assert.deepEqual(await accepted.json(), { status: 'created' });
    assert.deepEqual(created, { event_id: 'event-service:1:published', type: 'event.published', recipient_id: undefined, recipient_role: 'user', data: {} });
  } finally {
    eventConsumer.publishEvent = originalPublishEvent;
  }
});

test('direct event delivery accepts object data', async () => {
  const originalCreate = Notification.create;
  const originalSendPushNotifications = pushDelivery.sendPushNotifications;
  let created;
  let pushDelivered = false;
  Notification.create = async (notification) => {
    created = notification;
  };
  pushDelivery.sendPushNotifications = async () => { pushDelivered = true; };

  try {
    await eventConsumer.publishEvent({
      event_id: 'direct-object-data',
      type: 'event.published',
      recipient_role: 'user',
      data: { source: 'direct' },
    });
    assert.deepEqual(created.data, { source: 'direct' });
    assert.equal(pushDelivered, true);
  } finally {
    Notification.create = originalCreate;
    pushDelivery.sendPushNotifications = originalSendPushNotifications;
  }
});

test('push tokens can only be registered and removed by their authenticated owner', async () => {
  const originals = {
    findOneAndUpdate: PushToken.findOneAndUpdate,
    deleteOne: PushToken.deleteOne,
  };
  let registration;
  let removal;
  PushToken.findOneAndUpdate = async (...args) => { registration = args; };
  PushToken.deleteOne = async (...args) => { removal = args; };

  try {
    const registered = await request('/api/v1/push-tokens', {
      method: 'POST',
      body: { token: 'ExponentPushToken[test-device]' },
    });
    assert.deepEqual(registered, { status: 201, body: { status: 'registered' } });
    assert.deepEqual(registration[0], { token: 'ExponentPushToken[test-device]' });
    assert.deepEqual(registration[1].$set, { userId: 'user-1', role: 'user' });

    const invalid = await request('/api/v1/push-tokens', {
      method: 'POST',
      body: { token: 'not-an-expo-token' },
    });
    assert.equal(invalid.status, 400);

    const removed = await request('/api/v1/push-tokens', {
      method: 'DELETE',
      body: { token: 'ExponentPushToken[test-device]' },
    });
    assert.equal(removed.status, 204);
    assert.deepEqual(removal[0], { token: 'ExponentPushToken[test-device]', userId: 'user-1' });
  } finally {
    Object.assign(PushToken, originals);
  }
});

test('new users can read old role notifications without a saved preference', async () => {
  const originalAggregate = Notification.aggregate;
  const originalPreferenceFindOne = NotificationPreference.findOne;
  const expectedFilter = { $or: [{ recipientId: 'new-user' }, { recipientRole: 'user' }] };
  const oldNotification = {
    id: notificationId,
    eventId: 'old-event',
    type: 'event.published',
    title: 'Community update',
    message: 'An older role-wide announcement',
    data: {},
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    expiresAt: null,
    readAt: null,
  };
  NotificationPreference.findOne = async () => null;
  Notification.aggregate = async (pipeline) => {
    assert.deepEqual(pipeline[0].$match, expectedFilter);
    return pipeline.some((stage) => stage.$count)
      ? [{ unreadCount: 1 }]
      : [oldNotification];
  };

  try {
    const userToken = token({ id: 'new-user' });
    const preference = await request('/api/v1/notification-preferences/me', { auth: userToken });
    assert.deepEqual(preference, {
      status: 200,
      body: { userId: 'new-user', inAppEnabled: true, mutedTypes: [] },
    });

    const notifications = await request('/api/v1/notifications', { auth: userToken });
    assert.equal(notifications.status, 200);
    assert.equal(notifications.body[0].id, notificationId);

    const unreadCount = await request('/api/v1/notifications/unread-count', { auth: userToken });
    assert.deepEqual(unreadCount, { status: 200, body: { unreadCount: 1 } });

    Notification.aggregate = async () => [];
    assert.deepEqual(await request('/api/v1/notifications/unread-count', { auth: userToken }), {
      status: 200,
      body: { unreadCount: 0 },
    });
  } finally {
    Notification.aggregate = originalAggregate;
    NotificationPreference.findOne = originalPreferenceFindOne;
  }
});

test('receipt schema and user mutations keep role notifications shared', async () => {
  assert.equal(Notification.schema.path('readAt'), undefined);
  assert.deepEqual(
    NotificationReceipt.schema.indexes().find(([fields]) => fields.notificationId === 1 && fields.userId === 1),
    [{ notificationId: 1, userId: 1 }, { unique: true }],
  );

  const originals = {
    aggregate: Notification.aggregate,
    preferenceFindOne: NotificationPreference.findOne,
    receiptFindOneAndUpdate: NotificationReceipt.findOneAndUpdate,
    receiptBulkWrite: NotificationReceipt.bulkWrite,
  };
  const receiptUpdates = [];
  let bulkOperations;
  NotificationPreference.findOne = async () => null;
  Notification.aggregate = async (pipeline) => {
    if (pipeline.some((stage) => stage.$project?._id === 1)) return [{ _id: notificationId }];
    return [{ id: notificationId, type: 'event.published', readAt: null }];
  };
  NotificationReceipt.findOneAndUpdate = async (filter, update) => {
    receiptUpdates.push({ filter, update });
    return { readAt: new Date('2026-10-17T00:00:00.000Z') };
  };
  NotificationReceipt.bulkWrite = async (operations) => { bulkOperations = operations; };

  try {
    const read = await request(`/api/v1/notifications/${notificationId}/read`, { method: 'PATCH' });
    assert.equal(read.status, 200);
    assert.deepEqual(receiptUpdates[0].filter, { notificationId, userId: 'user-1' });
    assert.equal(receiptUpdates[0].update.$setOnInsert.deletedAt, null);

    const otherUserRead = await request(`/api/v1/notifications/${notificationId}/read`, {
      method: 'PATCH', auth: token({ id: 'user-2' }),
    });
    assert.equal(otherUserRead.status, 200);
    assert.deepEqual(receiptUpdates[1].filter, { notificationId, userId: 'user-2' });

    const all = await request('/api/v1/notifications/read-all', { method: 'PATCH' });
    assert.deepEqual(all, { status: 200, body: { markedRead: 1 } });
    assert.equal(bulkOperations[0].updateOne.filter.userId, 'user-1');
    assert.equal(bulkOperations[0].updateOne.filter.notificationId, notificationId);

    const deleted = await request(`/api/v1/notifications/${notificationId}`, { method: 'DELETE' });
    assert.equal(deleted.status, 204);
    assert.deepEqual(receiptUpdates[2].filter, { notificationId, userId: 'user-1' });
    assert.ok(receiptUpdates[2].update.$set.deletedAt instanceof Date);
  } finally {
    Object.assign(Notification, { aggregate: originals.aggregate });
    Object.assign(NotificationPreference, { findOne: originals.preferenceFindOne });
    Object.assign(NotificationReceipt, {
      findOneAndUpdate: originals.receiptFindOneAndUpdate,
      bulkWrite: originals.receiptBulkWrite,
    });
  }
});