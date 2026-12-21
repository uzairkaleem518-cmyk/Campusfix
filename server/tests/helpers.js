// Test helpers: a fresh app + in-memory database filled with the demo seed data,
// and a function that returns a logged-in Supertest "agent" (keeps the session cookie).
import request from 'supertest';
import { openDatabase } from '../src/db.js';
import { createApp } from '../src/app.js';
import { seedDatabase, DEMO_PASSWORDS } from '../src/seed.js';

export const ADMIN = { email: 'admin@campusfix.local', password: DEMO_PASSWORDS.admin };
export const SARA = { email: 'sara@campusfix.local', password: DEMO_PASSWORDS.student };
export const ALI = { email: 'ali@campusfix.local', password: DEMO_PASSWORDS.student };

export function createTestApp() {
  const db = openDatabase(':memory:');
  seedDatabase(db, { bcryptRounds: 4 }); // fewer rounds = faster tests
  return { db, app: createApp({ db }) };
}

// Logs in and returns an agent that sends the session cookie on every request.
export async function loginAs(app, user) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send(user);
  if (res.status !== 200) throw new Error(`Login failed for ${user.email}: ${res.status}`);
  return agent;
}

// Valid complaint body used by several tests.
export const VALID_COMPLAINT = {
  categoryId: 4,
  title: 'Corridor light flickering',
  location: 'Block D, Ground Floor',
  description: 'The tube light near the stairs flickers all day long.'
};
