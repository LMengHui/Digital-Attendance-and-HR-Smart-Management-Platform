const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { resolveFile } = require('../electron/static-file.cjs');

test('serves app routes and files inside the client root', (t) => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'attendance-path-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const root = path.join(temp, 'client');
  fs.mkdirSync(path.join(root, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(root, 'index.html'), 'app');
  fs.writeFileSync(path.join(root, 'assets', 'app.js'), 'asset');

  assert.equal(resolveFile(root, '/employees/42'), path.join(root, 'index.html'));
  assert.equal(resolveFile(root, '/assets/app.js?v=1'), path.join(root, 'assets', 'app.js'));
  assert.equal(resolveFile(root, '/missing.js'), null);
});

test('rejects traversal paths and malformed URL encoding', (t) => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'attendance-path-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const root = path.join(temp, 'client');
  const sibling = path.join(temp, 'client-backup');
  fs.mkdirSync(root);
  fs.mkdirSync(sibling);
  fs.writeFileSync(path.join(root, 'index.html'), 'app');
  fs.writeFileSync(path.join(sibling, 'secret.txt'), 'secret');

  assert.equal(resolveFile(root, '/%2e%2e%2fclient-backup/secret.txt'), null);
  assert.equal(resolveFile(root, '/%E0%A4%A'), null);
});
