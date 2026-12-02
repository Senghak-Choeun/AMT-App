const Notification = require('../models/notification.model');
const { createNotification } = require('./templates');
const { allowsDirectDelivery } = require('./preferences');
const pushDelivery = require('./pushDelivery');

async function publishEvent(event) {
  await storeMessage(event);
  return null;
}

function parseMessage(message) {
  let data = {};
  if (typeof message.data === 'string') {
    try {
      data = JSON.parse(message.data);
    } catch (_error) {
      const error = new Error('Event data is not valid JSON');
      error.name = 'InvalidNotificationEvent';
      throw error;
    }
  } else if (message.data && typeof message.data === 'object' && !Array.isArray(message.data)) {
    data = message.data;
  }
  return { ...message, data };
}

async function storeMessage(message) {
  let notification;
  try {
    notification = createNotification(parseMessage(message));
  } catch (error) {
    error.name = 'InvalidNotificationEvent';
    throw error;
  }
  if (!(await allowsDirectDelivery(notification))) return;
  let storedNotification;
  try {
    storedNotification = await Notification.create(notification);
  } catch (error) {
    if (error?.code === 11000) return;
    throw error;
  }
  await pushDelivery.sendPushNotifications(storedNotification);
}

async function startConsumer() {
  console.log('[Notification] Direct event delivery enabled');
}

async function stopConsumer() {
}

module.exports = { publishEvent, startConsumer, stopConsumer };
