import mongoose from 'mongoose';
import { createApp } from './app.js';
import { env } from './config/env.js';

try {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  console.log('Connected to MongoDB');
} catch (err) {
  console.error(`Could not connect to MongoDB: ${err.message}`);
  process.exit(1);
}

createApp().listen(env.PORT, (err) => {
  if (err) {
    console.error(`Could not start the server: ${err.message}`);
    process.exit(1);
  }
  console.log(`API listening on http://localhost:${env.PORT}`);
});
