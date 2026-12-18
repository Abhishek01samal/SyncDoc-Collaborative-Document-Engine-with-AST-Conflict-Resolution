import http from 'http';
import mongoose from 'mongoose';
import { createApp } from './app';
import { config } from './config';
import { attachYjsServer } from './ws/yjsServer';

async function start() {
  await mongoose.connect(config.mongoUri);
  console.log('MongoDB connected');

  const app = createApp();
  const server = http.createServer(app);
  attachYjsServer(server);

  server.listen(config.port, () => {
    console.log(`SyncDoc backend listening on http://localhost:${config.port}`);
    console.log(`Yjs websocket endpoint ws://localhost:${config.port}/collab/<documentId>`);
  });
}

start().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
