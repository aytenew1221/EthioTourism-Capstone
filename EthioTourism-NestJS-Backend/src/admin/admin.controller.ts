import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuthService } from "../auth/auth.service";
import { BackupService } from "./backup.service";
import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { AuthGuard } from "../auth/auth.guard";
import { hasPermission, STAFF_ROLES } from "../common/roles";
import { hasOrganizationRelationshipAccess } from "../common/organization-relationship-access";
import { hasAdminPermission, isAdministrator, isOrganizationOwner } from "../common/permissions";
@Controller("admin")
@UseGuards(AuthGuard)
export class AdminController {
  constructor(
    private prisma: PrismaService,
    private auth: AuthService,
    private backupsService: BackupService,
  ) {}
  private requireAdminPermission(req: any, permission: string) {
    if (!isAdministrator(req.user) || !hasAdminPermission(req.user, permission)) {
      throw new ForbiddenException(
        "You do not have permission to perform this action: " + permission + ".",
      );
    }
  }
  private admin(req: any) {
    if (!["admin", "super_admin"].includes(req.user?.role))
      throw new ForbiddenException("Administrator access required.");
  }
  @Get("health") health() {
    return {
      status: "ok",
      service: "ethio-tourism-api",
      timestamp: new Date().toISOString(),
    };
  }
  @Get() async dashboard(@Req() req: any) {
    const user = req.user;

    if (!isAdministrator(user)) {
      throw new ForbiddenException("Administrator access required.");
    }

    const isSuperAdmin = user.role === "super_admin";

    const ownedIds: string[] = Array.isArray(user.ownedOrganizationIds)
      ? user.ownedOrganizationIds
      : [];

    const organizationIds = ownedIds.length
      ? ownedIds
      : ["__no_owned_organization__"];

    const has = (permission: string) =>
      isSuperAdmin || hasAdminPermission(user, permission);

    const canReadAllUsers = has("users:read");
    const canReadStaff = has("staff:read");
    const canReadOrganizations = has("organizations:read");
    const canReadBookings = has("bookings:read");
    const canReadPayments = has("payments:read");
    const canReadUnits = has("staff:create");

    const ownedUnitIds: string[] = Array.isArray(user.ownedOrganizations)
      ? user.ownedOrganizations
          .map((organization: any) => organization.organizationUnitId)
          .filter((id: any): id is string =>
            typeof id === "string" && id.length > 0,
          )
      : [];

    // Organization administrators can only see staff belonging
    // to organizations they own, never customer accounts globally.
    const usersWhere: any =
      user.role === "organization_admin"
        ? canReadStaff
          ? {
              staffProfile: {
                is: {
                  organizationId: { in: organizationIds },
                },
              },
            }
          : { id: { in: [] } }
        : canReadAllUsers
          ? {}
          : canReadStaff
            ? { staffProfile: { isNot: null } }
            : { id: { in: [] } };

    const organizationsWhere: any = !canReadOrganizations
      ? { id: { in: [] } }
      : user.role === "organization_admin"
        ? { id: { in: organizationIds } }
        : {};

    const bookingsWhere: any = !canReadBookings
      ? { id: { in: [] } }
      : user.role === "organization_admin"
        ? { organizationId: { in: organizationIds } }
        : {};

    const paymentsWhere: any = !canReadPayments
      ? { id: { in: [] } }
      : user.role === "organization_admin"
        ? {
            booking: {
              is: {
                organizationId: { in: organizationIds },
              },
            },
          }
        : {};

    const unitsWhere: any = !canReadUnits
      ? { id: { in: [] } }
      : user.role === "organization_admin"
        ? { id: { in: ownedUnitIds } }
        : { active: true };

    const [
      users,
      organizations,
      bookings,
      payments,
      organizationUnits,
    ] = await Promise.all([
      this.prisma.user.findMany({
        where: usersWhere,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          organizationUnitId: true,
          mustChangePassword: true,
          isActive: true,
          deletedAt: true,
          createdAt: true,
          staffProfile: {
            select: {
              id: true,
              organizationId: true,
              jobTitle: true,
              department: true,
              phone: true,
              employeeReference: true,
              fullName: true,
              employmentStatus: true,
              employmentVerificationStatus: true,
            },
          },
          permissionGrants: {
            select: {
              resource: true,
              action: true,
              granted: true,
            },
          },
          adminPermissionGrants: {
            select: {
              resource: true,
              action: true,
              granted: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 500,
      }),

      this.prisma.organization.findMany({
        where: organizationsWhere,
        orderBy: { createdAt: "desc" },
        take: 200,
      }),

      this.prisma.booking.findMany({
        where: bookingsWhere,
        orderBy: { createdAt: "desc" },
        take: 500,
      }),

      this.prisma.payment.findMany({
        where: paymentsWhere,
        orderBy: { createdAt: "desc" },
        take: 500,
      }),

      this.prisma.organizationUnit.findMany({
        where: unitsWhere,
        orderBy: { name: "asc" },
      }),
    ]);

    const usersWithPermissions = users.map((u: any) => ({
      ...u,
      staffPermissions: u.permissionGrants || [],
    }));

    return {
      users: usersWithPermissions,
      organizations,
      bookings: bookings.map((b) => ({
        ...b,
        amountETB: Number(b.amountETB),
      })),
      payments: payments.map((p) => ({
        ...p,
        accountNumber: undefined,
        phone: undefined,
        subtotalETB: Number(p.subtotalETB),
        serviceFeeETB: Number(p.serviceFeeETB),
        totalETB: Number(p.totalETB),
        accountNumberMasked: p.accountNumber
          ? `****${p.accountNumber.slice(-4)}`
          : null,
        phoneMasked: p.phone
          ? `****${p.phone.slice(-4)}`
          : null,
        demoOnly: (p.metadata as any)?.demoOnly === true,
      })),
      organizationUnits,
      pendingStaffAppointments: [],
      stats: {
        bookings: bookings.length,
        payments: payments.length,
        users: users.length,
      },
    };
  }
  @Patch() async update(@Req() req: any, @Body() b: any) {
    const action = String(b.action || "");
    if (action === "create_staff") {
      this.requireAdminPermission(req, "staff:create");
      const name = String(b.name || "").trim(),
        email = String(b.email || "")
          .trim()
          .toLowerCase(),
        password = String(b.password || ""),
        role = String(b.role || ""),
        unitId = String(b.organizationUnitId || ""),
        phone = String(b.phone || "").trim(),
        employeeIdentifier = String(b.employeeReference || b.staffIdentifier || "").trim();
      const allowed = [
        "tourism_manager",
        "receptionist",
        "tour_guide",
        "finance_officer",
        "customer_support",
        "destination_manager",
        "marketing_officer",
        "transport_coordinator",
        "accommodation_officer",
      ];
      if (
        name.length < 2 ||
        name.length > 100 ||
        !/^\S+@\S+\.\S+$/.test(email) ||
        password.length < 12 ||
        password.length > 1024 ||
        phone.length < 7 ||
        phone.length > 40 ||
        !/^[0-9+\s().-]+$/.test(phone) ||
        employeeIdentifier.length < 1 ||
        employeeIdentifier.length > 80 ||
        !allowed.includes(role) ||
        !["government-tourism", "orthodox-tewahedo"].includes(unitId)
      )
        throw new BadRequestException(
          "Provide valid staff details, phone number, employee ID, role, password and organizational unit.",
        );
      const letter = b.employmentLetter || b.appointmentLetter;
      if (
        !letter ||
        typeof letter.base64 !== "string" ||
        !["application/pdf", "image/jpeg", "image/png"].includes(
          letter.mimeType,
        )
      )
        throw new BadRequestException(
          "A PDF, JPG or PNG employment letter is required.",
        );
      const raw = Buffer.from(
        letter.base64
          .replace(/^data:[^;]+;base64,/, "")
          .replace(/[^A-Za-z0-9+/=]/g, ""),
        "base64",
      );
      if (!raw.length || raw.length > 3 * 1024 * 1024)
        throw new BadRequestException(
          "Employment letter must not exceed 3 MB.",
        );
      const signatureOk =
        letter.mimeType === "application/pdf"
          ? raw.subarray(0, 5).toString() === "%PDF-"
          : letter.mimeType === "image/png"
            ? raw
                .subarray(0, 8)
                .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
            : raw.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
      if (!signatureOk)
        throw new BadRequestException(
          "Employment letter content does not match its file type.",
        );
      const orgId = String(b.organizationId || "") || null;

      if (
        req.user.role === "organization_admin" &&
        (!orgId || !isOrganizationOwner(req.user, orgId))
      ) {
        throw new ForbiddenException(
          "You can create staff only for an organization you own.",
        );
      }

      if (orgId) {
        const org = await this.prisma.organization.findFirst({
          where: { id: orgId, status: "approved", organizationUnitId: unitId },
        });
        if (!org)
          throw new BadRequestException(
            "Select an approved organization in the same organizational unit.",
          );
      }
      if (await this.prisma.user.findUnique({ where: { email } }))
        throw new BadRequestException(
          "An account with this email already exists.",
        );
      const hash = await this.auth.hashPassword(password);
      const created = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name,
            email,
            passwordHash: hash,
            role,
            organizationUnitId: unitId,
            mustChangePassword: true,
          },
        });
        const profile = await tx.staffProfile.create({
          data: {
            userId: user.id,
            organizationId: orgId,
            organizationUnitId: unitId,
            fullName: name,
            jobTitle: String(b.jobTitle || role),
            department: String(b.department || "Operations"),
            phone,
            employeeReference: employeeIdentifier,
            employmentStatus: "active",
            employmentVerificationStatus: "approved",
            createdByUserId: req.user.id,
          },
        });
        await tx.staffEmploymentEvidence.create({
          data: {
            staffProfileId: profile.id,
            uploadedByUserId: req.user.id,
            fileName: String(letter.fileName || "employment-letter")
              .replace(/[\\/\r\n]/g, "_")
              .slice(0, 180),
            mimeType: letter.mimeType,
            fileSize: raw.length,
            fileData: raw,
            status: "accepted",
          },
        });
        if (Array.isArray(b.permissions)) {
          for (const perm of b.permissions.slice(0, 100)) {
            if (
              typeof perm.resource === "string" &&
              typeof perm.action === "string"
            )
              await tx.staffPermission.create({
                data: {
                  userId: user.id,
                  staffProfileId: profile.id,
                  resource: perm.resource,
                  action: perm.action,
                  granted: perm.granted !== false,
                  grantedBy: req.user.id,
                },
              });
          }
        }
        return user;
      });
      return {
        message: "Staff account created and employment letter recorded.",
        user: {
          id: created.id,
          name: created.name,
          email: created.email,
          role: created.role,
        },
        employmentStatus: "active",
        employmentVerificationStatus: "approved",
        organizationUnitId: unitId,
        organizationId: orgId,
      };
    }
    if (action === "register_faida") {
      if (
        !isAdministrator(req.user) &&
        ![
          "staff",
          "reception",
          "tourism_manager",
          "receptionist",
          "tour_guide",
          "finance_officer",
          "customer_support",
          "destination_manager",
          "marketing_officer",
          "transport_coordinator",
          "accommodation_officer",
        ].includes(req.user.role)
      )
        throw new ForbiddenException();
      const faidaId = String(b.faidaId || "");
      if (!/^\d{16}$/.test(faidaId))
        throw new BadRequestException(
          "FAIDA ID must contain exactly 16 digits.",
        );
      const hash = createHmac("sha256", process.env.SESSION_SECRET || "")
        .update(faidaId)
        .digest("hex");
      const existing = await this.prisma.user.findUnique({
        where: { faidaIdHash: hash },
      });
      if (existing && existing.id !== req.user.id)
        throw new BadRequestException("This FAIDA ID is already registered.");
      await this.prisma.user.update({
        where: { id: req.user.id },
        data: { faidaIdHash: hash },
      });
      return { message: "FAIDA ID registered successfully." };
    }
    if (action === "verify_payment") {
      if (
        !isAdministrator(req.user) &&
        ![
          "staff",
          "reception",
          "tourism_manager",
          "receptionist",
          "tour_guide",
          "finance_officer",
          "customer_support",
          "destination_manager",
          "marketing_officer",
          "transport_coordinator",
          "accommodation_officer",
        ].includes(req.user.role)
      )
        throw new ForbiddenException();
      const decision = String(b.decision || ""),
        paymentId = String(b.paymentId || ""),
        faidaId = String(b.faidaId || "");
      if (
        !["paid", "rejected"].includes(decision) ||
        !paymentId ||
        !/^\d{16}$/.test(faidaId)
      )
        throw new BadRequestException("Invalid payment review request.");
      const paymentPermission =
        decision === "paid" ? "payments:verify" : "payments:reject";

      if (isAdministrator(req.user)) {
        if (!hasAdminPermission(req.user, paymentPermission)) {
          throw new ForbiddenException(
            "You do not have permission to review this payment.",
          );
        }
      } else if (req.user.role !== "super_admin" &&
                 !hasPermission(req.user, paymentPermission)) {
        throw new ForbiddenException();
      }
      const operator = await this.prisma.user.findUnique({
        where: { id: req.user.id },
        select: { faidaIdHash: true },
      });
      const supplied = createHmac("sha256", process.env.SESSION_SECRET || "")
        .update(faidaId)
        .digest("hex");
      if (
        !operator?.faidaIdHash ||
        !timingSafeEqual(
          Buffer.from(supplied),
          Buffer.from(operator.faidaIdHash),
        )
      )
        throw new ForbiddenException("FAIDA ID verification failed.");
      const reference = String(b.verificationReference || "").trim();
      if (
        decision === "paid" &&
        (reference.length < 3 || reference.length > 120)
      )
        throw new BadRequestException(
          "A verified transaction reference is required.",
        );
      const payment = await this.prisma.payment.findUnique({
        where: { id: paymentId },
        include: { booking: true },
      });
      if (!payment || payment.status !== "pending")
        throw new NotFoundException("Pending payment not found.");
      if (
        req.user.role === "organization_admin" &&
        !isOrganizationOwner(req.user, payment.booking.organizationId)
      ) {
        throw new ForbiddenException("Payment is outside your organization.");
      }

      if (
        !isAdministrator(req.user) &&
        req.user.role !== "organization_admin"
      ) {
        const hasPaymentAccess = await hasOrganizationRelationshipAccess(
          this.prisma,
          req.user,
          payment.booking.organizationId,
          paymentPermission,
        );

        if (!hasPaymentAccess) {
          throw new ForbiddenException(
            "Payment is outside your organization or your organization lacks the approved payment permission scope.",
          );
        }
      }
      if (
        decision === "paid" &&
        (payment.method === "demo" ||
          (payment.metadata as any)?.demoOnly === true)
      )
        throw new BadRequestException(
          "Demo payments cannot be approved as real payments.",
        );
      const result = await this.prisma.$transaction(async (tx) => {
        const changed = await tx.payment.updateMany({
          where: { id: paymentId, status: "pending" },
          data: {
            status: decision,
            verifiedAt: new Date(),
            verifiedBy: req.user.id,
            metadata: {
              ...((payment.metadata as any) || {}),
              verificationReference: decision === "paid" ? reference : null,
              verifierFaidaLast4: faidaId.slice(-4),
            },
          },
        });
        if (changed.count !== 1)
          throw new BadRequestException("Payment has already been reviewed.");
        if (decision === "paid") {
          await tx.booking.update({
            where: { id: payment.bookingId },
            data: { paymentStatus: "paid" },
          });
          await tx.transportBooking.updateMany({
            where: {
              tourismBookingId: payment.bookingId,
              paymentStatus: { not: "paid" },
            },
            data: { paymentStatus: "paid" },
          });
        }
        await tx.paymentVerificationHistory.create({
          data: {
            paymentId,
            reviewerId: req.user.id,
            previousStatus: "pending",
            newStatus: decision,
            reason:
              decision === "paid"
                ? reference
                : "Payment rejected by authorized reviewer",
          },
        });
        await tx.auditLog.create({
          data: {
            actorUserId: req.user.id,
            action: `payment.${decision}`,
            entityType: "Payment",
            entityId: paymentId,
          },
        });
        return tx.payment.findUnique({ where: { id: paymentId } });
      });
      return {
        message:
          decision === "paid"
            ? "Payment verification completed."
            : "Payment was rejected.",
        payment: result,
      };
    }
    if (action === "set_staff_status") {
      this.requireAdminPermission(req, "staff:manage");
      const userId = String(b.userId || "");
      const profile = await this.prisma.staffProfile.findUnique({
        where: { userId },
      });
      if (!profile) throw new NotFoundException("Staff profile not found.");
      if (
        req.user.role === "organization_admin" &&
        !isOrganizationOwner(req.user, profile.organizationId)
      ) {
        throw new ForbiddenException(
          "You can manage staff only within an organization you own.",
        );
      }
      const employmentStatus = String(b.employmentStatus || b.status || "");
      if (!["active", "inactive", "on_leave"].includes(employmentStatus))
        throw new BadRequestException("Invalid staff employment status.");
      const updated = await this.prisma.staffProfile.update({
        where: { id: profile.id },
        data: { employmentStatus },
      });
      return { staffProfile: updated };
    }
    if (action === "edit_staff") {
      this.requireAdminPermission(req, "staff:manage");
      const userId = String(b.userId || "");
      const profile = await this.prisma.staffProfile.findUnique({
        where: { userId },
      });
      if (!profile) throw new NotFoundException("Staff profile not found.");
      if (
        req.user.role === "organization_admin" &&
        !isOrganizationOwner(req.user, profile.organizationId)
      ) {
        throw new ForbiddenException(
          "You can manage staff only within an organization you own.",
        );
      }
      const userData: any = {};
      if (typeof b.name === "string" && b.name.trim().length >= 2)
        userData.name = b.name.trim();
      if (typeof b.email === "string" && /^\S+@\S+\.\S+$/.test(b.email))
        userData.email = b.email.trim().toLowerCase();
      const user = await this.prisma.user.update({
        where: { id: userId },
        data: userData,
      });
      const staffProfile = await this.prisma.staffProfile.update({
        where: { id: profile.id },
        data: {
          ...(typeof b.jobTitle === "string"
            ? { jobTitle: b.jobTitle.slice(0, 120) }
            : {}),
          ...(typeof b.department === "string"
            ? { department: b.department.slice(0, 120) }
            : {}),
          ...(typeof b.phone === "string"
            ? { phone: b.phone.slice(0, 40) }
            : {}),
          ...(typeof b.staffIdentifier === "string"
            ? { employeeReference: b.staffIdentifier.slice(0, 100) }
            : {}),
        },
      });
      return {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        staffProfile,
      };
    }
    if (action === "review_staff_appointment") {
      this.requireAdminPermission(req, "staff:manage");
      const id = String(b.appointmentId || b.id || ""),
        status = String(b.status || b.decision || "");
      if (!id || !["accepted", "rejected"].includes(status))
        throw new BadRequestException("Invalid employment evidence review.");

      const existing = await this.prisma.staffEmploymentEvidence.findUnique({
        where: { id },
        include: { staffProfile: true },
      });

      if (!existing) throw new NotFoundException("Employment evidence not found.");

      if (
        req.user.role === "organization_admin" &&
        !isOrganizationOwner(req.user, existing.staffProfile.organizationId)
      ) {
        throw new ForbiddenException(
          "You can review employment evidence only within an organization you own.",
        );
      }

      const evidence = await this.prisma.staffEmploymentEvidence.update({
        where: { id },
        data: {
          status,
          reviewedByUserId: req.user.id,
          reviewedAt: new Date(),
          reviewReason: String(b.reason || "").slice(0, 1500) || null,
        },
        include: { staffProfile: true },
      });

      if (status === "rejected")
        await this.prisma.staffProfile.update({
          where: { id: evidence.staffProfileId },
          data: {
            employmentVerificationStatus: "rejected",
            employmentStatus: "inactive",
            employmentReviewedBy: req.user.id,
            employmentReviewedAt: new Date(),
            employmentReviewReason: String(
              b.reason || "Employment evidence rejected",
            ).slice(0, 1500),
          },
        });

      return { appointment: { id: evidence.id, status: evidence.status } };
    }
    if (action === "set_role" || action === "update_role") {
      this.requireAdminPermission(req, "staff:manage");

      const id = String(b.userId || b.id || "");
      const role = String(b.role || "");

      const allowed = [
        "tourism_manager",
        "receptionist",
        "tour_guide",
        "finance_officer",
        "customer_support",
        "destination_manager",
        "marketing_officer",
        "transport_coordinator",
        "accommodation_officer",
      ];

      if (!id || !allowed.includes(role)) {
        throw new BadRequestException("Select a valid staff role.");
      }

      const user = await this.prisma.$transaction(async (tx) => {
        const target = await tx.user.findUnique({
          where: { id },
          include: { staffProfile: true },
        });

        if (!target) {
          throw new NotFoundException("User not found.");
        }

        if (
          ["admin", "super_admin", "organization_admin"].includes(target.role) ||
          target.id === "2335d497-7c07-4873-a868-4ab68b3ad18a"
        ) {
          throw new ForbiddenException(
            "Administrator accounts are protected from staff role changes.",
          );
        }

        if (!target.staffProfile) {
          throw new BadRequestException(
            "Only existing staff accounts can be changed here.",
          );
        }

        if (
          req.user.role === "organization_admin" &&
          !isOrganizationOwner(req.user, target.staffProfile.organizationId)
        ) {
          throw new ForbiddenException(
            "You can change roles only for staff in an organization you own.",
          );
        }

        const updated = await tx.user.update({
          where: { id },
          data: { role },
        });

        await tx.staffPermission.deleteMany({
          where: { userId: id },
        });

        return updated;
      });

      return {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      };
    }

    if (action === "delete_user") {
      const id = String(b.userId || b.id || "");

      if (!id) {
        throw new BadRequestException("User ID is required.");
      }

      if (id === req.user.id) {
        throw new BadRequestException(
          "You cannot delete your own account.",
        );
      }

      if (req.user.role === "organization_admin") {
        this.requireAdminPermission(req, "staff:manage");
      } else {
        this.requireAdminPermission(req, "users:manage");
      }

      const target = await this.prisma.user.findUnique({
        where: { id },
        select: {
          id: true,
          role: true,
          deletedAt: true,
          isActive: true,
          staffProfile: {
            select: {
              organizationId: true,
            },
          },
        },
      });

      if (!target) {
        throw new NotFoundException("User not found.");
      }

      if (
        ["admin", "super_admin", "organization_admin"].includes(target.role) ||
        target.id === "2335d497-7c07-4873-a868-4ab68b3ad18a"
      ) {
        throw new ForbiddenException(
          "Administrator accounts cannot be deleted through user management.",
        );
      }

      if (target.deletedAt) {
        throw new BadRequestException("This account is already deleted.");
      }

      if (req.user.role === "organization_admin") {
        if (
          !target.staffProfile ||
          !isOrganizationOwner(
            req.user,
            target.staffProfile.organizationId,
          )
        ) {
          throw new ForbiddenException(
            "You can delete only staff belonging to an organization you own.",
          );
        }
      }

      await this.prisma.user.update({
        where: { id },
        data: {
          deletedAt: new Date(),
          isActive: false,
        },
      });

      return { message: "Account soft-deleted successfully. It can be restored." };
    }
    if (action === "restore_user") {
      const id = String(b.userId || b.id || "");

      if (!id) {
        throw new BadRequestException("User ID is required.");
      }

      if (id === req.user.id) {
        throw new BadRequestException("You cannot restore your own account.");
      }

      if (req.user.role === "organization_admin") {
        this.requireAdminPermission(req, "staff:manage");
      } else {
        this.requireAdminPermission(req, "users:manage");
      }

      const target = await this.prisma.user.findUnique({
        where: { id },
        select: {
          id: true,
          role: true,
          deletedAt: true,
          staffProfile: {
            select: { organizationId: true },
          },
        },
      });

      if (!target) {
        throw new NotFoundException("User not found.");
      }

      if (
        ["admin", "super_admin", "organization_admin"].includes(target.role) ||
        target.id === "2335d497-7c07-4873-a868-4ab68b3ad18a"
      ) {
        throw new ForbiddenException("Administrator accounts are protected.");
      }

      if (!target.deletedAt) {
        throw new BadRequestException("This account is not deleted.");
      }

      if (req.user.role === "organization_admin") {
        if (
          !target.staffProfile ||
          !isOrganizationOwner(req.user, target.staffProfile.organizationId)
        ) {
          throw new ForbiddenException(
            "You can restore only staff belonging to an organization you own.",
          );
        }
      }

      await this.prisma.user.update({
        where: { id },
        data: { deletedAt: null },
      });

      return {
        message: "Account restored. Its account status remains inactive until separately activated.",
      };
    }

    if (action === "set_user_status") {
      const id = String(b.userId || b.id || "");

      if (!id || typeof b.isActive !== "boolean") {
        throw new BadRequestException(
          "User ID and a valid account status are required.",
        );
      }

      if (id === req.user.id) {
        throw new BadRequestException(
          "You cannot change your own account status here.",
        );
      }

      const target = await this.prisma.user.findUnique({
        where: { id },
        select: {
          id: true,
          role: true,
          isActive: true,
          deletedAt: true,
          staffProfile: {
            select: {
              organizationId: true,
              employmentStatus: true,
              employmentVerificationStatus: true,
            },
          },
        },
      });

      if (!target) {
        throw new NotFoundException("User not found.");
      }

      if (
        ["admin", "super_admin", "organization_admin"].includes(target.role) ||
        target.id === "2335d497-7c07-4873-a868-4ab68b3ad18a"
      ) {
        throw new ForbiddenException(
          "Administrator account status is protected from this action.",
        );
      }

      if (target.deletedAt) {
        throw new BadRequestException(
          "Restore this account before changing its account status.",
        );
      }

      const staffRoles = [
        "staff",
        "reception",
        "tourism_manager",
        "receptionist",
        "tour_guide",
        "finance_officer",
        "customer_support",
        "destination_manager",
        "marketing_officer",
        "transport_coordinator",
        "accommodation_officer",
      ];

      const isStaff = staffRoles.includes(target.role);

      if (isStaff) {
        this.requireAdminPermission(req, "staff:manage");

        if (!target.staffProfile) {
          throw new BadRequestException(
            "A staff profile is required to manage this account.",
          );
        }

        if (
          req.user.role === "organization_admin" &&
          !isOrganizationOwner(
            req.user,
            target.staffProfile.organizationId,
          )
        ) {
          throw new ForbiddenException(
            "You can manage only staff belonging to an organization you own.",
          );
        }

        if (
          b.isActive &&
          (
            String(target.staffProfile.employmentStatus || "").toLowerCase() !== "active" ||
            String(target.staffProfile.employmentVerificationStatus || "").toLowerCase() !== "approved"
          )
        ) {
          throw new BadRequestException(
            "Staff employment must be active and employment verification approved before activating this account.",
          );
        }
      } else if (target.role === "customer") {
        if (req.user.role === "organization_admin") {
          throw new ForbiddenException(
            "Organization administrators cannot manage customer accounts.",
          );
        }

        this.requireAdminPermission(req, "users:manage");
      } else {
        throw new ForbiddenException(
          "This account role cannot be managed through this action.",
        );
      }

      await this.prisma.user.update({
        where: { id },
        data: { isActive: b.isActive },
      });

      return {
        message: b.isActive
          ? "Account activated successfully."
          : "Account deactivated successfully.",
      };
    }
    if (action === "replace_admin_permissions") {
      if (req.user?.role !== "super_admin") {
        throw new ForbiddenException(
          "Only the Super Administrator can manage administrator permissions.",
        );
      }

      const userId = String(b.userId || "");

      if (!userId || !Array.isArray(b.permissions)) {
        throw new BadRequestException(
          "An administrator account and permissions array are required.",
        );
      }

      if (b.permissions.length > 100) {
        throw new BadRequestException(
          "A maximum of 100 permissions can be assigned.",
        );
      }

      const target = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true, email: true },
      });

      if (!target) {
        throw new NotFoundException("Administrator account not found.");
      }

      if (target.role !== "admin") {
        throw new ForbiddenException(
          "Permissions can only be assigned to existing ADMIN accounts.",
        );
      }

      const allowedPermissions = new Set([
        "users:read",
        "users:manage",
        "staff:read",
        "staff:create",
        "staff:manage",
        "roles:read",
        "roles:manage",
        "destinations:read",
        "destinations:manage",
        "bookings:read",
        "bookings:manage",
        "bookings:approve",
        "bookings:cancel",
        "bookings:update",
        "payments:read",
        "payments:manage",
        "payments:verify",
        "payments:reject",
        "organizations:read",
        "organizations:manage",
        "transport:read",
        "transport:manage",
        "accommodation:read",
        "accommodation:manage",
        "reports:read",
        "reports:export",
        "system_settings:read",
        "system_settings:manage",
        "audit_logs:read",
        "backups:read",
        "backups:create",
        "notifications:read",
      ]);

      const seen = new Set<string>();
      const grants: Array<{
        userId: string;
        resource: string;
        action: string;
        granted: boolean;
        grantedBy: string;
      }> = [];

      for (const permission of b.permissions) {
        if (
          !permission ||
          typeof permission.resource !== "string" ||
          typeof permission.action !== "string" ||
          (permission.granted !== true && permission.granted !== false)
        ) {
          throw new BadRequestException(
            "Every permission must have a valid resource, action and boolean granted value.",
          );
        }

        const resource = permission.resource.trim();
        const actionName = permission.action.trim();
        const key = `${resource}:${actionName}`;

        if (!allowedPermissions.has(key)) {
          throw new BadRequestException(
            `Unsupported administrator permission: ${key}`,
          );
        }

        if (seen.has(key)) {
          throw new BadRequestException(
            `Duplicate administrator permission: ${key}`,
          );
        }

        seen.add(key);

        grants.push({
          userId,
          resource,
          action: actionName,
          granted: permission.granted,
          grantedBy: req.user.id,
        });
      }

      await this.prisma.$transaction(async (tx) => {
        await tx.adminPermission.deleteMany({
          where: { userId },
        });

        if (grants.length > 0) {
          await tx.adminPermission.createMany({
            data: grants,
          });
        }
      });

      return {
        message: "Administrator permissions updated successfully.",
        userId,
        permissionsCount: grants.length,
      };
    }
    if (action === "set_permissions" || action === "replace_permissions") {
      this.requireAdminPermission(req, "staff:manage");
      const userId = String(b.userId || "");
      if (!userId || !Array.isArray(b.permissions))
        throw new BadRequestException("User and permissions are required.");
      const profile = await this.prisma.staffProfile.findUnique({
        where: { userId },
      });
      if (!profile)
        throw new BadRequestException(
          "Staff profile is required before assigning permissions.",
        );

      if (
        req.user.role === "organization_admin" &&
        !isOrganizationOwner(req.user, profile.organizationId)
      ) {
        throw new ForbiddenException(
          "You can assign staff permissions only within an organization you own.",
        );
      }
      await this.prisma.$transaction(async (tx) => {
        await tx.staffPermission.deleteMany({ where: { userId } });
        for (const p of b.permissions) {
          if (typeof p.resource === "string" && typeof p.action === "string")
            await tx.staffPermission.create({
              data: {
                userId,
                staffProfileId: profile.id,
                resource: p.resource,
                action: p.action,
                granted: p.granted !== false,
                grantedBy: req.user.id,
              },
            });
        }
      });
      return { message: "Permissions updated." };
    }
    if (action === "reset_staff_password") {
      this.requireAdminPermission(req, "staff:manage");

      const userId = String(b.userId || "").trim();
      const newPassword = b.newPassword;

      if (!userId) {
        throw new BadRequestException("A staff account is required.");
      }

      if (
        typeof newPassword !== "string" ||
        newPassword.length < 12 ||
        newPassword.length > 1024
      ) {
        throw new BadRequestException(
          "The new password must be between 12 and 1024 characters.",
        );
      }

      const target = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { staffProfile: true },
      });

      if (!target) {
        throw new NotFoundException("Staff account not found.");
      }

      if (
        target.deletedAt !== null ||
        ["admin", "super_admin", "organization_admin"].includes(target.role) ||
        target.id === "2335d497-7c07-4873-a868-4ab68b3ad18a" ||
        !STAFF_ROLES.includes(target.role as any) ||
        !target.staffProfile
      ) {
        throw new ForbiddenException(
          "Password reset is not permitted for this account.",
        );
      }

      if (
        req.user.role === "organization_admin" &&
        !isOrganizationOwner(req.user, target.staffProfile.organizationId)
      ) {
        throw new ForbiddenException(
          "You can reset passwords only for staff in an organization you own.",
        );
      }

      const passwordHash = await this.auth.hashPassword(newPassword);

      await this.prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: target.id },
          data: {
            passwordHash,
            mustChangePassword: true,
            sessionVersion: { increment: 1 },
          },
        });

        await tx.auditLog.create({
          data: {
            actorUserId: req.user.id,
            action: "staff_password_reset",
            entityType: "User",
            entityId: target.id,
            ipAddress: req.ip || null,
            details: {
              targetEmail: target.email,
              organizationId: target.staffProfile!.organizationId,
              requiresPasswordChange: true,
            },
          },
        });
      });

      return {
        message:
          "Staff password updated. The staff member must change it at their next login.",
      };
    }
    throw new BadRequestException("Unsupported administrator action.");
  }
  @Get("backups")
  async backups(@Req() req: any) {
    if (req.user?.role === "organization_admin") {
      throw new ForbiddenException(
        "Organization administrators cannot access platform-wide database backups.",
      );
    }
    this.requireAdminPermission(req, "backups:read");
    return { backups: await this.backupsService.listBackups() };
  }

  @Post("backups")
  async createBackup(@Req() req: any) {
    if (req.user?.role === "organization_admin") {
      throw new ForbiddenException(
        "Organization administrators cannot create platform-wide database backups.",
      );
    }
    this.requireAdminPermission(req, "backups:create");
    return this.backupsService.createBackup(req.user.id);
  }

  @Get("backups/:id/download")
  async downloadBackup(
    @Param("id") id: string,
    @Req() req: any,
    @Res() res: any,
  ) {
    if (req.user?.role === "organization_admin") {
      throw new ForbiddenException(
        "Organization administrators cannot download platform-wide database backups.",
      );
    }
    this.requireAdminPermission(req, "backups:read");

    const file = await this.backupsService.getDownload(id);
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${file.fileName}"`,
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    createReadStream(file.filePath).pipe(res);
  }
  @Get("staff-appointments/:id") async appointment(
    @Req() req: any,
    @Param("id") id: string,
  ) {
    this.requireAdminPermission(req, "staff:read");

    const row = await this.prisma.staffEmploymentEvidence.findUnique({
      where: { id },
      select: {
        id: true,
        staffProfileId: true,
        fileName: true,
        mimeType: true,
        fileSize: true,
        status: true,
        reviewReason: true,
        createdAt: true,
      },
    });

    if (!row) throw new NotFoundException();

    if (req.user.role === "organization_admin") {
      const profile = await this.prisma.staffProfile.findUnique({
        where: { id: row.staffProfileId },
        select: { organizationId: true },
      });

      if (
        !profile ||
        !isOrganizationOwner(req.user, profile.organizationId)
      ) {
        throw new ForbiddenException(
          "You can view staff appointments only within an organization you own.",
        );
      }
    }

    return { appointment: row };
  }
}




