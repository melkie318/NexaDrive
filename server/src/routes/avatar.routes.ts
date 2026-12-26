import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { promises as fs } from 'fs';
import { randomUUID } from 'crypto';
import { authenticateUser } from '../middlewares/auth.middleware';
import { config } from '../config/env';
import { prisma } from '../lib/prisma';

const router = Router();
const dir = path.resolve(config.storage.uploadDir, 'avatars');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } }).single('avatar');

// Check the real content, not the file name
function extension(b: Buffer) {
  if (b.subarray(0, 4).toString('hex') === '89504e47') return 'png';
  if (b.subarray(0, 3).toString('hex') === 'ffd8ff') return 'jpg';
  if (b.subarray(8, 12).toString() === 'WEBP') return 'webp';
  return null;
}

router.get('/:name', (req, res) => {
  const name = req.params.name as string;
  if (!/^[\w-]+\.(png|jpg|webp)$/.test(name)) {
    res.status(404).end();
    return;
  }
  res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  res.sendFile(path.join(dir, name), (error) => {
    if (error && !res.headersSent) res.status(404).end();
  });
});

router.post('/', authenticateUser, (req, res, next) => {
  upload(req, res, async (error: unknown) => {
    try {
      const ext = req.file && extension(req.file.buffer);
      if (error || !req.file || !ext) {
        res.status(400).json({ success: false, message: 'Choose a PNG, JPG or WEBP picture under 10 MB' });
        return;
      }
      const name = `${randomUUID()}.${ext}`;
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, name), req.file.buffer);
      const old = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { avatar: true } });
      const avatar = `${req.protocol}://${req.get('host')}/api/v1/avatars/${name}`;
      await prisma.user.update({ where: { id: req.user!.id }, data: { avatar } });
      const oldName = old?.avatar?.split('/avatars/')[1];
      if (oldName) await fs.unlink(path.join(dir, path.basename(oldName))).catch(() => undefined);
      res.json({ success: true, data: { avatar } });
    } catch (failure) {
      next(failure);
    }
  });
});

export default router;
