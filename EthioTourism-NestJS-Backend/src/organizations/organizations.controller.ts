import { Body, Controller, Get, Patch, Post, Query, Req, UseGuards, ForbiddenException, BadRequestException, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuthGuard } from '../auth/auth.guard';
import { hasAdminPermission, isAdministrator, isOrganizationOwner } from '../common/permissions';
@Controller('organizations')
@UseGuards(AuthGuard)
export class OrganizationsController {
  constructor(private prisma: PrismaService) {}
  @Post() async create(@Req() req: any, @Body() b: any) {
    const type = String(b.type || ''), name = String(b.name || '').trim(), region = String(b.region || '').trim();
    if (!['registered_tourism','monastery'].includes(type) || name.length < 2 || region.length < 2) throw new BadRequestException('Provide a valid organization type, name, and region.');
    const organization = await this.prisma.organization.create({ data: { id: randomUUID(), type, organizationUnitId: type === 'monastery' ? 'orthodox-tewahedo' : 'government-tourism', name: name.slice(0,160), registrationNo: b.registrationNo || null, region, contactEmail: b.contactEmail || null, contactPhone: b.contactPhone || null, description: typeof b.description === 'string' ? b.description.slice(0,2000) : null, ownerUserId: req.user.id, status: 'pending' } });
    await this.prisma.auditLog.create({ data: { actorUserId: req.user.id, action: 'organization.application_submitted', entityType: 'Organization', entityId: organization.id, details: { type, name, region } } });
    return { message: 'Organization application submitted for review.', organization };
  }
  @Get()
  async list(@Req() req: any) {
    const user = req.user;
    const isSuperAdmin = user.role === 'super_admin';
    const canReadAll = isSuperAdmin ||
      (user.role === 'admin' && hasAdminPermission(user, 'organizations:read'));

    if (isAdministrator(user) && !canReadAll &&
        user.role !== 'organization_admin') {
      throw new ForbiddenException('Organization read permission required.');
    }

    const where = canReadAll
      ? {}
      : { ownerUserId: user.id };

    const canReadAuditLogs = isSuperAdmin ||
      (user.role === 'admin' && hasAdminPermission(user, 'audit_logs:read'));

    const [organizations, auditLogs] = await Promise.all([
      this.prisma.organization.findMany({
        where,
        include: {
          owner: { select: { id: true, name: true, email: true } },
          paymentRecipients: {
            select: {
              id: true, type: true, name: true, bankName: true,
              accountName: true, accountNumber: true, telebirrNumber: true,
              isVerified: true, isActive: true, verificationStatus: true,
              accountOwnershipEvidenceRef: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      canReadAuditLogs
        ? this.prisma.auditLog.findMany({
            orderBy: { createdAt: 'desc' },
            take: 100,
          })
        : Promise.resolve([]),
    ]);

    return { organizations, auditLogs };
  }
  @Patch() async update(@Req() req: any, @Body() b: any) {
    const id = String(b.id || b.organizationId || ''); if (!id) throw new BadRequestException('Organization id is required.');
    const org = await this.prisma.organization.findUnique({ where: { id } }); if (!org) throw new NotFoundException();
    const action = String(b.action || '');
    if(action==='add_recipient'){
      const isOwner = isOrganizationOwner(req.user, id) ||
        org.ownerUserId === req.user.id;
      const canManageOrganizations =
        req.user.role === 'super_admin' ||
        (req.user.role === 'admin' &&
          hasAdminPermission(req.user, 'organizations:manage'));

      if (!isOwner && !canManageOrganizations) {
        throw new ForbiddenException('You cannot add recipients to this organization.');
      }
      const accountName=String(b.accountName||'').trim(),accountNumber=String(b.accountNumber||'').replace(/\s/g,'');if(accountName.length<2||accountNumber.length<4)throw new BadRequestException('Valid account name and account number are required.');
      const recipient=await this.prisma.paymentRecipient.create({data:{type:org.type,name:org.name,organizationId:id,bankName:String(b.bankName||'').slice(0,120)||null,accountName:accountName.slice(0,160),accountNumber,telebirrNumber:String(b.telebirrNumber||'').trim()||null,isVerified:false,isActive:false,verificationStatus:'pending'}});return {recipient};
    }
    if(action==='verify_recipient'||action==='disable_recipient'){
      const recipientId = String(b.recipientId || '');
      const recipient = await this.prisma.paymentRecipient.findFirst({
        where: { id: recipientId, organizationId: id },
      });
      if (!recipient) throw new NotFoundException('Payment recipient not found.');

      if (action === 'verify_recipient') {
        if (!hasAdminPermission(req.user, 'payments:verify')) {
          throw new ForbiddenException('Payment verification permission required.');
        }
        if (org.ownerUserId === req.user.id ||
            isOrganizationOwner(req.user, id)) {
          throw new ForbiddenException('Self-approval is prohibited.');
        }
      }

      if (action === 'disable_recipient' &&
          !hasAdminPermission(req.user, 'payments:manage') &&
          !hasAdminPermission(req.user, 'organizations:manage') &&
          !isOrganizationOwner(req.user, id)) {
        throw new ForbiddenException('You cannot disable this recipient.');
      }
      if(action==='disable_recipient'){const updated=await this.prisma.paymentRecipient.update({where:{id:recipient.id},data:{isActive:false}});return {recipient:updated};}
      if(org.status!=='approved')throw new BadRequestException('Approve the organization before verifying its receiving account.');if(org.ownerUserId===req.user.id)throw new ForbiddenException('Self-approval is prohibited.');const evidence=String(b.accountOwnershipEvidenceRef||'').trim(),reason=String(b.reason||'').trim();if(!evidence||!reason)throw new BadRequestException('Account ownership evidence and review reason are required.');const updated=await this.prisma.$transaction(async tx=>{const result=await tx.paymentRecipient.update({where:{id:recipient.id},data:{isVerified:true,isActive:true,verificationStatus:'verified',accountOwnershipEvidenceRef:evidence,verificationSubmittedAt:recipient.verificationSubmittedAt||new Date(),verificationReviewedBy:req.user.id,verificationReviewedAt:new Date(),verificationDecisionReason:reason}});await tx.recipientReview.create({data:{recipientId:recipient.id,reviewerId:req.user.id,decision:'verified',reason,evidenceChecked:[evidence]}});await tx.auditLog.create({data:{actorUserId:req.user.id,action:'organization.verify_recipient',entityType:'PaymentRecipient',entityId:recipient.id}});return result;});return {recipient:updated};
    }
    if (action === 'approve' || action === 'reject' || action === 'suspend') {
      if (!hasAdminPermission(req.user, 'organizations:manage')) {
        throw new ForbiddenException('Organization management permission required.');
      }

      if (org.ownerUserId === req.user.id ||
          isOrganizationOwner(req.user, id)) {
        throw new ForbiddenException('Self-review of an owned organization is prohibited.');
      }

      if (action === 'approve' && !String(b.evidenceReference || '').trim()) throw new BadRequestException('Organization evidence is required before approval.');
      const status = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'suspended';
      const result = await this.prisma.$transaction(async tx => {
        const updated = await tx.organization.update({ where: { id }, data: { status, verificationReviewedBy: req.user.id, verificationReviewedAt: new Date(), verificationDecisionReason: String(b.reason || '').slice(0,1500) || null, evidenceReference: b.evidenceReference || org.evidenceReference } });
        await tx.organizationReview.create({ data: { organizationId: id, reviewerId: req.user.id, decision: status, reason: String(b.reason || status), evidenceChecked: b.evidenceReference ? [String(b.evidenceReference)] : [] } });
        await tx.auditLog.create({ data: { actorUserId: req.user.id, action: `organization.${action}`, entityType: 'Organization', entityId: id } });
        return updated;
      });
      return { organization: result };
    }
    throw new BadRequestException('Unsupported organization action.');
  }
}

const ORGANIZATION_RELATIONSHIP_SCOPES = new Set([
  "destination_services",
  "transport",
  "accommodation",
  "guiding",
  "booking_referrals",
  "payment_coordination",
  "bookings:read",
  "bookings:update",
  "bookings:approve",
  "bookings:cancel",
  "payments:read",
  "payments:verify",
  "payments:reject",
]);

@Controller('organizations/relationships')
@UseGuards(AuthGuard)
export class OrganizationRelationshipsController {
  constructor(private prisma: PrismaService) {}
  @Get()
  async list(@Req() req: any) {
    const user = req.user;
    const canReadAll = user.role === 'super_admin' ||
      (user.role === 'admin' &&
        hasAdminPermission(user, 'organizations:read'));

    if (isAdministrator(user) &&
        user.role !== 'organization_admin' && !canReadAll) {
      throw new ForbiddenException('Organization read permission required.');
    }

    const where = canReadAll
      ? {}
      : {
          OR: [
            { initiator: { ownerUserId: user.id } },
            { receiver: { ownerUserId: user.id } },
          ],
        };

    const relationships = await this.prisma.organizationRelationship.findMany({
      where,
      include: {
        initiator: { select: { id: true, name: true, type: true } },
        receiver: { select: { id: true, name: true, type: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Organization Admins receive only the public identifiers of approved partner organizations.
    const availableOrganizations = user.role === 'organization_admin'
      ? await this.prisma.organization.findMany({
          where: { status: 'approved' },
          select: { id: true, name: true, type: true },
          orderBy: { name: 'asc' },
        })
      : [];

    return { relationships, availableOrganizations };
  }
  @Post() async create(@Req() req:any,@Body() b:any) { const initiatorId=String(b.initiatorId||req.user.organizationId||''),receiverId=String(b.receiverId||'');if(!initiatorId||!receiverId||initiatorId===receiverId)throw new BadRequestException('Select two different organizations.');const [a,r]=await Promise.all([this.prisma.organization.findUnique({where:{id:initiatorId}}),this.prisma.organization.findUnique({where:{id:receiverId}})]);if(!a||!r||a.status!=='approved'||r.status!=='approved')throw new NotFoundException('Both organizations must be approved.');const ownsInitiator = isOrganizationOwner(req.user, initiatorId) ||
      a.ownerUserId === req.user.id;
    const canManageOrganizations = hasAdminPermission(
      req.user,
      'organizations:manage',
    );

    if (!ownsInitiator && !canManageOrganizations) {
      throw new ForbiddenException('You cannot create a relationship for this organization.');
    }

    const requestedScopes = Array.isArray(b.scope) ? b.scope : [];
    if (
      requestedScopes.some(
        (scope: any) =>
          typeof scope !== "string" ||
          !ORGANIZATION_RELATIONSHIP_SCOPES.has(scope),
      )
    ) {
      throw new BadRequestException(
        "The relationship contains an unsupported permission scope.",
      );
    }

    const relationship = await this.prisma.organizationRelationship.create({
      data: {
        initiatorId,
        receiverId,
        relationshipType: String(b.relationshipType || "service_partnership"),
        scope: Array.from(new Set(requestedScopes)),
        notes: String(b.notes || "").slice(0, 1500) || null,
        requestedBy: req.user.id,
        status: "pending",
      },
    });

    return { relationship };
  }
  @Patch()
  async update(@Req() req: any, @Body() b: any) {
    if (!hasAdminPermission(req.user, 'organizations:manage')) {
      throw new ForbiddenException('Organization management permission required.');
    }

    const id = String(b.id || b.relationshipId || '');
    const status = String(b.status || b.decision || '');

    if (!id || !['approved', 'rejected', 'suspended'].includes(status)) {
      throw new BadRequestException('A valid relationship and decision are required.');
    }

    const existing = await this.prisma.organizationRelationship.findUnique({
      where: { id },
      include: {
        initiator: { select: { id: true, ownerUserId: true } },
        receiver: { select: { id: true, ownerUserId: true } },
      },
    });

    if (!existing) throw new NotFoundException('Relationship not found.');

    if (
      isOrganizationOwner(req.user, existing.initiator.id) ||
      isOrganizationOwner(req.user, existing.receiver.id) ||
      existing.initiator.ownerUserId === req.user.id ||
      existing.receiver.ownerUserId === req.user.id
    ) {
      throw new ForbiddenException('Self-review of an owned organization relationship is prohibited.');
    }

    const relationship = await this.prisma.organizationRelationship.update({
      where: { id },
      data: {
        status,
        reviewedBy: req.user.id,
        reviewedAt: new Date(),
        decisionReason: String(b.reason || '').slice(0, 1500) || null,
      },
    });

    return { relationship };
  }
}
