// Version Windows d'ADULTUS (Electron). Charge l'application construite dans dist/.
const { app, BrowserWindow, shell } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 380,
    minHeight: 600,
    backgroundColor: '#101413',
    title: 'Adultus',
    icon: path.join(__dirname, '..', 'resources', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true }
  });
  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  // Liens externes (sources, produits, itinéraires) : navigateur par défaut
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (/^https?:/.test(url)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });
}

// Nécessaire pour que les notifications de rappel s'affichent sous Windows.
if (process.platform === 'win32') app.setAppUserModelId('app.adultus.mobile');
app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
