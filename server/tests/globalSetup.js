import { MongoMemoryServer } from 'mongodb-memory-server';

/** Starts one MongoDB for the whole run. Each test file gets its own database in it. */
export default async function setup(project) {
  const mongo = await MongoMemoryServer.create();
  project.provide('mongoUri', mongo.getUri());
  return () => mongo.stop();
}
