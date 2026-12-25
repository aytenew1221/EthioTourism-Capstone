import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Patch,
  Req,
  UseGuards,
} from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import {
  hasAdminPermission,
  hasLegacyPermission,
  isAdministrator,
} from "../common/permissions";
import { PrismaService } from "../prisma/prisma.service";

@Controller("notifications")
@UseGuards(AuthGuard)
export class NotificationsController {
  constructor(private prisma: PrismaService) {}

  /**
   * Return the shared notification audience only when the user
   * is authorized to read role-targeted notifications.
   *
   * Administrator notifications use the existing staff_admin audience.
   * Specialist notifications retain their existing role audience.
   */
  private roleAudience(user: any): string | null {
    if (!user?.role) return null;

    if (isAdministrator(user)) {
      return hasAdminPermission(user, "notifications:read")
        ? "staff_admin"
        : null;
    }

    return hasLegacyPermission(user, "notifications:read")
      ? user.role
      : null;
  }

  private notificationWhere(user: any) {
    const audience = this.roleAudience(user);

    return {
      OR: [
        { userId: user.id },
        ...(audience ? [{ role: audience }] : []),
      ],
    };
  }

  @Get()
  async list(@Req() req: any) {
    const notifications = await this.prisma.notification.findMany({
      where: this.notificationWhere(req.user),
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return { notifications };
  }

  @Patch()
  async mark(@Req() req: any, @Body() body: any) {
    const id = String(body.id || body.notificationId || "");

    if (id) {
      const row = await this.prisma.notification.findFirst({
        where: {
          id,
          ...this.notificationWhere(req.user),
        },
      });

      if (!row) throw new NotFoundException();

      return {
        notification: await this.prisma.notification.update({
          where: { id },
          data: { readAt: new Date() },
        }),
      };
    }

    const result = await this.prisma.notification.updateMany({
      where: {
        userId: req.user.id,
        readAt: null,
      },
      data: { readAt: new Date() },
    });

    return { updated: result.count };
  }
}