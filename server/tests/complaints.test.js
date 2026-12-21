// Module 2 - Complaint Management API tests (student side).
import { beforeEach, describe, expect, it } from 'vitest';
import { ALI, SARA, VALID_COMPLAINT, createTestApp, loginAs } from './helpers.js';

let app;
let db;
beforeEach(() => {
  ({ app, db } = createTestApp());
});

describe('Student complaints', () => {
  it('T04 - a student submits a complaint: 201, status Pending, first history entry', async () => {
    const sara = await loginAs(app, SARA);
    const res = await sara.post('/api/complaints').send(VALID_COMPLAINT);

    expect(res.status).toBe(201);
    expect(res.body.complaint).toMatchObject({
      title: VALID_COMPLAINT.title,
      location: VALID_COMPLAINT.location,
      categoryName: 'Electricity',
      status: 'Pending',
      studentName: 'Sara Ahmed'
    });
    expect(res.body.complaint.history).toHaveLength(1);
    expect(res.body.complaint.history[0]).toMatchObject({ oldStatus: null, newStatus: 'Pending' });

    // It appears first in "my complaints"
    const mine = await sara.get('/api/complaints/mine');
    expect(mine.body.complaints[0].id).toBe(res.body.complaint.id);
  });

  it('T05 - rejects an empty complaint with 400 and a message per field (negative)', async () => {
    const sara = await loginAs(app, SARA);
    const before = db.prepare('SELECT COUNT(*) AS n FROM complaints').get().n;

    const res = await sara.post('/api/complaints').send({ title: '   ', description: '' });

    expect(res.status).toBe(400);
    expect(res.body.fields).toEqual({
      categoryId: 'Please choose a category.',
      title: 'Title is required.',
      location: 'Location is required.',
      description: 'Description is required.'
    });
    expect(db.prepare('SELECT COUNT(*) AS n FROM complaints').get().n).toBe(before);
  });

  it('T05b - rejects an unknown category and too-short text (negative)', async () => {
    const sara = await loginAs(app, SARA);

    const badCategory = await sara.post('/api/complaints').send({ ...VALID_COMPLAINT, categoryId: 99 });
    expect(badCategory.status).toBe(400);
    expect(badCategory.body.fields.categoryId).toBe('Please choose a valid category.');

    const tooShort = await sara.post('/api/complaints').send({ ...VALID_COMPLAINT, description: 'short' });
    expect(tooShort.status).toBe(400);
    expect(tooShort.body.fields.description).toBe('Description must be at least 10 characters.');
  });

  it("T12 - a student cannot read another student's complaint history (negative)", async () => {
    const sara = await loginAs(app, SARA);
    const ali = await loginAs(app, ALI);
    const { body } = await ali.post('/api/complaints').send(VALID_COMPLAINT);

    const res = await sara.get(`/api/complaints/${body.complaint.id}/history`);
    expect(res.status).toBe(403);

    const own = await ali.get(`/api/complaints/${body.complaint.id}/history`);
    expect(own.status).toBe(200);
    expect(own.body.history).toHaveLength(1);
  });

  it("T12b - students only see their own complaints in /mine", async () => {
    const sara = await loginAs(app, SARA);
    const res = await sara.get('/api/complaints/mine');

    expect(res.status).toBe(200);
    expect(res.body.complaints.length).toBeGreaterThan(0);
    expect(res.body.complaints.every((c) => c.studentName === 'Sara Ahmed')).toBe(true);
  });
});
