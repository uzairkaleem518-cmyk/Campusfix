// Module 1 - User Authentication API tests.
import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { ADMIN, SARA, createTestApp, loginAs } from './helpers.js';

let app;
let db;
beforeEach(() => {
  ({ app, db } = createTestApp());
});

describe('Authentication', () => {
  it('T01 - logs in the admin with correct details and sets an httpOnly session cookie', async () => {
    const res = await request(app).post('/api/auth/login').send(ADMIN);

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      id: expect.any(Number),
      fullName: 'Campus Admin',
      email: ADMIN.email,
      role: 'admin'
    });
    expect(res.body.user).not.toHaveProperty('password_hash');
    const cookie = res.headers['set-cookie'].join(';');
    expect(cookie).toMatch(/campusfix\.sid=/);
    expect(cookie).toMatch(/HttpOnly/i);
  });

  it('T02 - rejects a wrong password with 401 (negative)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: SARA.email, password: 'WrongPassword1' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password.');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('T02b - rejects an empty login form with 400 and field messages (negative)', async () => {
    const res = await request(app).post('/api/auth/login').send({});

    expect(res.status).toBe(400);
    expect(res.body.fields).toEqual({
      email: 'Email is required.',
      password: 'Password is required.'
    });
  });

  it('T03 - rejects registration with invalid details (negative)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'A',
      email: 'not-an-email',
      password: '123',
      confirmPassword: '456'
    });

    expect(res.status).toBe(400);
    expect(res.body.fields).toMatchObject({
      fullName: 'Full name must be at least 2 characters.',
      email: 'Enter a valid email address.',
      password: 'Password must be at least 8 characters.',
      confirmPassword: 'Passwords do not match.'
    });
    expect(db.prepare('SELECT COUNT(*) AS n FROM users').get().n).toBe(3);
  });

  it('T03b - registers a new student (hashed password) and rejects a duplicate email', async () => {
    const details = {
      fullName: 'New Student',
      email: 'new.student@campusfix.local',
      password: 'Password123',
      confirmPassword: 'Password123'
    };
    const res = await request(app).post('/api/auth/register').send(details);
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('student');

    const row = db.prepare('SELECT password_hash FROM users WHERE email = ?').get(details.email);
    expect(row.password_hash).not.toBe(details.password);
    expect(row.password_hash).toMatch(/^\$2[aby]\$/); // bcrypt hash

    const duplicate = await request(app)
      .post('/api/auth/register')
      .send({ ...details, email: 'NEW.STUDENT@campusfix.local' });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.fields.email).toBe('An account with this email already exists.');
  });

  it('T07 - blocks protected routes without a session (401) and after logout (negative)', async () => {
    const anonymous = await request(app).get('/api/complaints/mine');
    expect(anonymous.status).toBe(401);
    expect(anonymous.body.error).toBe('Please log in to continue.');

    const agent = await loginAs(app, SARA);
    expect((await agent.get('/api/auth/me')).status).toBe(200);

    expect((await agent.post('/api/auth/logout')).status).toBe(200);
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });
});
