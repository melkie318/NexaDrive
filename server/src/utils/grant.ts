import { prisma } from '../lib/prisma';

// Make sure an accepted invitation has both a share record and a permission
export async function grantAccepted(invitationId: string, userId: string) {
  const inv = await prisma.invitation.findUnique({ where: { id: invitationId } });
  if (!inv || inv.status !== 'ACCEPTED') return;
  const item = { fileId: inv.fileId, folderId: inv.folderId };

  if (!(await prisma.share.findFirst({ where: { ...item, sharedWithId: userId } }))) {
    await prisma.share.create({
      data: { ...item, sharedWithId: userId, createdById: inv.invitedById, role: inv.role },
    });
  }
  if (!(await prisma.resourcePermission.findFirst({ where: { ...item, userId } }))) {
    await prisma.resourcePermission.create({ data: { ...item, userId, role: inv.role, customOps: [] } });
  }
}
