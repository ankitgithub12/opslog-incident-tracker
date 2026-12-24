import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { User } from '../src/models/User.js';
import { createToken } from '../src/services/authService.js';

let mongo;
let userCount = 0;

export async function startDb() {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  // Wait for the unique indexes, otherwise duplicate checks could pass by luck.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

export async function clearDb() {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((collection) => collection.deleteMany({})));
}

export async function stopDb() {
  await mongoose.disconnect();
  await mongo?.stop();
}

/** Saves a user directly, skipping the slow password hashing. They can't log in with a password. */
export async function createUser(role = 'engineer') {
  userCount += 1;
  const user = await User.create({
    name: `Test User ${userCount}`,
    email: `user${userCount}@example.com`,
    passwordHash: 'not-a-real-hash',
    role,
  });
  return { user, token: createToken(user.id) };
}
