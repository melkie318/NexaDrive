import { ZipArchive } from 'archiver';
import unzipper from 'unzipper';
import { createWriteStream, promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import { Transform } from 'stream';
import { pipeline } from 'stream/promises';
import { randomUUID } from 'crypto';
import { prisma } from '../lib/prisma';
import { AppError } from '../middlewares/errorHandler';
import { FolderService } from './folder.service';
import { QuotaService } from './storage/quota.service';
import { StorageService } from './storage/storage.service';
import { PermissionService } from './permission.service';

const MAX_ENTRIES = 1000;
const MAX_BYTES = 500 * 1024 * 1024; // total size after extraction

async function createZip(name: string, fill: (archive: ZipArchive) => Promise<void>) {
  const fileName = `${name.replace(/[^\w.-]/g, '_')}.zip`;
  const zipPath = path.join(os.tmpdir(), `${randomUUID()}.zip`);
  const output = createWriteStream(zipPath);
  const archive = new ZipArchive({ zlib: { level: 6 } });
  const done = new Promise<void>((resolve, reject) => {
    output.on('close', () => resolve());
    output.on('error', reject);
    archive.on('error', reject);
  });
  archive.pipe(output);
  await fill(archive);
  await archive.finalize();
  await done;
  return { zipPath, zipSize: (await fs.stat(zipPath)).size, fileName };
}

async function addFile(archive: ZipArchive, file: { storagePath: string }, name: string) {
  if (!(await StorageService.exists(file.storagePath))) {
    throw new AppError(`Missing on disk: ${name}`, 404);
  }
  archive.file(StorageService.resolve(file.storagePath), { name });
}

async function addFolder(archive: ZipArchive, folderId: string, base: string): Promise<void> {
  const files = await prisma.file.findMany({ where: { folderId, isTrashed: false } });
  for (const file of files) await addFile(archive, file, `${base}/${file.name}`);
  const folders = await prisma.folder.findMany({ where: { parentId: folderId, isTrashed: false } });
  for (const folder of folders) await addFolder(archive, folder.id, `${base}/${folder.name}`);
}

// Returns safe path parts, or null for an entry that tries to leave the folder
function safeParts(entryPath: string): string[] | null {
  const parts = entryPath.replace(/\\/g, '/').split('/').filter(Boolean);
  if (parts.some((p) => p === '..' || p === '.' || p.includes(':') || p.length > 200)) return null;
  return parts;
}

export class ZipService {
  static async compressFolder(userId: string, folderId: string) {
    const folder = await prisma.folder.findUnique({ where: { id: folderId } });
    if (!folder || folder.isTrashed) throw new AppError('Folder not found', 404);
    if (!(await PermissionService.canDownload(userId, 'folder', folderId))) {
      throw new AppError('You cannot download this folder', 403);
    }
    return createZip(folder.name, (archive) => addFolder(archive, folderId, folder.name));
  }

  static async compressFiles(userId: string, fileIds: string[]) {
    const files = await prisma.file.findMany({ where: { id: { in: fileIds }, isTrashed: false } });
    if (files.length !== new Set(fileIds).size) throw new AppError('Some files were not found', 404);
    for (const file of files) {
      if (!(await PermissionService.canDownload(userId, 'file', file.id))) {
        throw new AppError(`You cannot download ${file.name}`, 403);
      }
    }
    return createZip('files', async (archive) => {
      for (const file of files) await addFile(archive, file, file.name);
    });
  }

  static async extractZip(userId: string, fileId: string, targetFolderId?: string) {
    const zip = await prisma.file.findUnique({ where: { id: fileId } });
    if (!zip || zip.isTrashed) throw new AppError('File not found', 404);
    if (!zip.name.toLowerCase().endsWith('.zip')) throw new AppError('File is not a ZIP archive', 400);
    if (!(await PermissionService.canDownload(userId, 'file', fileId))) {
      throw new AppError('You cannot open this file', 403);
    }
    const target = targetFolderId ?? zip.folderId;
    const allowed = target
      ? await PermissionService.canUpload(userId, 'folder', target)
      : zip.ownerId === userId;
    if (!allowed) throw new AppError('You cannot extract into this folder', 403);

    const directory = await unzipper.Open.file(StorageService.resolve(zip.storagePath)).catch(() => {
      throw new AppError('This ZIP file is damaged', 400);
    });
    if (directory.files.length > MAX_ENTRIES) throw new AppError('The ZIP has too many items', 413);
    if (directory.files.some((e) => !safeParts(e.path))) {
      throw new AppError('The ZIP contains unsafe file paths', 400);
    }
    const declared = directory.files.reduce((sum, e) => sum + e.uncompressedSize, 0);
    if (declared > MAX_BYTES || !(await QuotaService.check(userId, declared)).allowed) {
      throw new AppError('The extracted files are too large', 413);
    }

    let extractedFiles = 0;
    let extractedFolders = 0;
    let totalSize = 0;
    const folders = new Map<string, string>();

    const makeFolder = async (name: string, parent: string | null) => {
      const folder = await FolderService.createFolder(userId, {
        name,
        ...(parent && { parentId: parent }),
        visibility: 'PRIVATE',
      });
      extractedFolders++;
      return folder.id;
    };

    // Everything goes into one new folder, so nothing gets mixed up
    const rootName = `${zip.name.slice(0, -4)}-${Date.now().toString().slice(-5)}`;
    const root = await makeFolder(rootName, target ?? null);

    const folderFor = async (parts: string[]) => {
      let parent = root;
      let key = '';
      for (const part of parts) {
        key += `/${part}`;
        let id = folders.get(key);
        if (!id) {
          id = await makeFolder(part, parent);
          folders.set(key, id);
        }
        parent = id;
      }
      return parent;
    };

    for (const entry of directory.files) {
      const parts = safeParts(entry.path)!;
      if (entry.type === 'Directory') {
        await folderFor(parts);
        continue;
      }
      const name = parts.pop();
      if (!name) continue;
      const folderId = await folderFor(parts);
      const temp = path.join(os.tmpdir(), randomUUID());
      let size = 0;
      // Count the real bytes, because a ZIP can lie about its sizes
      const counter = new Transform({
        transform(chunk, _encoding, done) {
          size += chunk.length;
          if (totalSize + size > MAX_BYTES) done(new AppError('The extracted files are too large', 413));
          else done(null, chunk);
        },
      });
      try {
        await pipeline(entry.stream(), counter, createWriteStream(temp));
        if (!(await QuotaService.check(userId, size)).allowed) {
          throw new AppError('Not enough storage to finish extracting', 413);
        }
        const storagePath = await StorageService.save(temp, userId, name);
        await prisma.file.create({
          data: {
            name,
            storagePath,
            size,
            mimeType: ZipService.getMimeType(name),
            ownerId: userId,
            folderId,
            versions: { create: { versionNum: 1, storagePath, size } },
          },
        });
        await QuotaService.increment(userId, size);
        totalSize += size;
        extractedFiles++;
      } finally {
        await fs.unlink(temp).catch(() => undefined);
      }
    }
    return { extractedFiles, extractedFolders, totalSize };
  }

  private static getMimeType(fileName: string): string {
    const types: Record<string, string> = {
      '.txt': 'text/plain',
      '.pdf': 'application/pdf',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.zip': 'application/zip',
      '.mp4': 'video/mp4',
      '.mp3': 'audio/mpeg',
    };
    return types[path.extname(fileName).toLowerCase()] ?? 'application/octet-stream';
  }

  static async cleanupTempZip(zipPath: string): Promise<void> {
    await fs.unlink(zipPath).catch(() => undefined);
  }
}
