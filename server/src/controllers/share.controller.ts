import { notify } from '../utils/notify';
import { AppError } from '../middlewares/errorHandler';
import prisma from '../lib/prisma';
import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { sendResponse } from '../utils/response';
import { ShareService } from '../services/share.service';
import {
  createDirectShareSchema,
  createGroupShareSchema,
} from '../validations/share.validation';

/**
 * @swagger
 * tags:
 *   name: Sharing
 *   description: Direct file and folder sharing with users and groups
 */

export class ShareController {
  /**
   * @swagger
   * /api/v1/shares/direct:
   *   post:
   *     summary: Share a resource (file or folder) with a specific user
   *     tags: [Sharing]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [targetUserId, role]
   *             properties:
   *               fileId:
   *                 type: string
   *               folderId:
   *                 type: string
   *               targetUserId:
   *                 type: string
   *               role:
   *                 type: string
   *                 enum: [VIEWER, EDITOR, OWNER, MANAGER, CONTRIBUTOR]
   *     responses:
   *       201:
   *         description: Resource shared successfully
   */
  static createDirectShare = asyncHandler(async (req: Request, res: Response) => {
    if (req.body.targetEmail) {
      const target = await prisma.user.findFirst({
        where: { email: { equals: String(req.body.targetEmail).trim(), mode: 'insensitive' } },
      });
      if (!target) throw new AppError('No account with that email', 404);
      req.body.targetUserId = target.id;
    }
    const data = createDirectShareSchema.parse(req.body);
    const share = await ShareService.createDirectShare(req.user!.id, data);
    await notify({ id: data.targetUserId }, req.user, 'SHARE', 'shared an item with you', data);
    return sendResponse(res, {
      statusCode: 201,
      message: 'Resource shared successfully',
      data: share,
    });
  });

  /**
   * @swagger
   * /api/v1/shares/group:
   *   post:
   *     summary: Share a resource (file or folder) with a group
   *     tags: [Sharing]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [targetGroupId, role]
   *             properties:
   *               fileId:
   *                 type: string
   *               folderId:
   *                 type: string
   *               targetGroupId:
   *                 type: string
   *               role:
   *                 type: string
   *                 enum: [VIEWER, EDITOR, OWNER, MANAGER, CONTRIBUTOR]
   *     responses:
   *       201:
   *         description: Resource shared with group successfully
   */
  static createGroupShare = asyncHandler(async (req: Request, res: Response) => {
    const data = createGroupShareSchema.parse(req.body);
    const share = await ShareService.createGroupShare(req.user!.id, data);
    await notify({ groupId: data.targetGroupId }, req.user, 'SHARE', 'shared an item with your group', data);
    return sendResponse(res, {
      statusCode: 201,
      message: 'Resource shared with group successfully',
      data: share,
    });
  });

  /**
   * @swagger
   * /api/v1/shares/my:
   *   get:
   *     summary: List resources I have shared with others
   *     tags: [Sharing]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Shares retrieved successfully
   */
  static listMyShares = asyncHandler(async (req: Request, res: Response) => {
    const shares = await ShareService.listMyShares(req.user!.id);
    return sendResponse(res, {
      statusCode: 200,
      message: 'Shares retrieved successfully',
      data: shares,
    });
  });

  /**
   * @swagger
   * /api/v1/shares/with-me:
   *   get:
   *     summary: List resources shared with me by others
   *     tags: [Sharing]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Shares retrieved successfully
   */
  static listSharedWithMe = asyncHandler(async (req: Request, res: Response) => {
    const shares = await ShareService.listSharedWithMe(req.user!.id);
    return sendResponse(res, {
      statusCode: 200,
      message: 'Shares retrieved successfully',
      data: shares,
    });
  });

  /**
   * @swagger
   * /api/v1/shares/{shareId}:
   *   delete:
   *     summary: Revoke a share (remove permission)
   *     tags: [Sharing]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: shareId
   *         required: true
   *         schema:
   *           type: string
   *     responses:
   *       200:
   *         description: Share revoked successfully
   */
  static revokeShare = asyncHandler(async (req: Request, res: Response) => {
    const result = await ShareService.revoke(req.user!.id, req.params.shareId as string);
    return sendResponse(res, {
      statusCode: 200,
      message: 'Share revoked successfully',
      data: result,
    });
  });
}
