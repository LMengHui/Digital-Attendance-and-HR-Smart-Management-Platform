const fs = require('node:fs');
const path = require('node:path');

const resolveFile = (root, urlPath) => {
  let clean;
  try {
    clean = decodeURIComponent(new URL(urlPath, 'http://127.0.0.1').pathname).replace(/^\/+/, '');
  } catch {
    return null;
  }

  const target = path.resolve(root, clean);
  const relative = path.relative(root, target);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) return null;
  if (fs.existsSync(target) && fs.statSync(target).isFile()) return target;
  if (clean.includes('.')) return null;
  return path.join(root, 'index.html');
};

module.exports = { resolveFile };
