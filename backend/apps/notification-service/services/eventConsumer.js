const Notification = require('../models/notification.model');
const { createNotification } = require('./templates');
const { allowsDirectDelivery } = require('./preferences');

async function publishEvent(event) {
  await storeMessage(event);
  return null;
}

function parseMessage(message) {
  let data = {};
  if (message.data) {
    try {
      data = JSON.parse(message.data);
    } catch (_error) {
      const error = new Error('Event data is not valid JSON');
      error.name = 'InvalidNotificationEvent';
      throw error;
    }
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
