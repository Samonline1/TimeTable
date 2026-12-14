import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import { authService } from './auth.service';

export class AuthController {
  async login(req: Request, res: Response): Promise<void> {
    const result = await authService.login(req.body, req.ip);
    sendSuccess(res, 'Login successful', result);
  }

  async logout(req: Request, res: Response): Promise<void> {
    const admin = req.admin!;
    await authService.logout(admin.id, admin.email, admin.jti, req.ip);
    sendSuccess(res, 'Logout successful', null);
  }

  async me(req: Request, res: Response): Promise<void> {
    const profile = await authService.getMe(req.admin!.id);
    sendSuccess(res, 'Administrator profile retrieved', profile);
  }
}

export const authController = new AuthController();
