// Admin API tests: role checks, status updates (Module 2), search/filter and summary (Module 3).
import { beforeEach, describe, expect, it } from 'vitest';
import { ADMIN, SARA, VALID_COMPLAINT, createTestApp, loginAs } from './helpers.js';

let app;
beforeEach(() => {
  ({ app } = createTestApp());
});

// Helper: the count for one status from the summary response
const countOf = (summary, status) => summary.byStatus.find((s) => s.status === status).count;

describe('Admin routes', () => {
  it('T06 - a student gets 403 from every admin route (negative)', async () => {
    const sara = await loginAs(app, SARA);

    expect((await sara.get('/api/admin/complaints')).status).toBe(403);
    expect((await sara.get('/api/admin/summary')).status).toBe(403);
    const patch = await sara.patch('/api/admin/complaints/1/status').send({ status: 'Resolved' });
    expect(patch.status).toBe(403);
    expect(patch.body.error).toBe('You do not have permission to do this.');
  });

  it('T08 - admin updates the status with a remark; the student sees the new status and history', async () => {
    const sara = await loginAs(app, SARA);
    const admin = await loginAs(app, ADMIN);
    const { body } = await sara.post('/api/complaints').send(VALID_COMPLAINT);
    const id = body.complaint.id;

    const res = await admin
      .patch(`/api/admin/complaints/${id}/status`)
      .send({ status: 'In Progress', remark: 'Electrician assigned.' });

    expect(res.status).toBe(200);
    expect(res.body.complaint).toMatchObject({ status: 'In Progress', adminRemark: 'Electrician assigned.' });
    expect(res.body.complaint.history.map((h) => h.newStatus)).toEqual(['Pending', 'In Progress']);

    const mine = await sara.get('/api/complaints/mine');
    const seen = mine.body.complaints.find((c) => c.id === id);
    expect(seen.status).toBe('In Progress');
    expect(seen.adminRemark).toBe('Electrician assigned.');
    expect(seen.history).toHaveLength(2);
    expect(seen.history[1]).toMatchObject({
      oldStatus: 'Pending',
      newStatus: 'In Progress',
      remark: 'Electrician assigned.',
      changedByRole: 'admin'
    });
  });

  it('T09 - rejects an invalid status value and a backwards change (negative)', async () => {
    const admin = await loginAs(app, ADMIN);

    const invalid = await admin.patch('/api/admin/complaints/1/status').send({ status: 'Closed' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.fields.status).toBe('Choose a valid status: Pending, In Progress or Resolved.');

    // Complaint 1 in the seed data is Resolved, which is final.
    const backwards = await admin.patch('/api/admin/complaints/1/status').send({ status: 'Pending' });
    expect(backwards.status).toBe(400);
    expect(backwards.body.fields.status).toMatch(/already resolved/);

    const missing = await admin.patch('/api/admin/complaints/9999/status').send({ status: 'Resolved' });
    expect(missing.status).toBe(404);
  });

  it('T10 - the summary totals change after a new complaint and a status update', async () => {
    const sara = await loginAs(app, SARA);
    const admin = await loginAs(app, ADMIN);
    const before = (await admin.get('/api/admin/summary')).body;

    const { body } = await sara.post('/api/complaints').send(VALID_COMPLAINT);
    const afterSubmit = (await admin.get('/api/admin/summary')).body;
    expect(afterSubmit.total).toBe(before.total + 1);
    expect(countOf(afterSubmit, 'Pending')).toBe(countOf(before, 'Pending') + 1);

    await admin.patch(`/api/admin/complaints/${body.complaint.id}/status`).send({ status: 'Resolved' });
    const afterUpdate = (await admin.get('/api/admin/summary')).body;
    expect(countOf(afterUpdate, 'Pending')).toBe(countOf(before, 'Pending'));
    expect(countOf(afterUpdate, 'Resolved')).toBe(countOf(before, 'Resolved') + 1);

    const electricity = afterUpdate.byCategory.find((c) => c.name === 'Electricity');
    const electricityBefore = before.byCategory.find((c) => c.name === 'Electricity');
    expect(electricity.total).toBe(electricityBefore.total + 1);
    expect(electricity.resolved).toBe(electricityBefore.resolved + 1);
    // Every category is listed, and the category totals add up to the overall total
    expect(afterUpdate.byCategory).toHaveLength(5);
    expect(afterUpdate.byCategory.reduce((sum, c) => sum + c.total, 0)).toBe(afterUpdate.total);
  });

  it('T11 - search and filters work, and SQL injection text is treated as plain text (negative)', async () => {
    const admin = await loginAs(app, ADMIN);

    const pending = await admin.get('/api/admin/complaints').query({ status: 'Pending' });
    expect(pending.status).toBe(200);
    expect(pending.body.complaints.length).toBeGreaterThan(0);
    expect(pending.body.complaints.every((c) => c.status === 'Pending')).toBe(true);

    const internet = await admin.get('/api/admin/complaints').query({ category: 5, search: 'wi-fi' });
    expect(internet.body.complaints.map((c) => c.title)).toEqual(['Wi-Fi keeps disconnecting']);

    const injection = await admin.get('/api/admin/complaints').query({ search: "' OR 1=1 --" });
    expect(injection.status).toBe(200);
    expect(injection.body.complaints).toEqual([]);

    const badFilter = await admin.get('/api/admin/complaints').query({ status: 'Done' });
    expect(badFilter.status).toBe(400);
  });
});
