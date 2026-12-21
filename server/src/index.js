// Starts the CampusFix server.
//   npm run dev  -> API only on port 3000 (Vite serves the React app on 5173 and proxies /api)
//   npm start    -> "--production": API + built React app together on ONE port (3000)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase } from './db.js';
import { createApp } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const production = process.argv.includes('--production');
const clientDist = path.resolve(__dirname, '..', '..', 'client', 'dist');

if (production && !fs.existsSync(path.join(clientDist, 'index.html'))) {
  console.error('The React app has not been built yet. Run "npm run build" first, then "npm start".');
  process.exit(1);
}

const db = openDatabase();

// Remind the user to seed an empty database (otherwise there is no admin account).
const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
if (userCount === 0) {
  console.warn('The database is empty. Run "npm run seed" to create the demo accounts and data.');
}

const app = createApp({ db, clientDist: production ? clientDist : undefined });

app.listen(PORT, () => {
  if (production) {
    console.log(`CampusFix is running at http://localhost:${PORT}`);
  } else {
    console.log(`CampusFix API is running at http://localhost:${PORT}/api`);
  }
});
