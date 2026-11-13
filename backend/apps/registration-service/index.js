const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const connectDB = require('./db');
const app = require('./app');

// Fixed Port: Set to 5001 to align with your API Gateway configuration
const PORT = process.env.PORT || 5001;

async function start() {
  await connectDB();
  app.listen(PORT, () => console.log(`Register Service running on port ${PORT}`));
}

start().catch((error) => {
  console.error(`Register Service startup failed: ${error.message}`);
  process.exit(1);
});