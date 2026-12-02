const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('starforgeDesktop', {
  isDesktop: true,
  getSteamStatus: () => ipcRenderer.invoke('steam:status'),
  unlockAchievement: (id) => ipcRenderer.invoke('steam:unlockAchievement', id),
  setRichPresence: (key, value) => ipcRenderer.invoke('steam:setRichPresence', key, value),
  writeSave: (payload) => ipcRenderer.invoke('save:write', payload),
  readSave: () => ipcRenderer.invoke('save:read'),
});
