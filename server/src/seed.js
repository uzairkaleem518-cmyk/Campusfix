// Seed script ("npm run seed"): rebuilds campusfix.db with demo data:
// 1 admin, 2 students, the 5 categories and 10 sample complaints in mixed statuses,
// each with its status history. Also exported so the tests can seed an in-memory database.
import bcrypt from 'bcrypt';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSchema, dropSchema, openDatabase } from './db.js';

export const DEMO_PASSWORDS = {
  admin: 'Admin@123',
  student: 'Student@123'
};

export const DEMO_USERS = [
  { key: 'admin', fullName: 'Campus Admin', email: 'admin@campusfix.local', role: 'admin' },
  { key: 'sara', fullName: 'Sara Ahmed', email: 'sara@campusfix.local', role: 'student' },
  { key: 'ali', fullName: 'Ali Raza', email: 'ali@campusfix.local', role: 'student' }
];

export const CATEGORIES = ['Classroom', 'Laboratory', 'Furniture', 'Electricity', 'Internet'];

// Each complaint lists its later status changes: [status, remark, days after submission].
const SAMPLE_COMPLAINTS = [
  {
    student: 'sara', category: 'Classroom', daysAgo: 1,
    title: 'Projector not turning on',
    location: 'Block A, Room 101',
    description: 'The ceiling projector does not power on. The lecturer could not show slides in the morning class.',
    changes: []
  },
  {
    student: 'ali', category: 'Furniture', daysAgo: 6,
    title: 'Broken chairs in lecture hall',
    location: 'Block B, Lecture Hall 2',
    description: 'At least six chairs in the back rows have broken backrests and are unsafe to sit on.',
    changes: [['In Progress', 'Carpenter assigned. Replacement chairs ordered.', 2]]
  },
  {
    student: 'sara', category: 'Internet', daysAgo: 12,
    title: 'Wi-Fi keeps disconnecting',
    location: 'Main Library, 2nd Floor',
    description: 'The campus Wi-Fi drops every few minutes on the second floor of the library, so online resources do not load.',
    changes: [
      ['In Progress', 'IT team is checking the access point on this floor.', 1],
      ['Resolved', 'Faulty access point replaced. Signal tested and stable.', 3]
    ]
  },
  {
    student: 'ali', category: 'Laboratory', daysAgo: 2,
    title: 'Fume hood fan very noisy',
    location: 'Chemistry Lab 3',
    description: 'The fume hood fan makes a loud grinding noise and the airflow feels weaker than normal.',
    changes: []
  },
  {
    student: 'sara', category: 'Electricity', daysAgo: 9,
    title: 'Power socket sparking',
    location: 'Computer Lab 1, Row C',
    description: 'The wall socket next to desk C4 sparks when a charger is plugged in. Students have stopped using it.',
    changes: [
      ['In Progress', 'Socket isolated. Electrician scheduled.', 0],
      ['Resolved', 'Socket and wiring replaced and safety-tested.', 1]
    ]
  },
  {
    student: 'ali', category: 'Classroom', daysAgo: 4,
    title: 'Whiteboard heavily stained',
    location: 'Block A, Room 204',
    description: 'The whiteboard has permanent marker stains that cannot be cleaned, so writing on it is hard to read.',
    changes: [['In Progress', 'New whiteboard requested from stores.', 1]]
  },
  {
    student: 'sara', category: 'Internet', daysAgo: 0,
    title: 'Lab computers have no internet',
    location: 'CS Lab 2',
    description: 'None of the computers in CS Lab 2 can open websites since this morning. The network cable seems fine.',
    changes: []
  },
  {
    student: 'ali', category: 'Electricity', daysAgo: 5,
    title: 'Ceiling fan not working',
    location: 'Block C, Room 305',
    description: 'Two of the three ceiling fans in the room do not turn on, which makes afternoon classes very hot.',
    changes: [['In Progress', 'Electrician will replace the fan capacitors.', 1]]
  },
  {
    student: 'sara', category: 'Furniture', daysAgo: 15,
    title: 'Wobbly desks in reading hall',
    location: 'Main Library, Reading Hall',
    description: 'Several desks in the reading hall wobble badly because their legs are loose.',
    changes: [['Resolved', 'All desk legs tightened and levelled.', 2]]
  },
  {
    student: 'ali', category: 'Laboratory', daysAgo: 3,
    title: 'Microscope lamps not working',
    location: 'Biology Lab 1',
    description: 'Four microscopes have dead lamps, so groups have to share the remaining ones during practicals.',
    changes: []
  }
];

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// ISO time (whole minutes) for a moment relative to "now", so every sample date is in the past.
function isoAt(ms) {
  const date = new Date(ms);
  date.setUTCSeconds(0, 0);
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

// Fills an open database with the demo data. Existing tables are dropped first.
export function seedDatabase(db, { bcryptRounds = 10 } = {}) {
  dropSchema(db);
  createSchema(db);

  const insertUser = db.prepare(
    'INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)'
  );
  const insertCategory = db.prepare('INSERT INTO categories (name) VALUES (?)');
  const insertComplaint = db.prepare(
    `INSERT INTO complaints (user_id, category_id, title, location, description, status, admin_remark, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertHistory = db.prepare(
    `INSERT INTO complaint_status_history (complaint_id, old_status, new_status, remark, changed_by, changed_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  const run = db.transaction(() => {
    // Users (passwords are stored only as bcrypt hashes)
    const userIds = {};
    for (const user of DEMO_USERS) {
      const hash = bcrypt.hashSync(DEMO_PASSWORDS[user.role], bcryptRounds);
      userIds[user.key] = insertUser.run(user.fullName, user.email, hash, user.role).lastInsertRowid;
    }

    // Categories
    const categoryIds = {};
    for (const name of CATEGORIES) {
      categoryIds[name] = insertCategory.run(name).lastInsertRowid;
    }

    // Complaints, oldest first, each with its full history
    // Submitted N days and 3 hours ago; each admin change happens some days + 5 hours later.
    const now = Date.now();
    const ordered = [...SAMPLE_COMPLAINTS].sort((a, b) => b.daysAgo - a.daysAgo);
    for (const sample of ordered) {
      const studentId = userIds[sample.student];
      const createdMs = now - sample.daysAgo * DAY - 3 * HOUR;
      const changeTime = (afterDays) => isoAt(createdMs + afterDays * DAY + 5 * HOUR);
      const createdAt = isoAt(createdMs);
      const last = sample.changes[sample.changes.length - 1];
      const status = last ? last[0] : 'Pending';
      const remark = last ? last[1] : null;
      const updatedAt = last ? changeTime(last[2]) : createdAt;

      const complaintId = insertComplaint.run(
        studentId, categoryIds[sample.category], sample.title, sample.location,
        sample.description, status, remark, createdAt, updatedAt
      ).lastInsertRowid;

      insertHistory.run(complaintId, null, 'Pending', null, studentId, createdAt);
      let previous = 'Pending';
      for (const [newStatus, changeRemark, afterDays] of sample.changes) {
        insertHistory.run(complaintId, previous, newStatus, changeRemark, userIds.admin, changeTime(afterDays));
        previous = newStatus;
      }
    }
  });

  run();
}

// Run directly ("node src/seed.js"): seed the real database file and print the logins.
// (paths are compared case-insensitively because Windows drive letters may differ in case)
const thisFile = path.resolve(fileURLToPath(import.meta.url)).toLowerCase();
const startedFile = process.argv[1] ? path.resolve(process.argv[1]).toLowerCase() : '';
if (thisFile === startedFile) {
  const db = openDatabase();
  seedDatabase(db);
  const count = (table) => db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count;

  console.log('Database seeded: campusfix.db');
  console.log(`  users: ${count('users')}, categories: ${count('categories')}, complaints: ${count('complaints')}, history entries: ${count('complaint_status_history')}`);
  console.log('Demo logins:');
  for (const user of DEMO_USERS) {
    console.log(`  ${user.role.padEnd(7)} ${user.email.padEnd(24)} ${DEMO_PASSWORDS[user.role]}`);
  }
  db.close();
}
