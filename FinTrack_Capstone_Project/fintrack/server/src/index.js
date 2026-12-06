const mongoose = require('mongoose');
const config = require('./config');
const app = require('./app');

async function start() {
  await mongoose.connect(config.mongoUri);
  console.log('[db] connected to MongoDB');
  app.listen(config.port, () => console.log(`[server] running on http://localhost:${config.port}`));
}

start().catch((err) => {
  console.error('[server] could not start:', err.message);
  process.exit(1);
});
