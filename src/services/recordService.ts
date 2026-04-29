import { readFile, writeFile, mkdir } from 'fs/promises';
import { dirname } from 'path';
import { getRecordPath } from '../utils/idPath';
import { config } from '../config';

export interface ImageRecord {
  id: string;
  url: string;
  format: string;
  width: number;
  height: number;
  createdAt: string;
}

export async function readRecord(id: string): Promise<ImageRecord | null> {
  try {
    const content = await readFile(getRecordPath(id, config.dataDir), 'utf-8');
    return JSON.parse(content) as ImageRecord;
  } catch {
    return null;
  }
}

export async function writeRecord(record: ImageRecord): Promise<void> {
  const path = getRecordPath(record.id, config.dataDir);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(record, null, 2), 'utf-8');
}
