const http = require('http');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');

async function start() {
  try {
    await connectDB(env.MONGO_URI);
    console.log('Connected to MongoDB');

    const server = http.createServer(app);
    server.listen(env.PORT, () => {
      console.log(`IncidentDesk API listening on http://localhost:${env.PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`\nReceived ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        console.log('HTTP server and MongoDB connection closed.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Failed to start IncidentDesk API:', error);
    process.exit(1);
  }
}

start();
