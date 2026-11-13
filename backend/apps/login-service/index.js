const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const connectDB = require('./db');
const app = require('./app');

// Fixed Port: 5002 matches the target in your API Gateway
const PORT = process.env.PORT || 5002;

async function start() {
  await connectDB();
  app.listen(PORT, () => console.log(`Authentication Service running on port ${PORT}`));
}

start().catch((error) => {
  console.error(`Authentication Service startup failed: ${error.message}`);
  process.exit(1);
});