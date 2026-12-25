import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  ForbiddenException,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuthGuard } from "../auth/auth.guard";
import {
  hasAdminPermission,
  hasLegacyPermission,
  isAdministrator,
  isOrganizationOwner,
} from "../common/permissions";
@Controller("transport")
@UseGuards(AuthGuard)
export class TransportController {
  constructor(private prisma: PrismaService) {}
  private can(
    user: any,
    adminPermission: string,
    legacyPermission: string = adminPermission,
  ): boolean {
    return isAdministrator(user)
      ? hasAdminPermission(user, adminPermission)
      : hasLegacyPermission(user, legacyPermission);
  }

  private scope(user: any, adminPermission = "transport:read") {
    if (user.role === "super_admin") return {};

    if (user.role === "admin") {
      return hasAdminPermission(user, adminPermission)
        ? {}
        : { organizationId: "__none__" };
    }

    if (user.role === "organization_admin") {
      const ownedIds = Array.isArray(user.ownedOrganizationIds)
        ? user.ownedOrganizationIds
        : [];

      return {
        organizationId: {
          in: ownedIds.length ? ownedIds : ["__none__"],
        },
      };
    }

    return { organizationId: user.organizationId || "__none__" };
  }

  private canAccessOrganization(
    user: any,
    organizationId: string | null | undefined,
    adminPermission: string,
    legacyPermission: string = adminPermission,
  ): boolean {
    if (!organizationId) return false;

    if (user.role === "super_admin") return true;

    if (user.role === "admin") {
      return hasAdminPermission(user, adminPermission);
    }

    if (user.role === "organization_admin") {
      return (
        hasAdminPermission(user, adminPermission) &&
        isOrganizationOwner(user, organizationId)
      );
    }

    return (
      hasLegacyPermission(user, legacyPermission) &&
      user.organizationId === organizationId
    );
  }
  @Get() async list(@Req() req: any, @Query() q: any) {
    const u = req.user;
    const view = String(q.view || q.resource || "bookings");

    if (view === "vehicles") {
      if (!this.can(u, "transport:read")) {
        throw new ForbiddenException();
      }

      return {
        vehicles: await this.prisma.vehicle.findMany({
          where: this.scope(u),
          orderBy: { plateNumber: "asc" },
          take: 500,
        }),
      };
    }

    if (view === "drivers") {
      if (!this.can(u, "transport:read")) {
        throw new ForbiddenException();
      }

      return {
        drivers: await this.prisma.driverProfile.findMany({
          where: this.scope(u),
          orderBy: { fullName: "asc" },
          take: 500,
        }),
      };
    }

    if (view === "services") {
      return {
        services: await this.prisma.transportService.findMany({
          where: { active: true, organization: { status: "approved" } },
          include: {
            organization: { select: { id: true, name: true, status: true } },
          },
          orderBy: { name: "asc" },
          take: 100,
        }),
      };
    }

    if (view === "maintenance") {
      if (!this.can(u, "transport:read")) {
        throw new ForbiddenException();
      }

      return {
        maintenance: await this.prisma.vehicleMaintenance.findMany({
          where: { vehicle: this.scope(u) },
          include: { vehicle: true },
          orderBy: { createdAt: "desc" },
          take: 500,
        }),
      };
    }

    if (view === "assignments") {
      const canReadAssignments =
        this.can(u, "transport:read") ||
        this.can(u, "assigned_trips:read", "assigned_trips:read");

      if (!canReadAssignments) {
        throw new ForbiddenException();
      }

      let where: any;

      if (u.role === "super_admin") {
        where = {};
      } else if (u.role === "admin") {
        where = hasAdminPermission(u, "transport:read") ? {} : {
          booking: { organizationId: "__none__" },
        };
      } else if (u.role === "organization_admin") {
        const ownedIds = Array.isArray(u.ownedOrganizationIds)
          ? u.ownedOrganizationIds
          : [];

        where = {
          booking: {
            organizationId: {
              in: ownedIds.length ? ownedIds : ["__none__"],
            },
          },
        };
      } else if (u.role === "tour_guide") {
        where = { guideStaffProfile: { userId: u.id } };
      } else {
        where = {
          booking: {
            organizationId: u.organizationId || "__none__",
          },
        };
      }

      return {
        assignments: await this.prisma.tripAssignment.findMany({
          where,
          include: {
            booking: true,
            vehicle: true,
            driver: true,
            guideStaffProfile: {
              select: {
                id: true,
                fullName: true,
                jobTitle: true,
                organizationId: true,
                userId: true,
              },
            },
          },
          orderBy: { departureAt: "desc" },
          take: 500,
        }),
      };
    }

    if (view === "availability") {
      return { availability: [] };
    }

    const canReadTransport =
      this.can(u, "transport:read") ||
      this.can(u, "transport:manage");

    if (canReadTransport) {
      const scopePermission = this.can(u, "transport:read")
        ? "transport:read"
        : "transport:manage";

      return {
        bookings: await this.prisma.transportBooking.findMany({
          where: this.scope(u, scopePermission),
          orderBy: { createdAt: "desc" },
          take: 500,
        }),
      };
    }

    return {
      bookings: await this.prisma.transportBooking.findMany({
        where: { userId: u.id },
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
    };
  }
  @Post() async create(@Req() req: any, @Body() b: any) {
    const u = req.user,
      action = String(b.action || "book");
    if (action === "book") {
      const pickupLocation = String(b.pickupLocation || "").trim(),
        dropoffLocation = String(b.dropoffLocation || "").trim();
      const pickupAt = new Date(b.pickupAt);
      const passengerCount = Number(b.passengerCount || 1);
      if (
        !pickupLocation ||
        !dropoffLocation ||
        Number.isNaN(pickupAt.getTime()) ||
        !Number.isInteger(passengerCount) ||
        passengerCount < 1 ||
        passengerCount > 50
      )
        throw new BadRequestException(
          "Provide valid transport booking details.",
        );
      const service = b.serviceId
        ? await this.prisma.transportService.findUnique({
            where: { id: String(b.serviceId) },
          })
        : null;
      const organizationId = String(
        b.organizationId || service?.organizationId || "",
      );
      const org = await this.prisma.organization.findFirst({
        where: { id: organizationId, status: "approved" },
      });
      if (!org)
        throw new BadRequestException(
          "Select an approved transport organization.",
        );
      const booking = await this.prisma.transportBooking.create({
        data: {
          userId: u.id,
          organizationId,
          tourismBookingId: b.tourismBookingId || null,
          serviceId: service?.id || null,
          bookingMode: b.bookingMode === "shared" ? "shared" : "private",
          pickupLocation,
          dropoffLocation,
          pickupAt,
          returnAt: b.returnAt ? new Date(b.returnAt) : null,
          passengerCount,
          luggageCount: Number(b.luggageCount || 0),
          driverRequired: b.driverRequired !== false,
          guideRequired: b.guideRequired === true,
          tripPurpose: String(b.tripPurpose || "").slice(0, 250) || null,
          specialRequests:
            String(b.specialRequests || "").slice(0, 2000) || null,
          status: "pending",
          paymentStatus: "unpaid",
        },
      });
      return { message: "Transport booking submitted.", booking };
    }
    // Authorization is checked separately for each management action below.
    const organizationId = String(b.organizationId || u.organizationId || "");
    if (
      [
        "create_vehicle",
        "vehicle",
        "create_driver",
        "driver",
        "create_service",
        "service",
      ].includes(action)
    ) {
      if (!this.can(u, "transport:manage", "vehicles:manage")) {
        throw new ForbiddenException();
      }

      if (!organizationId)
        throw new BadRequestException(
          "Assign this transport resource to an approved organization.",
        );
      if (
        !this.canAccessOrganization(
          u,
          organizationId,
          "transport:manage",
          "vehicles:manage",
        )
      ) {
        throw new ForbiddenException(
          "You cannot create resources for an organization you do not manage.",
        );
      }
      const approved = await this.prisma.organization.findFirst({
        where: { id: organizationId, status: "approved" },
        select: { id: true },
      });
      if (!approved)
        throw new BadRequestException(
          "Transport resources can only belong to an approved organization.",
        );
    }
    if (action === "create_vehicle" || action === "vehicle") {
      const vehicle = await this.prisma.vehicle.create({
        data: {
          organizationId,
          plateNumber: String(b.plateNumber || ""),
          name: String(b.name || b.plateNumber || "Vehicle"),
          category: String(b.category || "standard"),
          make: b.make || null,
          model: b.model || null,
          passengerCapacity: Number(b.passengerCapacity || b.capacity || 4),
          status: "available",
        },
      });
      return { vehicle };
    }
    if (action === "create_driver" || action === "driver") {
      const driver = await this.prisma.driverProfile.create({
        data: {
          organizationId,
          fullName: String(b.fullName || ""),
          licenseReference: String(b.licenseReference || ""),
          licenseCategory: String(b.licenseCategory || ""),
          licenseExpiresAt: b.licenseExpiresAt
            ? new Date(b.licenseExpiresAt)
            : new Date("2099-12-31"),
          phone: b.phone || null,
          employmentStatus: "active",
        },
      });
      return { driver };
    }
    if (action === "create_service" || action === "service") {
      const service = await this.prisma.transportService.create({
        data: {
          organizationId,
          name: String(b.name || ""),
          serviceType: String(b.serviceType || "private"),
          basePriceETB: Number(b.basePriceETB || 0),
          bookingMode: b.bookingMode === "shared" ? "shared" : "private",
          description: b.description || null,
          active: true,
        },
      });
      return { service };
    }
    if (action === "create_maintenance" || action === "maintenance") {
      if (!this.can(u, "transport:manage")) {
        throw new ForbiddenException();
      }

      const vehicle = await this.prisma.vehicle.findUnique({
        where: { id: String(b.vehicleId || "") },
      });

      if (!vehicle) {
        throw new NotFoundException("Vehicle not found in your organization.");
      }

      if (
        !this.canAccessOrganization(
          u,
          vehicle.organizationId,
          "transport:manage",
        )
      ) {
        throw new ForbiddenException(
          "You cannot manage vehicles in this organization.",
        );
      }
      const maintenance = await this.prisma.vehicleMaintenance.create({
        data: {
          vehicleId: String(b.vehicleId),
          maintenanceType: String(b.maintenanceType || "service"),
          description: String(b.description || ""),
          serviceDate: new Date(b.serviceDate || b.scheduledAt),
          blockedFrom: b.blockedFrom ? new Date(b.blockedFrom) : undefined,
          blockedUntil: b.blockedUntil ? new Date(b.blockedUntil) : undefined,
          status: "scheduled",
          costETB: b.costETB ? Number(b.costETB) : null,
        },
      });
      return { maintenance };
    }
    if (action === "assign_trip" || action === "assignment") {
      const canAssignTrip = isAdministrator(u)
        ? this.can(u, "transport:manage")
        : (
            hasLegacyPermission(u, "assigned_trips:manage") ||
            hasLegacyPermission(u, "transport:manage")
          );

      if (!canAssignTrip) {
        throw new ForbiddenException();
      }
      const booking = await this.prisma.transportBooking.findUnique({
        where: { id: String(b.transportBookingId || "") },
      });
      const vehicle = await this.prisma.vehicle.findUnique({
        where: { id: String(b.vehicleId || "") },
      });
      const driver = await this.prisma.driverProfile.findUnique({
        where: { id: String(b.driverId || "") },
      });
      const departureAt = new Date(b.departureAt),
        expectedArrivalAt = new Date(b.expectedArrivalAt);
      if (!booking || !vehicle || !driver)
        throw new NotFoundException("Booking, vehicle or driver not found.");
      if (booking.status !== "confirmed" || booking.paymentStatus !== "paid")
        throw new BadRequestException(
          "Transport booking must be confirmed and paid before assignment.",
        );
      const canManageBookingOrganization = isAdministrator(u)
        ? (
            u.role === "super_admin" ||
            (
              u.role === "admin" &&
              this.can(u, "transport:manage")
            ) ||
            (
              u.role === "organization_admin" &&
              this.can(u, "transport:manage") &&
              isOrganizationOwner(u, booking.organizationId)
            )
          )
        : (
            (
              hasLegacyPermission(u, "transport:manage") ||
              hasLegacyPermission(u, "assigned_trips:manage")
            ) &&
            u.organizationId === booking.organizationId
          );

      if (
        !canManageBookingOrganization ||
        vehicle.organizationId !== booking.organizationId ||
        driver.organizationId !== booking.organizationId
      ) {
        throw new ForbiddenException(
          "Booking, vehicle and driver must belong to an organization you manage.",
        );
      }
      if (
        Number.isNaN(departureAt.getTime()) ||
        Number.isNaN(expectedArrivalAt.getTime()) ||
        expectedArrivalAt <= departureAt ||
        driver.licenseExpiresAt <= departureAt ||
        driver.employmentStatus !== "active" ||
        !["available", "reserved", "in_use"].includes(vehicle.status) ||
        vehicle.passengerCapacity < booking.passengerCount
      )
        throw new BadRequestException(
          "The vehicle, driver or schedule is not eligible for this assignment.",
        );
      const guideId = b.guideStaffProfileId
        ? String(b.guideStaffProfileId)
        : null;
      const guide = guideId
        ? await this.prisma.staffProfile.findUnique({
            where: { id: guideId },
            include: { user: { select: { role: true } } },
          })
        : null;
      if (booking.guideRequired && !guideId)
        throw new BadRequestException(
          "This transport request requires an assigned tour guide.",
        );
      if (
        guideId &&
        (!guide ||
          guide.organizationId !== booking.organizationId ||
          guide.employmentStatus !== "active" ||
          guide.employmentVerificationStatus !== "approved" ||
          guide.user.role !== "tour_guide")
      )
        throw new BadRequestException(
          "The selected guide is inactive, unverified or outside the organization.",
        );
      const assignment = await this.prisma.$transaction(async (tx) => {
        const overlap = {
          departureAt: { lt: expectedArrivalAt },
          expectedArrivalAt: { gt: departureAt },
          status: { in: ["assigned", "in_progress"] },
        };
        const [vc, dc, gc, mc] = await Promise.all([
          tx.tripAssignment.findFirst({
            where: { vehicleId: vehicle.id, ...overlap },
          }),
          tx.tripAssignment.findFirst({
            where: { driverId: driver.id, ...overlap },
          }),
          guideId
            ? tx.tripAssignment.findFirst({
                where: { guideStaffProfileId: guideId, ...overlap },
              })
            : Promise.resolve(null),
          tx.vehicleMaintenance.findFirst({
            where: {
              vehicleId: vehicle.id,
              status: { in: ["scheduled", "in_progress"] },
              blockedFrom: { lt: expectedArrivalAt },
              OR: [
                { blockedUntil: null },
                { blockedUntil: { gt: departureAt } },
              ],
            },
          }),
        ]);
        if (vc || dc || gc)
          throw new BadRequestException(
            "Vehicle, driver or guide already has an overlapping assignment.",
          );
        if (mc)
          throw new BadRequestException(
            "Vehicle is blocked for maintenance during this trip.",
          );
        const row = await tx.tripAssignment.create({
          data: {
            transportBookingId: booking.id,
            vehicleId: vehicle.id,
            driverId: driver.id,
            departureAt,
            expectedArrivalAt,
            guideStaffProfileId: guideId,
            status: "assigned",
          },
        });
        await tx.transportBooking.update({
          where: { id: booking.id },
          data: { vehicleId: vehicle.id, status: "assigned" },
        });
        await tx.vehicle.update({
          where: { id: vehicle.id },
          data: { status: "reserved" },
        });
        return row;
      });
      return { assignment };
    }
    throw new BadRequestException("Unsupported transport action.");
  }
  @Patch() async update(@Req() req: any, @Body() b: any) {
    const u = req.user,
      action = String(b.action || "");
    if (action === "quote") {
      if (!this.can(u, "transport:manage")) {
        throw new ForbiddenException();
      }

      const id = String(b.transportBookingId || b.bookingId || "");
      const price = Number(b.quotedPriceETB);
      if (!Number.isFinite(price) || price <= 0)
        throw new BadRequestException("Invalid quote.");
      const current = await this.prisma.transportBooking.findUnique({
        where: { id },
      });
      if (!current) throw new NotFoundException("Transport booking not found.");
      if (
        !this.canAccessOrganization(
          u,
          current.organizationId,
          "transport:manage",
        )
      ) {
        throw new ForbiddenException();
      }
      if (!["pending", "quoted"].includes(current.status))
        throw new BadRequestException(
          "Only pending or quoted requests can be quoted.",
        );
      const booking = await this.prisma.transportBooking.update({
        where: { id },
        data: {
          quotedPriceETB: price,
          status: "quoted",
          ...(b.quoteBreakdown && typeof b.quoteBreakdown === "object"
            ? { quoteBreakdown: b.quoteBreakdown }
            : {}),
        },
      });
      return { booking };
    }
    if (action === "maintenance_status") {
      if (!this.can(u, "transport:manage")) {
        throw new ForbiddenException();
      }

      const id = String(b.maintenanceId || "");
      const current = await this.prisma.vehicleMaintenance.findUnique({
        where: { id },
        include: { vehicle: true },
      });
      if (!current) throw new NotFoundException();
      if (
        !this.canAccessOrganization(
          u,
          current.vehicle.organizationId,
          "transport:manage",
        )
      ) {
        throw new ForbiddenException();
      }
      const status = String(b.status || "");
      if (
        !["scheduled", "in_progress", "completed", "cancelled"].includes(status)
      )
        throw new BadRequestException("Invalid maintenance status.");
      const maintenance = await this.prisma.vehicleMaintenance.update({
        where: { id },
        data: {
          status,
          ...(Number.isInteger(Number(b.mileage))
            ? { mileage: Number(b.mileage) }
            : {}),
          ...(b.costETB !== undefined ? { costETB: Number(b.costETB) } : {}),
          ...(typeof b.notes === "string"
            ? { notes: b.notes.slice(0, 2000) }
            : {}),
          ...(b.nextServiceAt
            ? { nextServiceAt: new Date(b.nextServiceAt) }
            : {}),
        },
      });
      return { maintenance };
    }
    if (!action || action === "assignment_status") {
      const canUpdateAssignment = isAdministrator(u)
        ? this.can(u, "transport:manage")
        : (
            hasLegacyPermission(u, "transport:manage") ||
            hasLegacyPermission(u, "assigned_trips:update")
          );

      if (!canUpdateAssignment) {
        throw new ForbiddenException();
      }
      const assignment = await this.prisma.tripAssignment.findUnique({
        where: { id: String(b.assignmentId) },
        include: { booking: true, guideStaffProfile: true },
      });
      if (!assignment) throw new NotFoundException();
      if (
        u.role === "tour_guide" &&
        assignment.guideStaffProfile?.userId !== u.id
      )
        throw new ForbiddenException();
      if (
        !this.canAccessOrganization(
          u,
          assignment.booking.organizationId,
          "transport:manage",
          "assigned_trips:update",
        )
      ) {
        throw new ForbiddenException();
      }
      const status = String(b.status || "");
      if (!["in_progress", "completed", "cancelled"].includes(status))
        throw new BadRequestException("Invalid assignment status.");
      if (
        (status === "in_progress" && assignment.status !== "assigned") ||
        (status === "completed" && assignment.status !== "in_progress") ||
        (status === "cancelled" &&
          !["assigned", "in_progress"].includes(assignment.status))
      )
        throw new BadRequestException(
          "This assignment status transition is not allowed.",
        );
      const updated = await this.prisma.$transaction(async (tx) => {
        const row = await tx.tripAssignment.update({
          where: { id: assignment.id },
          data: {
            status,
            actualDepartureAt:
              status === "in_progress" ? new Date() : undefined,
            actualArrivalAt: status === "completed" ? new Date() : undefined,
            operationalNotes:
              typeof b.operationalNotes === "string"
                ? b.operationalNotes.slice(0, 2000)
                : undefined,
          },
        });
        await tx.transportBooking.update({
          where: { id: assignment.transportBookingId },
          data: {
            status:
              status === "completed"
                ? "completed"
                : status === "cancelled"
                  ? "confirmed"
                  : "in_progress",
          },
        });
        await tx.vehicle.update({
          where: { id: assignment.vehicleId },
          data: {
            status:
              status === "completed" || status === "cancelled"
                ? "available"
                : "in_use",
          },
        });
        return row;
      });
      return { assignment: updated };
    }
    if (action === "booking") {
      if (!this.can(u, "transport:manage")) {
        throw new ForbiddenException();
      }

      const booking = await this.prisma.transportBooking.findUnique({
        where: { id: String(b.bookingId || "") },
      });
      if (!booking) throw new NotFoundException();
      if (
        !this.canAccessOrganization(
          u,
          booking.organizationId,
          "transport:manage",
        )
      ) {
        throw new ForbiddenException();
      }
      const data: any = {};
      if (
        typeof b.status === "string" &&
        [
          "pending",
          "quoted",
          "confirmed",
          "rejected",
          "cancelled",
          "completed",
        ].includes(b.status)
      )
        data.status = b.status;
      if (typeof b.specialRequests === "string")
        data.specialRequests = b.specialRequests.slice(0, 2000);
      return {
        booking: await this.prisma.transportBooking.update({
          where: { id: booking.id },
          data,
        }),
      };
    }
    throw new BadRequestException("Unsupported transport update.");
  }
}

@Controller("transport/payments")
@UseGuards(AuthGuard)
export class TransportPaymentsController {
  constructor(private prisma: PrismaService) {}
  @Get() async list(@Req() req: any) {
    const user = req.user;

    if (isAdministrator(user)) {
      if (!hasAdminPermission(user, "payments:read")) {
        throw new ForbiddenException();
      }
    } else if (!hasLegacyPermission(user, "payments:read")) {
      throw new ForbiddenException();
    }

    let where: any = {};

    if (user.role === "organization_admin") {
      const ownedIds = Array.isArray(user.ownedOrganizationIds)
        ? user.ownedOrganizationIds
        : [];

      where = {
        transportBooking: {
          organizationId: {
            in: ownedIds.length ? ownedIds : ["__none__"],
          },
        },
      };
    } else if (user.role === "admin") {
      where = {};
    } else if (user.role !== "super_admin") {
      where = {
        transportBooking: {
          organizationId: user.organizationId || "__none__",
        },
      };
    }
    return {
      payments: await this.prisma.transportPayment.findMany({
        where,
        include: {
          transportBooking: {
            select: {
              id: true,
              pickupLocation: true,
              dropoffLocation: true,
              status: true,
              organizationId: true,
            },
          },
          recipient: {
            select: { id: true, name: true, type: true, organizationId: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 300,
      }),
    };
  }
  @Post() async create(@Req() req: any, @Body() b: any) {
    const transportBookingId = String(b.transportBookingId || "").trim(),
      recipientId = String(b.recipientId || "").trim(),
      method = String(b.method || ""),
      reference = String(b.reference || "").trim();
    if (
      !transportBookingId ||
      !recipientId ||
      !["telebirr", "bank_transfer"].includes(method) ||
      reference.length < 4 ||
      reference.length > 120
    )
      throw new BadRequestException(
        "Provide the transport booking, receiving account, payment method and valid transaction reference.",
      );
    const [booking, recipient] = await Promise.all([
      this.prisma.transportBooking.findUnique({
        where: { id: transportBookingId },
      }),
      this.prisma.paymentRecipient.findFirst({
        where: {
          id: recipientId,
          isActive: true,
          isVerified: true,
          verificationStatus: "verified",
          organization: { status: "approved" },
        },
      }),
    ]);
    if (!booking || booking.userId !== req.user.id)
      throw new NotFoundException(
        "Transport booking not found for your account.",
      );
    if (
      !["quoted", "confirmed"].includes(booking.status) ||
      !booking.quotedPriceETB ||
      Number(booking.quotedPriceETB) <= 0
    )
      throw new ConflictException(
        "A staff-approved transport quote is required before payment.",
      );
    if (
      !recipient ||
      !booking.organizationId ||
      recipient.organizationId !== booking.organizationId
    )
      throw new ConflictException(
        "The receiving account must belong to the approved organization responsible for this transport booking.",
      );
    if (
      await this.prisma.transportPayment.findFirst({
        where: { transportBookingId, status: "pending" },
      })
    )
      throw new ConflictException(
        "A transport payment is already awaiting verification.",
      );
    const payment = await this.prisma.transportPayment.create({
      data: {
        transportBookingId,
        recipientId,
        userId: req.user.id,
        method,
        amountETB: booking.quotedPriceETB,
        reference,
        status: "pending",
      },
    });
    await this.prisma.auditLog.create({
      data: {
        actorUserId: req.user.id,
        action: "transport.payment_submitted",
        entityType: "TransportPayment",
        entityId: payment.id,
        details: {
          transportBookingId,
          recipientId,
          amountETB: Number(booking.quotedPriceETB),
        },
      },
    });
    return {
      message:
        "Transport payment submitted and is awaiting independent verification. The booking is not yet paid.",
      payment,
    };
  }
  @Patch() async review(@Req() req: any, @Body() b: any) {
    const decision = String(b.decision || b.status || ""),
      id = String(b.id || b.paymentId || ""),
      reason = String(b.reason || "").trim(),
      verificationReference = String(b.verificationReference || "").trim();
    if (
      !id ||
      !["verified", "rejected"].includes(decision) ||
      reason.length < 3 ||
      (decision === "verified" && verificationReference.length < 3)
    )
      throw new BadRequestException(
        "Provide a valid decision, reason and independently checked reference when verifying.",
      );
    const reviewPermission =
      decision === "verified" ? "payments:verify" : "payments:reject";

    const canReview = isAdministrator(req.user)
      ? hasAdminPermission(req.user, reviewPermission)
      : hasLegacyPermission(req.user, reviewPermission);

    if (!canReview) {
      throw new ForbiddenException();
    }
    const current = await this.prisma.transportPayment.findUnique({
      where: { id },
      include: { transportBooking: true, recipient: true },
    });
    if (!current) throw new NotFoundException("Transport payment not found.");
    if (current.status !== "pending")
      throw new ConflictException("This payment has already been reviewed.");
    const bookingOrganizationId =
      current.transportBooking.organizationId;

    const canAccessPaymentOrganization =
      req.user.role === "super_admin"
        ? true
        : req.user.role === "admin"
          ? hasAdminPermission(req.user, reviewPermission)
          : req.user.role === "organization_admin"
            ? isOrganizationOwner(req.user, bookingOrganizationId)
            : (
                hasLegacyPermission(req.user, reviewPermission) &&
                req.user.organizationId === bookingOrganizationId
              );

    if (!canAccessPaymentOrganization) {
      throw new ForbiddenException(
        "You cannot review another organization payment.",
      );
    }
    if (
      decision === "verified" &&
      (current.recipient.verificationStatus !== "verified" ||
        !current.recipient.isVerified ||
        !current.recipient.isActive)
    )
      throw new ConflictException(
        "The receiving account is no longer verified and active.",
      );
    const payment = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.transportPayment.update({
        where: { id },
        data: {
          status: decision,
          verifiedBy: req.user.id,
          verifiedAt: new Date(),
          verificationReference:
            decision === "verified" ? verificationReference : null,
          decisionReason: reason,
        },
      });
      if (decision === "verified")
        await tx.transportBooking.update({
          where: { id: current.transportBookingId },
          data: { paymentStatus: "paid", status: "confirmed" },
        });
      else
        await tx.transportBooking.update({
          where: { id: current.transportBookingId },
          data: { paymentStatus: "rejected" },
        });
      await tx.auditLog.create({
        data: {
          actorUserId: req.user.id,
          action: `transport.payment_${decision}`,
          entityType: "TransportPayment",
          entityId: id,
          details: {
            transportBookingId: current.transportBookingId,
            reason,
            verificationReference:
              decision === "verified" ? verificationReference : null,
          },
        },
      });
      return updated;
    });
    return { payment };
  }
}
