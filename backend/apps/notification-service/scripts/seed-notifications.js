const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const mongoose = require('mongoose');
const Notification = require('../models/notification.model');
const pushDelivery = require('../services/pushDelivery');
const { mongoUri } = require('../config');

const now = Date.now();
const ago = (days, hours = 0) =>
  new Date(now - (days * 24 * 60 * 60 * 1000) - (hours * 60 * 60 * 1000));

const notifications = [
  {
    eventId: 'seed:community-marathon-2026',
    type: 'event.published',
    title: 'Community Marathon 2026',
    message: 'Join the 10K community marathon this Saturday. Registration is open for runners, volunteers, and supporters.',
    data: { category: 'marathon', screen: 'events' },
    age: ago(1),
  },
  {
    eventId: 'seed:volunteer-cleanup-day',
    type: 'event.published',
    title: 'Volunteer Cleanup Day',
    message: 'Help us clean the riverside park on Sunday morning. Meet at the main entrance at 7:00 AM.',
    data: { category: 'volunteer', screen: 'events' },
    age: ago(2),
  },
  {
    eventId: 'seed:creative-workshop',
    type: 'event.published',
    title: 'Creative Leadership Workshop',
    message: 'Build practical leadership and teamwork skills in our hands-on workshop for young community members.',
    data: { category: 'workshop', screen: 'events' },
    age: ago(3),
  },
  {
    eventId: 'seed:ai-training-program',
    type: 'event.updated',
    title: 'AI Skills Training',
    message: 'The beginner-friendly AI training program now has a new session on prompt design and responsible AI use.',
    data: { category: 'ai-training', screen: 'events' },
    age: ago(5),
  },
  {
    eventId: 'seed:cyber-safety-training',
    type: 'event.published',
    title: 'Cyber Safety Training',
    message: 'Learn how to protect personal accounts, recognize phishing links, and stay safe online.',
    data: { category: 'cyber-training', screen: 'events' },
    age: ago(7),
  },
  {
    eventId: 'seed:blood-donation-volunteer',
    type: 'event.updated',
    title: 'Blood Donation Volunteer Drive',
    message: 'Volunteers are needed to support the community blood donation drive at the central hall.',
    data: { category: 'volunteer', screen: 'events' },
    age: ago(9),
  },
  {
    eventId: 'seed:first-aid-workshop',
    type: 'event.published',
    title: 'First Aid Workshop',
    message: 'Join a practical first aid session covering basic CPR, wound care, and emergency response.',
    data: { category: 'workshop', screen: 'events' },
    age: ago(12),
  },
  {
    eventId: 'seed:marathon-volunteer-briefing',
    type: 'event.updated',
    title: 'Marathon Volunteer Briefing',
    message: 'The marathon volunteer briefing is scheduled for Friday. Check your assigned shift and route before attending.',
    data: { category: 'marathon', screen: 'events' },
    age: ago(14),
  },
];

async function seedNotifications() {
  await mongoose.connect(mongoUri);

  let inserted = 0;
  let updated = 0;

  for (const notification of notifications) {
    const { age, ...fields } = notification;
    const result = await Notification.updateOne(
      { eventId: fields.eventId, recipientRole: 'user' },
      {
        $set: {
          ...fields,
          recipientRole: 'user',
          recipientId: undefined,
          createdAt: age,
          updatedAt: age,
        },
        $setOnInsert: {},
      },
      { upsert: true },
    );

    if (result.upsertedCount) {
      const createdNotification = await Notification.findById(result.upsertedId);
      if (!createdNotification) {
        throw new Error(`Seeded notification was not found: ${fields.eventId}`);
      }
      await pushDelivery.sendPushNotifications(createdNotification);
      inserted += result.upsertedCount;
    } else {
      updated += result.modifiedCount;
    }
  }

  console.log(`[Notification] Seed complete: ${inserted} inserted, ${updated} updated`);
}

seedNotifications()
  .catch((error) => {
    console.error('[Notification] Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
