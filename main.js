const { app, BrowserWindow, shell, session, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');

/* ===== Ponte de pastas reais (window.radioAPI) =====
   O Explorador "Este Computador" usa esta ponte para ler as unidades e
   pastas reais do PC direto, sem seletor. Sem ela, a interface cai para
   os seletores do Chromium. */
function toBridgeItem(dirPath, entry) {
  const isDir = entry.isDirectory();
  return {
    name: entry.name,
    path: path.join(dirPath, entry.name),
    isDirectory: isDir,
    kind: isDir ? 'dir' : 'file'
  };
}

ipcMain.handle('radio:list-dir', async (_event, dirPath) => {
  const target = String(dirPath || '');
  if (!target) return [];
  const entries = await fs.promises.readdir(target, { withFileTypes: true });
  return entries.map((e) => toBridgeItem(target, e));
});

function listDrivesWmic() {
  return new Promise((resolve) => {
    execFile('wmic', ['logicaldisk', 'get', 'caption'], { timeout: 8000, windowsHide: true }, (err, stdout) => {
      if (err || !stdout) return resolve(null);
      const drives = stdout.split(/\r?\n/).map((s) => s.trim()).filter((s) => /^[A-Za-z]:$/.test(s));
      resolve(drives.length ? drives.map((d) => ({ name: d, path: d + '\\' })) : null);
    });
  });
}

function listDrivesPowerShell() {
  return new Promise((resolve) => {
    execFile('powershell.exe', ['-NoProfile', '-Command', 'Get-PSDrive -PSProvider FileSystem | ForEach-Object { $_.Root }'], { timeout: 10000, windowsHide: true }, (err, stdout) => {
      if (err || !stdout) return resolve([]);
      const roots = stdout.split(/\r?\n/).map((s) => s.trim()).filter((s) => /^[A-Za-z]:\\$/.test(s));
      resolve(roots.map((r) => ({ name: r.slice(0, 2), path: r })));
    });
  });
}

ipcMain.handle('radio:list-drives', async () => {
  const viaWmic = await listDrivesWmic();
  if (viaWmic) return viaWmic;
  return listDrivesPowerShell();
});

ipcMain.handle('radio:select-folder', async () => {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory'] });
  if (result.canceled || !result.filePaths.length) return null;
  return result.filePaths[0];
});

const SPECIAL_FOLDERS = {
  'home': 'home', 'usuário': 'home', 'usuario': 'home',
  desktop: 'desktop', 'área de trabalho': 'desktop', 'area de trabalho': 'desktop',
  documents: 'documents', documentos: 'documents',
  downloads: 'downloads',
  music: 'music', 'músicas': 'music', musicas: 'music',
  pictures: 'pictures', imagens: 'pictures', fotos: 'pictures',
  videos: 'videos', 'vídeos': 'videos'
};

ipcMain.handle('radio:get-special-folder', (_event, key) => {
  const name = SPECIAL_FOLDERS[String(key || '').toLowerCase()];
  if (!name) return null;
  try { return app.getPath(name); } catch (e) { return null; }
});

ipcMain.on('radio:home-path', (event) => {
  try { event.returnValue = app.getPath('home'); } catch (e) { event.returnValue = ''; }
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: '#000000',
    title: 'Rádio Software Automation By Luis Tadeu',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      sandbox: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      autoplayPolicy: 'no-user-gesture-required'
    }
  });

  win.loadFile(path.join(__dirname, 'index.html'));

  // Links externos (YouTube, notícias, listas oficiais) abrem no navegador padrão.
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Downloads (ex.: MP3 128kbps da aba Lançamentos) vão para a pasta Downloads.
  win.webContents.session.on('will-download', (_event, item) => {
    const savePath = path.join(app.getPath('downloads'), item.getFilename());
    item.setSavePath(savePath);
  });

  win.on('closed', () => {
    // Nada a fazer; a janela principal é única.
  });

  return win;
}

app.whenReady().then(() => {
  // Permite microfone/áudio e notificações que o app de rádio pode pedir.
  session.defaultSession.setPermissionRequestHandler(
    (_webContents, permission, callback) => {
      callback(['media', 'audio-capture', 'notifications'].includes(permission));
    }
  );

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
