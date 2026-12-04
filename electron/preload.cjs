const { contextBridge, ipcRenderer, webFrame } = require('electron');

const MIN_ZOOM = 0.8;
const MAX_ZOOM = 1.5;

contextBridge.exposeInMainWorld('starforgeDesktop', {
  isDesktop: true,
  getSteamStatus: () => ipcRenderer.invoke('steam:status'),
  unlockAchievement: (id) => ipcRenderer.invoke('steam:unlockAchievement', id),
  setRichPresence: (key, value) => ipcRenderer.invoke('steam:setRichPresence', key, value),
  writeSave: (payload) => ipcRenderer.invoke('save:write', payload),
  readSave: () => ipcRenderer.invoke('save:read'),
  toggleFullscreen: () => ipcRenderer.invoke('app:toggleFullscreen'),
  isFullscreen: () => ipcRenderer.invoke('app:isFullscreen'),
  quitApp: () => ipcRenderer.invoke('app:quit'),
  setZoomFactor: (factor) => {
    if (typeof factor === 'number' && Number.isFinite(factor) && factor >= MIN_ZOOM && factor <= MAX_ZOOM) {
      webFrame.setZoomFactor(factor);
    }
  },
});
