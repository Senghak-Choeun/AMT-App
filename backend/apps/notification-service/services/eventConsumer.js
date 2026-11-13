const Notification = require('../models/notification.model');
const { createNotification } = require('./templates');
const { allowsDirectDelivery } = require('./preferences');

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
  try {
    if (!(await allowsDirectDelivery(notification))) return;
    await Notification.create(notification);
  } catch (error) {
    // A duplicate event is already stored and can be ignored.
    if (error?.code !== 11000) throw error;
  }
}

async function startConsumer() {
  console.log('[Notification] Direct event delivery enabled');
}

async function stopConsumer() {
}

module.exports = { publishEvent, startConsumer, stopConsumer };
