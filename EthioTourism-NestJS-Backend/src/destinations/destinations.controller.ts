import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthGuard } from '../auth/auth.guard';
import {
  hasAdminPermission,
  hasLegacyPermission,
  isOrganizationOwner,
} from '../common/permissions';
import { AuthService, SESSION_COOKIE } from '../auth/auth.service';

@Controller('destinations')
export class DestinationsController {
  constructor(
    private prisma: PrismaService,
    private auth: AuthService,
  ) {}

  private canManage(user: any): boolean {
    if (!user?.role) return false;

    if (
      user.role === 'super_admin' ||
      user.role === 'admin' ||
      user.role === 'organization_admin'
    ) {
      return hasAdminPermission(user, 'destinations:manage');
    }

    return hasLegacyPermission(user, 'destinations:manage');
  }

  private canRead(user: any): boolean {
    if (!user?.role) return false;

    if (
      user.role === 'super_admin' ||
      user.role === 'admin' ||
      user.role === 'organization_admin'
    ) {
      return (
        hasAdminPermission(user, 'destinations:read') ||
        hasAdminPermission(user, 'destinations:manage')
      );
    }

    return (
      hasLegacyPermission(user, 'destinations:read') ||
      hasLegacyPermission(user, 'destinations:manage')
    );
  }

  private getManagedOrganizationIds(user: any): string[] {
    if (user?.role === 'organization_admin') {
      return Array.isArray(user.ownedOrganizationIds)
        ? user.ownedOrganizationIds
        : [];
    }

    if (
      user?.role === 'destination_manager' ||
      user?.role === 'tourism_manager'
    ) {
      return user.organizationId ? [user.organizationId] : [];
    }

    return [];
  }

  private assertDestinationScope(user: any, organizationId: string | null) {
    if (user?.role === 'organization_admin') {
      if (!organizationId || !isOrganizationOwner(user, organizationId)) {
        throw new ForbiddenException(
          'You cannot manage destinations outside your organizations.',
        );
      }
      return;
    }

    if (
      user?.role === 'destination_manager' ||
      user?.role === 'tourism_manager'
    ) {
      if (!user.organizationId || organizationId !== user.organizationId) {
        throw new ForbiddenException(
          'You can manage destinations only for your assigned organization.',
        );
      }
    }
  }

