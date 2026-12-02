const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { initSteam, unlockAchievement, setRichPresence, cloudSave, cloudLoad, getSteamStatus } = require('./steamworksBridge.cjs');

let mainWindow = null;
const isDev = !app.isPackaged;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1520,
    height: 920,
    minWidth: 1180,
    minHeight: 720,
    backgroundColor: '#070b14',
    title: 'STARFORGE: Horizon Protocol',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      // Idle game: keep the simulation timers running while minimized / unfocused.
      backgroundThrottling: false,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  initSteam();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Steamworks & Local File Save IPC
ipcMain.handle('steam:status', () => getSteamStatus());
ipcMain.handle('steam:unlockAchievement', (_e, id) => unlockAchievement(id));
ipcMain.handle('steam:setRichPresence', (_e, key, value) => setRichPresence(key, value));

ipcMain.handle('save:write', (_e, payload) => {
  try {
    const saveDir = path.join(app.getPath('userData'), 'saves');
    fs.mkdirSync(saveDir, { recursive: true });
    const filePath = path.join(saveDir, 'starforge_save_v1.json');
    fs.writeFileSync(filePath, payload, 'utf-8');
    cloudSave('starforge_save_v1.json', payload);
    return { ok: true, path: filePath };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('save:read', () => {
  try {
    const cloud = cloudLoad('starforge_save_v1.json');
    if (cloud) return { ok: true, source: 'steam_cloud', data: cloud };
    const filePath = path.join(app.getPath('userData'), 'saves', 'starforge_save_v1.json');
    if (fs.existsSync(filePath)) {
      return { ok: true, source: 'local_disk', data: fs.readFileSync(filePath, 'utf-8') };
    }
    return { ok: false, source: 'none', data: null };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('app:toggleFullscreen', () => {
  if (!mainWindow) return false;
  const next = !mainWindow.isFullScreen();
  mainWindow.setFullScreen(next);
  return next;
});

ipcMain.handle('app:isFullscreen', () => (mainWindow ? mainWindow.isFullScreen() : false));

ipcMain.handle('app:quit', () => {
  app.quit();
});
