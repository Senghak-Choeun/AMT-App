const mongoose = require('mongoose');

const pushTokenSchema = new mongoose.Schema(
  {
    token: { type: String, required: true, trim: true, unique: true },
    userId: { type: String, required: true, trim: true, index: true },
    role: { type: String, required: true, trim: true, index: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model('PushToken', pushTokenSchema);