  @Get()
  async list(@Req() req: any, @Query() q: any) {
    const current = await this.auth.getCurrentUser(
      req.cookies?.[SESSION_COOKIE],
    );

    const canReadAll =
      current?.role === 'super_admin' ||
      (current?.role === 'admin' && this.canRead(current));

    const managedOrganizationIds = this.getManagedOrganizationIds(current);
    const canReadScoped =
      this.canRead(current) && managedOrganizationIds.length > 0;

    const where: any = canReadAll
      ? {}
      : {
          publicationStatus: 'published',
          archivedAt: null,
        };

    if (canReadScoped) {
      where.OR = [
        { organizationId: { in: managedOrganizationIds } },
        {
          publicationStatus: 'published',
          archivedAt: null,
        },
      ];
      delete where.publicationStatus;
      delete where.archivedAt;
    }

    if (q.id) where.id = String(q.id);
    if (q.region) where.region = q.region;
    if (q.category) where.category = q.category;

    if (q.search) {
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { name: { contains: q.search, mode: 'insensitive' } },
            { description: { contains: q.search, mode: 'insensitive' } },
          ],
        },
      ];
    }

    const page = Math.max(1, Number(q.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(q.pageSize) || 50));

    const [destinations, total] = await Promise.all([
      this.prisma.destination.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.destination.count({ where }),
    ]);

    return {
      destinations: destinations.map((d) => ({
        ...(d.data as any || {}),
        ...d,
        admissionPriceETB:
          d.admissionPriceETB !== null
            ? Number(d.admissionPriceETB)
            : (d.data as any)?.price ?? null,
      })),
      total,
      page,
      pageSize,
    };
  }

  @Post()
  @UseGuards(AuthGuard)
  async create(@Req() req: any, @Body() body: any) {
    if (!this.canManage(req.user)) {
      throw new ForbiddenException(
        'Destination management permission required.',
      );
    }

    const id = String(body.id || '').trim();

    if (
      !id ||
      !body.name ||
      !body.region ||
      !body.category ||
      !body.description
    ) {
      throw new Error(
        'Destination id, name, region, category and description are required.',
      );
    }

    let organizationId = body.organizationId
      ? String(body.organizationId)
      : null;

    if (
      req.user.role === 'destination_manager' ||
      req.user.role === 'tourism_manager'
    ) {
      if (!req.user.organizationId) {
        throw new ForbiddenException(
          'Your account is not assigned to an organization.',
        );
      }

      if (organizationId && organizationId !== req.user.organizationId) {
        throw new ForbiddenException(
          'You cannot create destinations for another organization.',
        );
      }

      organizationId = req.user.organizationId;
    }

    this.assertDestinationScope(req.user, organizationId);

    const canPublish =
      req.user.role === 'super_admin' ||
      (req.user.role === 'admin' &&
        hasAdminPermission(req.user, 'destinations:manage'));

    return {
      destination: await this.prisma.destination.create({
        data: {
          id,
          name: String(body.name),
          region: String(body.region),
          group: String(body.group || 'Other'),
          category: String(body.category),
          description: String(body.description),
          descriptionAm: body.descriptionAm || null,
          image: body.image || null,
          coordinates: body.coordinates || undefined,
          data: body.data || {},
          isMonastery: Boolean(body.isMonastery),
          organizationId,
          publicationStatus: canPublish
            ? body.publicationStatus || 'draft'
            : 'draft',
          locality: body.locality || null,
          zone: body.zone || null,
          destinationType: body.destinationType || null,
          admissionPriceETB:
            body.admissionPriceETB !== undefined &&
            body.admissionPriceETB !== null &&
            body.admissionPriceETB !== ''
              ? Number(body.admissionPriceETB)
              : null,
          serviceFeeETB:
            body.serviceFeeETB !== undefined &&
            body.serviceFeeETB !== null &&
            body.serviceFeeETB !== ''
              ? Number(body.serviceFeeETB)
              : null,
          createdBy: req.user.id,
        },
      }),
    };
  }

  @Patch()
  @UseGuards(AuthGuard)
  async update(
    @Req() req: any,
    @Body() body: any,
    @Query('id') idQuery?: string,
  ) {
    if (!this.canManage(req.user)) {
      throw new ForbiddenException(
        'Destination management permission required.',
      );
    }

    const id = String(body.id || idQuery || '').trim();

    if (!id) throw new Error('Destination id is required.');

    const existing = await this.prisma.destination.findUnique({
      where: { id },
      select: { id: true, organizationId: true },
    });

    if (!existing) {
      throw new NotFoundException('Destination not found.');
    }

    this.assertDestinationScope(req.user, existing.organizationId);

    const restrictedPublisher =
      req.user.role === 'organization_admin' ||
      req.user.role === 'destination_manager' ||
      req.user.role === 'tourism_manager';

    if (
      restrictedPublisher &&
      (body.publicationStatus !== undefined ||
        body.archivedAt !== undefined)
    ) {
      throw new ForbiddenException(
        'Only platform administrators can change destination publication or archive status.',
      );
    }

    if (body.organizationId !== undefined) {
      const newOrganizationId = body.organizationId
        ? String(body.organizationId)
        : null;

      if (
        (req.user.role === 'destination_manager' ||
          req.user.role === 'tourism_manager') &&
        newOrganizationId !== req.user.organizationId
      ) {
        throw new ForbiddenException(
          'You cannot move a destination to another organization.',
        );
      }

      if (
        req.user.role === 'organization_admin' &&
        (!newOrganizationId ||
          !isOrganizationOwner(req.user, newOrganizationId))
      ) {
        throw new ForbiddenException(
          'You cannot move a destination to an organization you do not own.',
        );
      }
    }

    const allowed = [
      'name',
      'region',
      'group',
      'category',
      'description',
      'descriptionAm',
      'coordinates',
      'image',
      'data',
      'isMonastery',
      'organizationId',
      'publicationStatus',
      'locality',
      'zone',
      'destinationType',
      'admissionPriceETB',
      'serviceFeeETB',
      'archivedAt',
    ];

    const data: any = {};

    for (const key of allowed) {
      if (body[key] !== undefined) data[key] = body[key];
    }

    data.updatedBy = req.user.id;

    return {
      destination: await this.prisma.destination.update({
        where: { id },
        data,
      }),
    };
  }

  @Delete()
  @UseGuards(AuthGuard)
  async remove(@Req() req: any, @Query('id') id: string) {
    if (!this.canManage(req.user)) {
      throw new ForbiddenException(
        'Destination management permission required.',
      );
    }

    if (!id) throw new Error('Destination id is required.');

    const existing = await this.prisma.destination.findUnique({
      where: { id },
      select: { id: true, organizationId: true },
    });

    if (!existing) {
      throw new NotFoundException('Destination not found.');
    }

    this.assertDestinationScope(req.user, existing.organizationId);

    return {
      destination: await this.prisma.destination.update({
        where: { id },
        data: {
          archivedAt: new Date(),
          publicationStatus: 'archived',
          updatedBy: req.user.id,
        },
      }),
    };
  }
}
