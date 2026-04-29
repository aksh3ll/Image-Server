import { access, readFile, writeFile, mkdir } from 'fs/promises';
import { constants } from 'fs';
import { dirname } from 'path';
import { getOriginalPath, getResizedPath } from '../utils/idPath';
import { config } from '../config';

async function fileExists(path: string): Promise<boolean> {
  try {
    await access(path, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function ensureDir(filePath: string): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true });
}

export function originalExists(id: string): Promise<boolean> {
  return fileExists(getOriginalPath(id, config.dataDir));
}

export function readOriginal(id: string): Promise<Buffer> {
  return readFile(getOriginalPath(id, config.dataDir));
}

export async function writeOriginal(id: string, data: Buffer): Promise<void> {
  const path = getOriginalPath(id, config.dataDir);
  await ensureDir(path);
  await writeFile(path, data);
}

export function resizedExists(
  id: string,
  dimensions: string,
  format: string,
): Promise<boolean> {
  return fileExists(getResizedPath(id, dimensions, format, config.dataDir));
}

export function readResized(
  id: string,
  dimensions: string,
  format: string,
): Promise<Buffer> {
  return readFile(getResizedPath(id, dimensions, format, config.dataDir));
}

export async function writeResized(
  id: string,
  dimensions: string,
  format: string,
  data: Buffer,
): Promise<void> {
  const path = getResizedPath(id, dimensions, format, config.dataDir);
  await ensureDir(path);
  await writeFile(path, data);
}
