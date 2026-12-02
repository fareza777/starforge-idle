// Steamworks SDK bridge — automatically connects when steamworks.js + steam_appid.txt are present,
// and gracefully falls back to local desktop mode during development before Steam Partner AppID assignment.

let steamClient = null;
let steamState = {
  connected: false,
  appId: 480, // Spacewar test AppID; replace with your assigned Steamworks AppID in steam_appid.txt
  playerName: 'Commander',
  mode: 'standalone-ready',
};

function initSteam() {
  try {
    const steamworks = require('steamworks.js');
    steamClient = steamworks.init(steamState.appId);
    steamState = {
      connected: true,
      appId: steamState.appId,
      playerName: steamClient.localplayer.getName(),
      mode: 'steamworks-live',
    };
  } catch {
    steamClient = null;
    steamState.connected = false;
    steamState.mode = 'standalone-ready';
  }
}

function getSteamStatus() {
  return steamState;
}

function unlockAchievement(id) {
  if (!steamClient) return false;
  try {
    steamClient.achievement.activate(id);
    return true;
  } catch {
    return false;
  }
}

function setRichPresence(key, value) {
  if (!steamClient) return false;
  try {
    steamClient.localplayer.setRichPresence(key, value);
    return true;
  } catch {
    return false;
  }
}

function cloudSave(filename, content) {
  if (!steamClient) return false;
  try {
    return steamClient.cloud.writeFile(filename, content);
  } catch {
    return false;
  }
}

function cloudLoad(filename) {
  if (!steamClient) return null;
  try {
    if (steamClient.cloud.fileExists(filename)) {
      return steamClient.cloud.readFile(filename);
    }
  } catch {
    return null;
  }
  return null;
}

module.exports = {
  initSteam,
  getSteamStatus,
  unlockAchievement,
  setRichPresence,
  cloudSave,
  cloudLoad,
};
