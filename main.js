const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("path");
const { autoUpdater } = require("electron-updater");

let mainWindow;
let checkingForUpdate = false;

function sendUpdateStatus(status, detail = "") {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("nexora:update-status", { status, detail });
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 980,
    minHeight: 650,
    title: "Nexora OS",
    backgroundColor: "#0b0d12",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, "index.html"));
}

app.whenReady().then(() => {
  app.setAppUserModelId("br.com.nexora.os");
  createWindow();

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on("checking-for-update", () => sendUpdateStatus("checking", "Procurando atualizações..."));
  autoUpdater.on("update-available", info => sendUpdateStatus("available", `Versão ${info.version} encontrada. Baixando...`));
  autoUpdater.on("update-not-available", () => {
    checkingForUpdate = false;
    sendUpdateStatus("current", "Seu Nexora já está atualizado.");
  });
  autoUpdater.on("download-progress", progress => {
    sendUpdateStatus("downloading", `Baixando atualização: ${Math.round(progress.percent)}%`);
  });
  autoUpdater.on("update-downloaded", async info => {
    checkingForUpdate = false;
    sendUpdateStatus("downloaded", `Versão ${info.version} pronta para instalar.`);
    const result = await dialog.showMessageBox(mainWindow, {
      type: "info",
      buttons: ["Atualizar e reiniciar", "Depois"],
      defaultId: 0,
      cancelId: 1,
      title: "Atualização do Nexora OS",
      message: `A versão ${info.version} foi baixada.`,
      detail: "Seus dados locais serão mantidos."
    });
    if (result.response === 0) autoUpdater.quitAndInstall();
  });
  autoUpdater.on("error", error => {
    checkingForUpdate = false;
    sendUpdateStatus("error", error.message || "Não foi possível verificar atualizações.");
  });

  ipcMain.handle("nexora:check-update", async () => {
    if (!app.isPackaged) {
      return { status: "dev", message: "A verificação de atualizações funciona na versão instalada." };
    }
    if (checkingForUpdate) return { status: "checking", message: "A verificação já está em andamento." };
    checkingForUpdate = true;
    try {
      await autoUpdater.checkForUpdates();
      return { status: "started", message: "Verificação iniciada." };
    } catch (error) {
      checkingForUpdate = false;
      return { status: "error", message: error.message };
    }
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
