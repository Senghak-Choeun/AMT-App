const express = require('express');
const authenticate = require('../middleware/authenticate');
const PushToken = require('../models/pushToken.model');

const router = express.Router();
const expoPushTokenPattern = /^(?:Exponent|Expo)PushToken\[[A-Za-z0-9._-]+\]$/;

router.use(authenticate);

router.post('/', async (req, res) => {
  const { token } = req.body || {};
  if (typeof token !== 'string' || !expoPushTokenPattern.test(token.trim())) {
    return res.status(400).json({ message: 'A valid Expo push token is required' });
  }

  await PushToken.findOneAndUpdate(
    { token: token.trim() },
    { $set: { userId: req.user.id, role: req.user.role } },
    { new: true, upsert: true, runValidators: true },
  );
  return res.status(201).json({ status: 'registered' });
});

router.delete('/', async (req, res) => {
  const { token } = req.body || {};
  if (typeof token !== 'string' || !expoPushTokenPattern.test(token.trim())) {
    return res.status(400).json({ message: 'A valid Expo push token is required' });
  }

  await PushToken.deleteOne({ token: token.trim(), userId: req.user.id });
  return res.status(204).send();
});

module.exports = router;
