import { Request, Response, NextFunction } from 'express';
import { SocketService } from '../services/socket.service';
import { SocketRoom } from '../types/socket.types';

export function realtime(req: Request, res: Response, next: NextFunction) {
  if (req.method !== 'GET' && /\/(files|folders|trash|zip|shares|invitations|versions)(\/|\?|$)/.test(req.originalUrl)) {
    res.on('finish', () => {
      if (res.statusCode < 400 && req.user) {
        SocketService.emitToRoom(SocketRoom.user(req.user.id), 'data:changed' as any);
      }
    });
  }
  next();
}
