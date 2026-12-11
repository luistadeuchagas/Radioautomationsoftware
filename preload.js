/* Ponte nativa do Rádio Software Automation By Luis Tadeu.
   Exposta ao index.html como window.radioAPI, exatamente no contrato
   que a interface espera:
     listDir(path)        -> [{name, path, isDirectory, kind}] (kind 'dir'|'file')
     listDrives()         -> [{name, path}] ex.: {name:'C:', path:'C:\\'}
     getDrives()          -> idem (a interface tenta listDrives e depois getDrives)
     selectFolder()       -> caminho escolhido (string) ou null se cancelado
     openSpecialFolder(k) -> caminho da pasta especial (string) ou null
     getSpecialFolder(k)  -> idem
     homePath             -> pasta do usuário (string)
     fileUrl(path)        -> URL file:// do caminho (para o deck de áudio
                             tocar MP3s do disco; a interface usa esta
                             função quando existe, senão monta file://)
   Sem esta ponte a interface usa os seletores do Chromium; com ela, o
   Explorador "Este Computador" lê as unidades e pastas reais do PC
   direto, sem seletor. */
const { contextBridge, ipcRenderer } = require('electron');
const { pathToFileURL } = require('url');

contextBridge.exposeInMainWorld('radioAPI', {
  fileUrl: (filePath) => { try { return pathToFileURL(String(filePath)).href; } catch (e) { return ''; } },
  listDir: (dirPath) => ipcRenderer.invoke('radio:list-dir', dirPath),
  listDrives: () => ipcRenderer.invoke('radio:list-drives'),
  getDrives: () => ipcRenderer.invoke('radio:list-drives'),
  selectFolder: () => ipcRenderer.invoke('radio:select-folder'),
  openSpecialFolder: (key) => ipcRenderer.invoke('radio:get-special-folder', key),
  getSpecialFolder: (key) => ipcRenderer.invoke('radio:get-special-folder', key),
  // homePath precisa existir já na abertura (a interface lê de forma
  // síncrona como fallback das pastas especiais); lido via IPC síncrono.
  homePath: (() => {
    try { return ipcRenderer.sendSync('radio:home-path') || ''; } catch (e) { return ''; }
  })()
});
