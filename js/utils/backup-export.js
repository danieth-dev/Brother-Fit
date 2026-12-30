/* Saca el respaldo del teléfono: en app nativa usa FileProvider (hoja de compartir Android),
 * en navegador usa navigator.share y, si no puede, descarga el archivo. */
import { buildBackupFile, buildWorkoutsCsvFile, markLastBackup } from '../services/backup.js';
import { isNativeApp } from './native.js';

/** @returns {Promise<'share' | 'download' | 'cancelled'>} */
async function shareOrDownload(file, { title, text }) {
  if (isNativeApp()) {
    const fileShare = window.Capacitor?.Plugins?.FileShare;
    if (fileShare?.shareTextFile) {
      await fileShare.shareTextFile({
        filename: file.name,
        mimeType: file.type || 'application/json',
        content: await file.text(),
        title,
        text,
      });
      return 'share';
    }
  }
  if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title, text });
      return 'share';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled';
      /* Otro fallo al compartir: se descarga. */
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'download';
}

/**
 * Comparte o descarga el respaldo. Cancelar la hoja de compartir no cuenta como respaldo.
 * @returns {Promise<{ mode: 'share' | 'download' | 'cancelled' }>}
 */
export async function exportBackup() {
  const file = await buildBackupFile();
  const mode = await shareOrDownload(file, {
    title: 'Bía',
    text: 'Respaldo de Bía — asegura tus PRs',
  });
  if (mode !== 'cancelled') await markLastBackup();
  return { mode };
}

export async function exportWorkoutsCsv() {
  const file = await buildWorkoutsCsvFile();
  const mode = await shareOrDownload(file, {
    title: 'Entrenos de Bía (CSV)',
    text: 'Historial de entrenamientos exportado en CSV desde Bía',
  });
  return { mode };
}
