import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Request, Response } from 'express';
import { AuthService, SESSION_COOKIE, SESSION_SECONDS } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { BadRequestException, UnauthorizedException, HttpException } from '@nestjs/common';
import { AuthGuard } from './auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService, private prisma: PrismaService) {}

  private setCookie(res: Response, token: string) {
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_SECONDS * 1000,
    });
  }

  @Post('register')
  async register(@Body() body: any) {
    return this.auth.register(body);
  }

  @Post('login')
  async login(@Body() body: any, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const ip = req.ip || 'unknown';
    const key = `${ip}:${String(body?.email || '').toLowerCase()}`;
    const now = Date.now();
    const attempts = loginAttempts.get(key) || [];
    const recent = attempts.filter((t) => now - t < 15 * 60_000);

    if (recent.length >= 10) {
      throw new HttpException('Too many login attempts. Try again later.', 429);
    }

    try {
      const result = await this.auth.login(body?.email, body?.password);
      loginAttempts.delete(key);
      this.setCookie(res, result.token);
      return { message: 'Signed in successfully.', user: result.user };
    } catch (e) {
      loginAttempts.set(key, [...recent, now]);
      throw e;
    }
  }

  @Post('resend-verification')
  async resendVerification(@Body() body: any, @Req() req: Request) {
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const ip = req.ip || 'unknown';
    const key = `${ip}:${email}`;
    const now = Date.now();
    const attempts = resendAttempts.get(key) || [];
    const recent = attempts.filter((t) => now - t < 15 * 60_000);

    if (recent.length >= 3) {
      throw new HttpException('Too many requests. Please try again later.', 429);
    }

    resendAttempts.set(key, [...recent, now]);
    return this.auth.resendVerification(email);
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(SESSION_COOKIE, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    });
    return { message: 'Signed out successfully.' };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@Req() req: any) {
    return {
      user: {
        ...this.auth.publicUser(req.user),
        organizationId: req.user.organizationId,
        organizationUnitId: req.user.organizationUnitId,
        ownedOrganizations: req.user.ownedOrganizations || [],
        ownedOrganizationIds: req.user.ownedOrganizationIds || [],
        permissionGrants: req.user.permissionGrants || [],
        adminPermissionGrants: req.user.adminPermissionGrants || [],
        staffProfile: req.user.staffProfile || null,
      },
    };
  }

  @Get('staff-status')
  async staffStatus(@Req() req: any) {
    const user = await this.auth.getPasswordChangeUser(req.cookies?.[SESSION_COOKIE]);
    if (!user) throw new UnauthorizedException('A valid staff session is required.');
    return {
      mustChangePassword: user.mustChangePassword,
      employmentVerificationStatus: user.employmentVerificationStatus,
      employmentReviewReason: user.employmentReviewReason,
    };
  }

  @Post('change-password')
  async changePassword(
    @Body() body: any,
    @Req() req: any,
    @Res({ passthrough: true }) res: Response,
  ) {
    const sessionUser = await this.auth.getPasswordChangeUser(
      req.cookies?.[SESSION_COOKIE],
    );

    if (!sessionUser) {
      throw new UnauthorizedException('A valid staff session is required.');
    }

    if (
      typeof body?.newPassword !== 'string' ||
      body.newPassword.length < 12 ||
      body.newPassword.length > 1024
    ) {
      throw new BadRequestException(
        'New password must contain at least 12 characters.',
      );
    }

    if (typeof body?.currentPassword !== 'string') {
      throw new BadRequestException('Current password is required.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: sessionUser.id },
    });

    if (
      !user ||
      !(await this.auth.verifyPassword(body.currentPassword, user.passwordHash))
    ) {
      throw new UnauthorizedException('Current password is incorrect.');
    }

    if (await this.auth.verifyPassword(body.newPassword, user.passwordHash)) {
      throw new BadRequestException(
        'Choose a password different from your current password.',
      );
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await this.auth.hashPassword(body.newPassword),
        mustChangePassword: false,
        sessionVersion: { increment: 1 },
      },
    });

    this.setCookie(res, this.auth.createToken(updatedUser));

    return {
      message: 'Password changed successfully.',
      employmentVerificationStatus: sessionUser.employmentVerificationStatus,
    };
  }
  @Post('verify-email')
  async verifyEmail(@Body() body: any) {
    const token = typeof body?.token === 'string' ? body.token : '';
    if (!token) throw new BadRequestException('Verification token is required.');
    return this.auth.verifyEmail(token);
  }
}

const loginAttempts = new Map<string, number[]>();
const resendAttempts = new Map<string, number[]>();
