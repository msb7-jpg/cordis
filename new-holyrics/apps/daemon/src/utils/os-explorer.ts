/**
 * @module @lumen/daemon/utils/os-explorer
 * @description Utilitários multiplataforma para abrir diretórios e revelar arquivos no explorador nativo do sistema operacional.
 */

import { existsSync } from 'node:fs'
import { dirname } from 'node:path'
import { spawn } from 'node:child_process'
import { pathToFileURL } from 'node:url'

/**
 * Abre uma pasta local no explorador de arquivos padrão do sistema operacional.
 *
 * @param dirPath - Caminho absoluto da pasta a ser aberta.
 */
export function openFolderInOs(dirPath: string): void {
  const command =
    process.platform === 'darwin'
      ? 'open'
      : process.platform === 'win32'
        ? 'explorer'
        : 'xdg-open'
  const child = spawn(command, [dirPath], { detached: true, stdio: 'ignore' })
  child.unref()
}

/**
 * Abre o explorador de arquivos do sistema operacional selecionando um arquivo específico.
 *
 * @param filePath - Caminho absoluto do arquivo a revelar.
 */
export function revealFileInOs(filePath: string): void {
  if (!existsSync(filePath)) {
    openFolderInOs(dirname(filePath))
    return
  }

  if (process.platform === 'darwin') {
    const child = spawn('open', ['-R', filePath], { detached: true, stdio: 'ignore' })
    child.unref()
    return
  }

  if (process.platform === 'win32') {
    const child = spawn('explorer', [`/select,${filePath}`], {
      detached: true,
      stdio: 'ignore',
    })
    child.unref()
    return
  }

  // Linux: tenta D-Bus org.freedesktop.FileManager1 para selecionar o arquivo; cai para xdg-open no diretório pai
  const fileUri = pathToFileURL(filePath).href
  const dbusChild = spawn(
    'dbus-send',
    [
      '--session',
      '--dest=org.freedesktop.FileManager1',
      '--type=method_call',
      '/org/freedesktop/FileManager1',
      'org.freedesktop.FileManager1.ShowItems',
      `array:string:${fileUri}`,
      'string:',
    ],
    { detached: true, stdio: 'ignore' },
  )

  dbusChild.on('error', () => {
    openFolderInOs(dirname(filePath))
  })
  dbusChild.on('exit', (code) => {
    if (code !== 0) {
      openFolderInOs(dirname(filePath))
    }
  })
  dbusChild.unref()
}
