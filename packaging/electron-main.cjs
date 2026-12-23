// Processo principal do Electron (Windows/PC).
// Carrega o mesmo jogo web de www/ via file:// — 100% offline.
// O save (localStorage) persiste na pasta de dados do usuário do app.
const { app, BrowserWindow, Menu, shell } = require("electron");
const path = require("node:path");

app.setName("O Sussurro");

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 854,
    minHeight: 480,
    backgroundColor: "#111a1b",
    autoHideMenuBar: true,
    title: "O Sussurro",
    icon: path.join(__dirname, "resources", "icon.png"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  Menu.setApplicationMenu(null);
  // Links externos (se algum dia existirem) abrem no navegador, nunca no app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  win.loadFile(path.join(__dirname, "..", "www", "index.html"));
  // F11 alterna tela cheia; Esc sai dela (comportamento esperado em PC).
  win.webContents.on("before-input-event", (event, input) => {
    if (input.type === "keyDown" && input.key === "F11") {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    }
  });
}

app.whenReady().then(createWindow);
app.on("window-all-closed", () => app.quit());
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
