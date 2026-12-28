const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("nexoraDesktop", {
  checkForUpdates: () => ipcRenderer.invoke("nexora:check-update"),
  onUpdateStatus: (callback) => {
    ipcRenderer.on("nexora:update-status", (_event, payload) => callback(payload));
  }
});
