import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { inject } from 'vitest';
import { Incident } from '../src/models/Incident.js';
import { Service } from '../src/models/Service.js';
import { User } from '../src/models/User.js';
import { createToken } from '../src/services/authService.js';

let userCount = 0;
let serviceCount = 0;

export async function startDb() {
  await mongoose.connect(inject('mongoUri'), { dbName: `test-${randomUUID()}` });
  // Wait for the unique indexes, otherwise duplicate checks could pass by luck.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

export async function clearDb() {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((collection) => collection.deleteMany({})));
}

export async function stopDb() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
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

export function createService(overrides = {}) {
  serviceCount += 1;
  return Service.create({ name: `Service ${serviceCount}`, ...overrides });
}

/** Saves an open incident directly. Pass a `service` in overrides to reuse one. */
export async function createIncidentFor(user, overrides = {}) {
  const service = overrides.service ?? (await createService()).id;
  return Incident.create({
    title: 'Checkout is failing',
    description: 'Customers see an error when they pay.',
    severity: 'SEV2',
    reportedBy: user.id,
    timeline: [{ type: 'created', actor: user.id }],
    ...overrides,
    service,
  });
}
