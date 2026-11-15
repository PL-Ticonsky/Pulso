import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { listSessions } from '@/database/repositories/sessionRepository';
import { sessionsToCsv } from '@/services/export/csv';

async function shareTextFile(name: string, contents: string, mimeType: string): Promise<string> {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true, intermediates: true });
  file.write(contents);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: 'Compartir desde Pulso' });
  }
  return file.uri;
}

export async function exportHistoryCsv(): Promise<string> {
  const sessions = await listSessions();
  const stamp = new Date().toISOString().slice(0, 10);
  return shareTextFile(`pulso-historial-${stamp}.csv`, sessionsToCsv(sessions), 'text/csv');
}

export async function shareBackupJson(json: string): Promise<string> {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  return shareTextFile(`pulso-respaldo-${stamp}.json`, json, 'application/json');
}
