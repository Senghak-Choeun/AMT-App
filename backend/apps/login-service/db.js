const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const options = process.env.MONGO_TLS === 'true'
      ? { tls: true, tlsAllowInvalidCertificates: true }
      : {};
    const conn = await mongoose.connect(process.env.MONGO_URI, options);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Database Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;