const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const envFile = path.join(root, '.env');
const exampleFile = path.join(root, '.env.example');

if (fs.existsSync(envFile)) {
  if (!fs.statSync(envFile).isFile()) throw new Error('.env exists but is not a file');
  console.log('.env already exists; leaving it unchanged.');
} else {
  fs.copyFileSync(exampleFile, envFile, fs.constants.COPYFILE_EXCL);
  console.log('Created .env from .env.example. Set DB_PASSWORD before connecting.');
}
