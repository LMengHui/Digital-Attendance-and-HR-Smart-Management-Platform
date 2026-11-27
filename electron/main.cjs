const { app, BrowserWindow, Menu, shell, screen } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const { resolveFile } = require('./static-file.cjs');

const PORT = 31919;
const ROOT = path.join(__dirname, '..', 'dist', 'client');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

const server = http.createServer((req, res) => {
  const file = resolveFile(ROOT, req.url || '/');
  if (!file || !fs.existsSync(file)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=86400',
  });
  fs.createReadStream(file).pipe(res);
});

const listen = (port) =>
  new Promise((resolve, reject) => {
    const onError = (err) => {
      server.removeListener('listening', onListening);
      reject(err);
    };
    const onListening = () => {
      server.removeListener('error', onError);
      resolve(server.address().port);
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, '127.0.0.1');
  });

const launch = (port) => {
  const area = screen.getPrimaryDisplay().workAreaSize;
  const width = Math.min(1440, Math.max(1120, Math.round(area.width * 0.92)));
  const height = Math.min(900, Math.max(700, Math.round(area.height * 0.92)));
  const win = new BrowserWindow({
    width,
    height,
    minWidth: 1120,
    minHeight: 700,
    title: '恒盛信安数字化考勤人事智能管理平台',
    backgroundColor: '#f5f4ef',
    autoHideMenuBar: true,
    show: false,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
      devTools: false,
    },
  });

  Menu.setApplicationMenu(null);
  win.setMenuBarVisibility(false);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://localhost') || url.startsWith('http://127.0.0.1')) {
      return { action: 'allow' };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  win.once('ready-to-show', () => {
    win.show();
    win.focus();
  });

  win.loadURL(`http://127.0.0.1:${port}/`);
};

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  app.whenReady().then(async () => {
    let port;
    try {
      port = await listen(PORT);
    } catch {
      port = await listen(0);
    }
    launch(port);
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) launch(port);
    });
  });

  app.on('window-all-closed', () => {
    server.close();
    app.quit();
  });
}
