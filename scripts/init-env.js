import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const example = path.join(root, 'server', '.env.example');
const target = path.join(root, 'server', '.env');

if (fs.existsSync(target)) {
  console.log('server/.env already exists - leaving it untouched.');
} else {
  const secret = crypto.randomBytes(32).toString('hex');
  const contents = fs.readFileSync(example, 'utf8').replace('JWT_SECRET=change-me', `JWT_SECRET=${secret}`);
  fs.writeFileSync(target, contents);
  console.log('Created server/.env with a freshly generated JWT secret.');
}
