import { SocketService } from '../services/socket.service';
import { prisma } from '../lib/prisma';

// A failed notification must never break the sharing itself
export async function notify(where: { id?: string; email?: string; groupId?: string }, actor: unknown, type: string, text: string, item?: { fileId?: string; folderId?: string }) {
  try {
    const found = item?.fileId
      ? await prisma.file.findUnique({ where: { id: item.fileId }, select: { name: true } })
      : item?.folderId
        ? await prisma.folder.findUnique({ where: { id: item.folderId }, select: { name: true } })
        : null;
    if (found) text = text.replace('an item', () => '"' + found.name + '"');
    const me = actor as { id: string; email?: string };
    const users = await prisma.user.findMany({
      where: {
        NOT: { id: me.id },
        ...(where.id && { id: where.id }),
        ...(where.email && { email: { equals: where.email, mode: 'insensitive' as const } }),
        ...(where.groupId && { groupMemberships: { some: { groupId: where.groupId } } }),
      },
      select: { id: true },
    });
    for (const u of users) {
      const notification = await prisma.notification.create({
        data: { userId: u.id, type, title: type === 'INVITATION' ? 'New invitation' : 'Shared with you', message: (me.email ?? 'Someone') + ' ' + text },
      });
      SocketService.emitNewNotification(u.id, notification as any);
    }
  } catch (error) {
    console.error('Notification failed:', error);
  }
}
