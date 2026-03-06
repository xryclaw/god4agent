// Copy docs/ directory to public/docs/ for serving as static files
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const docsSrc = path.join(__dirname, '..', 'docs');
const docsDest = path.join(__dirname, 'public', 'docs');

function copyDir(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

if (fs.existsSync(docsSrc)) {
  copyDir(docsSrc, docsDest);
  console.log('✅ Docs copied to public/docs');
} else {
  console.log('⚠️  Docs directory not found, skipping');
}
