import {
  Body,
  Controller,
  Get,
  Post,
  Patch,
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
import { hasAdminPermission, hasLegacyPermission, isAdministrator, isOrganizationOwner } from "../common/permissions";
import { AuthService, SESSION_COOKIE } from "../auth/auth.service";
@Controller("accommodations")
export class AccommodationsController {
  constructor(
    private prisma: PrismaService,
    private auth: AuthService,
  ) {}

  private can(user: any, permission: string): boolean {
    return isAdministrator(user)
      ? hasAdminPermission(user, permission)
      : hasLegacyPermission(user, permission);
  }

  private canAccessOrganization(user: any, organizationId: string | null | undefined, permission: string): boolean {
    if (!organizationId) return false;
    if (user.role === "super_admin") return true;
    if (user.role === "admin") return hasAdminPermission(user, permission);
    if (user.role === "organization_admin") {
      return hasAdminPermission(user, permission) && isOrganizationOwner(user, organizationId);
    }
    return hasLegacyPermission(user, permission) && user.organizationId === organizationId;
  }

  private organizationScope(user: any, permission: string): any {
    if (user.role === "super_admin") return {};
    if (user.role === "admin") {
      return hasAdminPermission(user, permission) ? {} : { organizationId: "__none__" };
    }
    if (user.role === "organization_admin") {
      const ids = Array.isArray(user.ownedOrganizationIds) ? user.ownedOrganizationIds : [];
      return { organizationId: { in: ids.length ? ids : ["__none__"] } };
    }
    return { organizationId: user.organizationId || "__none__" };
  }

  @Get() async list(@Req() req: any, @Query() q: any) {
    const resource = String(q.resource || "listings"),
      u = await this.auth.getCurrentUser(req.cookies?.[SESSION_COOKIE]);
    if (resource !== "listings" && !u)
      throw new ForbiddenException("Sign in to view this resource.");
    if (resource === "manage") {
      if (
        !this.can(u, "accommodation:read") &&
        !this.can(u, "accommodation:manage")
      )
        throw new ForbiddenException();
      const where =
        u.role === "super_admin" ||
        (u.role === "admin" && (hasAdminPermission(u, "accommodation:read") || hasAdminPermission(u, "accommodation:manage")))
          ? {}
          : u.role === "organization_admin"
            ? { organizationId: { in: u.ownedOrganizationIds?.length ? u.ownedOrganizationIds : ["__none__"] } }
            : { organizationId: u.organizationId || "__none__" };
      const [accommodations, organizations] = await Promise.all([
        this.prisma.accommodation.findMany({
          where,
          include: {
            organization: { select: { id: true, name: true, type: true } },
            roomTypes: { orderBy: { name: "asc" } },
          },
          orderBy: [{ status: "asc" }, { name: "asc" }],
          take: 200,
        }),
        this.prisma.organization.findMany({
          where:
            u.role === "super_admin" ||
            (u.role === "admin" && (hasAdminPermission(u, "accommodation:read") || hasAdminPermission(u, "accommodation:manage")))
              ? { status: "approved" }
              : u.role === "organization_admin"
                ? { id: { in: u.ownedOrganizationIds?.length ? u.ownedOrganizationIds : ["__none__"] }, status: "approved" }
                : { id: u.organizationId || "__none__", status: "approved" },
          select: { id: true, name: true, type: true },
        }),
      ]);
      return { accommodations, organizations };
    }
    if (resource === "payments") {
      if (!this.can(u, "payments:read")) throw new ForbiddenException();
      const payments = await this.prisma.accommodationPayment.findMany({
        where:
          this.organizationScope(u, "payments:read").organizationId === undefined
            ? {}
            : {
                accommodationBooking: {
                  roomType: {
                    accommodation: {
                      organizationId: this.organizationScope(u, "payments:read").organizationId,
                    },
                  },
                },
              },
        include: {
          accommodationBooking: {
            include: {
              roomType: {
                include: {
                  accommodation: {
                    select: { id: true, name: true, organizationId: true },
                  },
                },
              },
            },
          },
          recipient: { select: { id: true, name: true, type: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 200,
      });
      return { payments };
    }
    if (resource === "reservations") {
      const reservations = await this.prisma.accommodationBooking.findMany({
        where: this.can(u, "accommodation:read")
          ? (() => {
              const scope = this.organizationScope(u, "accommodation:read");
              return scope.organizationId === undefined
                ? {}
                : { roomType: { accommodation: { organizationId: scope.organizationId } } };
            })()
          : { userId: u.id },
        include: {
          roomType: { include: { accommodation: true } },
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 200,
      });
      return { reservations };
    }
    const accommodations = await this.prisma.accommodation.findMany({
      where: { status: "active", organization: { status: "approved" } },
      include: {
        organization: { select: { id: true, name: true, type: true } },
        roomTypes: {
          where: { active: true },
          include: { availability: { where: { date: { gte: new Date() } } } },
        },
      },
      orderBy: [{ region: "asc" }, { name: "asc" }],
      take: 100,
    });
    return { accommodations };
  }
  @Post() @UseGuards(AuthGuard) async create(@Req() req: any, @Body() b: any) {
    const u = req.user,
      action = String(b.action || "");
    if (action === "create_accommodation") {
      if (!this.can(u, "accommodation:manage"))
        throw new ForbiddenException();
      const organizationId = String(b.organizationId || u.organizationId || "");
      if (!this.canAccessOrganization(u, organizationId, "accommodation:manage"))
        throw new ForbiddenException("You cannot manage accommodations for this organization.");
      const org = await this.prisma.organization.findFirst({
        where: { id: organizationId, status: "approved" },
      });
      if (!org)
        throw new ConflictException(
          "Accommodation must belong to an approved organization.",
        );
      const name = String(b.name || "").trim(),
        region = String(b.region || "").trim();
      if (name.length < 2 || !region)
        throw new BadRequestException("Provide a valid name and region.");
      const type = String(
        b.type || (org.type === "monastery" ? "monastery_guesthouse" : "hotel"),
      );
      if (
        org.type === "monastery" &&
        ![
          "monastery_guesthouse",
          "pilgrim_dormitory",
          "church_guesthouse",
          "retreat_house",
          "clergy_guesthouse",
        ].includes(type)
      )
        throw new BadRequestException("Invalid monastery lodging type.");
      if (
        org.type !== "monastery" &&
        !["hotel", "lodge", "guesthouse", "resort", "camp"].includes(type)
      )
        throw new BadRequestException("Invalid accommodation type.");
      const accommodation = await this.prisma.accommodation.create({
        data: {
          organizationId,
          name,
          region,
          type,
          institutionName: b.institutionName || null,
          institutionKind: b.institutionKind || null,
          description: b.description || null,
          locality: b.locality || null,
          address: b.address || null,
          phone: b.phone || null,
          email: b.email || null,
          guestEligibility: b.guestEligibility || "all_visitors",
          genderPolicy: b.genderPolicy || "any",
          requiresPriorApproval: Boolean(b.requiresPriorApproval),
          mealsProvided: Boolean(b.mealsProvided),
          mealNotes: b.mealNotes || null,
          prayerSpaceAvailable: Boolean(b.prayerSpaceAvailable),
          quietHours: b.quietHours || null,
          visitorGuidelines: b.visitorGuidelines || null,
          checkInInstructions: b.checkInInstructions || null,
          status: "pending",
        },
      });
      return { accommodation };
    }
    if (action === "create_room_type") {
      if (!this.can(u, "accommodation:manage"))
        throw new ForbiddenException();
      const accommodation = await this.prisma.accommodation.findUnique({
        where: { id: String(b.accommodationId || "") },
      });
      if (!accommodation || !this.canAccessOrganization(u, accommodation.organizationId, "accommodation:manage"))
        throw new NotFoundException();
      const roomType = await this.prisma.roomType.create({
        data: {
          accommodationId: accommodation.id,
          name: String(b.name || ""),
          description: b.description || null,
          maxGuests: Number(b.maxGuests || 2),
          totalRooms: Number(b.totalRooms || 1),
          pricePerNightETB: Number(b.pricePerNightETB),
          active: true,
        },
      });
      return { roomType };
    }
    if (action === "set_availability") {
      if (!this.can(u, "accommodation:manage"))
        throw new ForbiddenException();
      const roomType = await this.prisma.roomType.findUnique({
        where: { id: String(b.roomTypeId || "") },
        include: { accommodation: true },
      });
      if (!roomType || !this.canAccessOrganization(u, roomType.accommodation.organizationId, "accommodation:manage"))
        throw new NotFoundException();
      const date = new Date(`${b.date}T00:00:00.000Z`),
        availableRooms = Number(b.availableRooms),
        price = b.pricePerNightETB == null ? null : Number(b.pricePerNightETB);
      if (
        Number.isNaN(date.getTime()) ||
        !Number.isInteger(availableRooms) ||
        availableRooms < 0 ||
        availableRooms > roomType.totalRooms ||
        (price !== null && (!Number.isFinite(price) || price <= 0))
      )
        throw new BadRequestException(
          "Provide a valid date, room count and optional nightly price.",
        );
      const reserved = await this.prisma.accommodationBooking.aggregate({
        where: {
          roomTypeId: roomType.id,
          checkIn: { lte: date },
          checkOut: { gt: date },
          status: { in: ["pending", "confirmed"] },
        },
        _sum: { rooms: true },
      });
      const committed = Number(reserved._sum.rooms || 0);
      if (availableRooms + committed > roomType.totalRooms)
        throw new ConflictException(
          `Available inventory cannot exceed ${Math.max(0, roomType.totalRooms - committed)} rooms because ${committed} rooms are already reserved.`,
        );
      const availability = await this.prisma.roomAvailability.upsert({
        where: { roomTypeId_date: { roomTypeId: roomType.id, date } },
        create: {
          roomTypeId: roomType.id,
          date,
          availableRooms,
          pricePerNightETB: price,
          closed: b.closed === true,
        },
        update: {
          availableRooms,
          pricePerNightETB: price,
          closed: b.closed === true,
        },
      });
      return { availability };
    }
    if (action === "submit_payment") {
      if (
        !this.can(u, "own_payments:submit") &&
        !this.can(u, "payments:create")
      )
        throw new ForbiddenException("Payment submission permission required.");
      const reservationId = String(b.reservationId || ""),
        recipientId = String(b.recipientId || ""),
        method = String(b.method || ""),
        reference = String(b.reference || "").trim();
      if (
        !reservationId ||
        !recipientId ||
        !["telebirr", "bank_transfer"].includes(method) ||
        reference.length < 4 ||
        reference.length > 100
      )
        throw new BadRequestException(
          "Provide a reservation, verified receiving account, payment method and transaction reference.",
        );
      const reservation = await this.prisma.accommodationBooking.findFirst({
        where: { id: reservationId, userId: u.id },
        include: { roomType: { include: { accommodation: true } } },
      });
      if (
        !reservation ||
        reservation.status !== "pending" ||
        ["paid", "pending"].includes(reservation.paymentStatus)
      )
        throw new ConflictException(
          "Reservation is unavailable for a new payment request.",
        );
      if (["pending", "rejected"].includes(reservation.approvalStatus))
        throw new ConflictException(
          reservation.approvalStatus === "pending"
            ? "This lodging must approve your stay before payment."
            : "This lodging request was not approved.",
        );
      const recipient = await this.prisma.paymentRecipient.findFirst({
        where: {
          id: recipientId,
          organizationId: reservation.roomType.accommodation.organizationId,
          isActive: true,
          isVerified: true,
          verificationStatus: "verified",
          organization: { status: "approved" },
        },
      });
      if (!recipient)
        throw new ConflictException(
          "Choose a verified receiving account belonging to this approved accommodation organization.",
        );
      const payment = await this.prisma.accommodationPayment.create({
        data: {
          accommodationBookingId: reservation.id,
          recipientId,
          userId: u.id,
          method,
          reference,
          amountETB: reservation.amountETB,
          status: "pending",
        },
      });
      await this.prisma.accommodationBooking.update({
        where: { id: reservation.id },
        data: { paymentStatus: "pending" },
      });
      return {
        payment: {
          id: payment.id,
          status: payment.status,
          amountETB: payment.amountETB,
          method: payment.method,
        },
      };
    }
    if (action === "reserve") {
      if (
        !this.can(u, "own_bookings:create") &&
        !this.can(u, "bookings:create")
      )
        throw new ForbiddenException("Booking permission required.");
      const roomTypeId = String(b.roomTypeId || ""),
        checkIn = new Date(`${b.checkIn}T00:00:00.000Z`),
        checkOut = new Date(`${b.checkOut}T00:00:00.000Z`),
        guests = Number(b.guests ?? 1),
        rooms = Number(b.rooms ?? 1),
        today = new Date();
      today.setUTCHours(0, 0, 0, 0);
      if (
        !roomTypeId ||
        Number.isNaN(checkIn.getTime()) ||
        Number.isNaN(checkOut.getTime()) ||
        checkOut <= checkIn ||
        checkIn < today ||
        (checkOut.getTime() - checkIn.getTime()) / 86400000 > 60 ||
        !Number.isInteger(guests) ||
        guests < 1 ||
        !Number.isInteger(rooms) ||
        rooms < 1 ||
        rooms > 20
      )
        throw new BadRequestException(
          "Provide valid future check-in/out dates, guests and room count.",
        );
      const bookingId = typeof b.bookingId === "string" ? b.bookingId : null;
      if (bookingId) {
        const parent = await this.prisma.booking.findFirst({
          where: {
            id: bookingId,
            userId: u.id,
            status: { notIn: ["cancelled", "completed"] },
          },
          select: { id: true },
        });
        if (!parent)
          throw new NotFoundException(
            "Linked tourism booking not found or unavailable.",
          );
      }
      const nights = Math.round(
          (checkOut.getTime() - checkIn.getTime()) / 86400000,
        ),
        dates = Array.from(
          { length: nights },
          (_, i) => new Date(checkIn.getTime() + i * 86400000),
        );
      const reservation = await this.prisma.$transaction(
        async (tx) => {
          const room = await tx.roomType.findUnique({
            where: { id: roomTypeId },
            include: { accommodation: true },
          });
          if (!room || !room.active || room.accommodation.status !== "active")
            throw new ConflictException("Room type unavailable.");
          if (guests > room.maxGuests * rooms)
            throw new BadRequestException(
              "Guest count exceeds the selected room capacity.",
            );
          const rows = await tx.roomAvailability.findMany({
            where: { roomTypeId, date: { in: dates }, closed: false },
          });
          if (
            rows.length !== nights ||
            rows.some((row) => row.availableRooms < rooms)
          )
            throw new ConflictException(
              "The selected room type has no availability for every night requested.",
            );
          const amount =
            rows.reduce(
              (sum, row) =>
                sum + Number(row.pricePerNightETB ?? room.pricePerNightETB),
              0,
            ) * rooms;
          for (const date of dates) {
            const changed = await tx.roomAvailability.updateMany({
              where: {
                roomTypeId,
                date,
                closed: false,
                availableRooms: { gte: rooms },
              },
              data: { availableRooms: { decrement: rooms } },
            });
            if (changed.count !== 1)
              throw new ConflictException(
                "Room inventory changed during reservation. Refresh availability and try again.",
              );
          }
          const purpose = String(b.visitPurpose || "tourism"),
            eligible = room.accommodation.guestEligibility;
          if (
            eligible === "pilgrims" &&
            !["pilgrimage", "worship"].includes(purpose)
          )
            throw new ConflictException(
              "Choose a visit purpose that matches this church or monastery lodging policy.",
            );
          if (eligible === "clergy" && purpose !== "clergy_visit")
            throw new ConflictException(
              "This accommodation is reserved for clergy visits.",
            );
          if (eligible === "monastics" && purpose !== "clergy_visit")
            throw new ConflictException(
              "This accommodation is reserved for monastics.",
            );
          const restricted =
            eligible !== "all_visitors" ||
            room.accommodation.genderPolicy !== "any" ||
            room.accommodation.requiresPriorApproval;
          return tx.accommodationBooking.create({
            data: {
              userId: u.id,
              roomTypeId,
              bookingId,
              checkIn,
              checkOut,
              guests,
              rooms,
              amountETB: amount,
              visitPurpose: purpose,
              approvalStatus: restricted ? "pending" : "not_required",
              status: "pending",
              paymentStatus: "unpaid",
            },
            include: { roomType: { include: { accommodation: true } } },
          });
        },
        { isolationLevel: "Serializable" },
      );
      return { message: "Accommodation reservation submitted.", reservation };
    }
    throw new BadRequestException("Unsupported accommodation action.");
  }
  @Patch() @UseGuards(AuthGuard) async update(@Req() req: any, @Body() b: any) {
    const u = req.user,
      action = String(b.action || ""),
      reason = String(b.reason || "").trim();
    if (action === "review_reservation") {
      if (!this.can(u, "accommodation:manage"))
        throw new ForbiddenException();
      const id = String(b.reservationId || ""),
        decision = String(b.decision || "");
      if (
        !id ||
        !["approved", "rejected"].includes(decision) ||
        reason.length < 3
      )
        throw new BadRequestException(
          "Provide a reservation, approval decision and reason.",
        );
      const current = await this.prisma.accommodationBooking.findUnique({
        where: { id },
        include: { roomType: { include: { accommodation: true } } },
      });
      if (!current) throw new NotFoundException("Reservation not found.");
      if (!this.canAccessOrganization(u, current.roomType.accommodation.organizationId, "accommodation:manage"))
        throw new ForbiddenException(
          "Reservation is outside your organization.",
        );
      if (
        current.approvalStatus !== "pending" ||
        current.status !== "pending" ||
        current.paymentStatus !== "unpaid"
      )
        throw new ConflictException(
          "This reservation is no longer awaiting approval.",
        );
      const reservation = await this.prisma.$transaction(async (tx) => {
        if (decision === "rejected") {
          const nights = Math.round(
            (current.checkOut.getTime() - current.checkIn.getTime()) / 86400000,
          );
          for (let i = 0; i < nights; i++) {
            const date = new Date(current.checkIn.getTime() + i * 86400000);
            await tx.roomAvailability.updateMany({
              where: { roomTypeId: current.roomTypeId, date },
              data: { availableRooms: { increment: current.rooms } },
            });
          }
        }
        return tx.accommodationBooking.update({
          where: { id },
          data:
            decision === "approved"
              ? {
                  approvalStatus: "approved",
                  approvalReason: reason,
                  approvedBy: u.id,
                  approvedAt: new Date(),
                }
              : {
                  approvalStatus: "rejected",
                  approvalReason: reason,
                  approvedBy: u.id,
                  approvedAt: new Date(),
                  status: "cancelled",
                  cancellationReason: reason,
                },
        });
      });
      await this.prisma.auditLog.create({
        data: {
          actorUserId: u.id,
          action: `accommodation.reservation.${decision}`,
          entityType: "AccommodationBooking",
          entityId: id,
          details: { reason },
        },
      });
      return { reservation };
    }
    if (action === "review_payment") {
      const id = String(b.paymentId || ""),
        decision = String(b.decision || "");
      const permitted =
        decision === "verified"
          ? this.can(u, "payments:verify")
          : decision === "rejected"
            ? this.can(u, "payments:reject")
            : false;
      if (
        !id ||
        !["verified", "rejected"].includes(decision) ||
        reason.length < 3 ||
        !permitted
      )
        throw new ForbiddenException(
          "Payment review permission, payment, decision and reason are required.",
        );
      const current = await this.prisma.accommodationPayment.findUnique({
        where: { id },
        include: {
          accommodationBooking: {
            include: { roomType: { include: { accommodation: true } } },
          },
        },
      });
      if (!current) throw new NotFoundException("Payment not found.");
      if (!this.canAccessOrganization(u, current.accommodationBooking.roomType.accommodation.organizationId, decision === "verified" ? "payments:verify" : "payments:reject"))
        throw new ForbiddenException("Payment is outside your organization.");
      if (current.status !== "pending")
        throw new ConflictException("This payment has already been reviewed.");
      if (current.accommodationBooking.status !== "pending")
        throw new ConflictException("The reservation is closed.");
      const verificationReference = String(
        b.verificationReference || "",
      ).trim();
      const payment = await this.prisma.$transaction(async (tx) => {
        const updated = await tx.accommodationPayment.update({
          where: { id },
          data: {
            status: decision,
            verifiedBy: u.id,
            verifiedAt: new Date(),
            decisionReason: reason,
            verificationReference: verificationReference.slice(0, 120) || null,
          },
        });
        await tx.accommodationBooking.update({
          where: { id: current.accommodationBookingId },
          data:
            decision === "verified"
              ? { paymentStatus: "paid", status: "confirmed" }
              : { paymentStatus: "rejected" },
        });
        await tx.auditLog.create({
          data: {
            actorUserId: u.id,
            action: `accommodation.payment.${decision}`,
            entityType: "AccommodationPayment",
            entityId: id,
            details: { reservationId: current.accommodationBookingId, reason },
          },
        });
        return updated;
      });
      return { payment };
    }
    if (action === "review_accommodation") {
      if (!this.can(u, "accommodation:manage"))
        throw new ForbiddenException("Accommodation management permission required.");
      const id = String(b.accommodationId || ""),
        decision = String(b.decision || "");
      if (
        !id ||
        !["active", "suspended", "rejected"].includes(decision) ||
        reason.length < 3
      )
        throw new BadRequestException(
          "Provide an accommodation, decision and review reason.",
        );
      const existing = await this.prisma.accommodation.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException("Accommodation not found.");
      if (!this.canAccessOrganization(u, existing.organizationId, "accommodation:manage"))
        throw new ForbiddenException("Accommodation is outside your organization.");
      const accommodation = await this.prisma.accommodation.update({
        where: { id },
        data: { status: decision },
      });
      await this.prisma.auditLog.create({
        data: {
          actorUserId: u.id,
          action: `accommodation.${decision}`,
          entityType: "Accommodation",
          entityId: id,
          details: { reason },
        },
      });
      return { accommodation };
    }
    const id = String(b.id || ""),
      status = String(b.status || "");
    if (
      !id ||
      !["confirmed", "cancelled", "completed"].includes(status) ||
      reason.length < 3
    )
      throw new BadRequestException(
        "Provide a reservation, valid status and reason.",
      );
    const current = await this.prisma.accommodationBooking.findUnique({
      where: { id },
      include: { roomType: { include: { accommodation: true } } },
    });
    if (!current) throw new NotFoundException("Reservation not found.");
    const manager = this.can(u, "accommodation:manage");
    if (!manager && current.userId !== u.id) throw new ForbiddenException();
    if (isAdministrator(u) && !manager) throw new ForbiddenException();
    if (
      manager &&
      !this.canAccessOrganization(u, current.roomType.accommodation.organizationId, "accommodation:manage")
    )
      throw new ForbiddenException();
    if (
      status === "confirmed" &&
      (!manager || current.paymentStatus !== "paid")
    )
      throw new ConflictException(
        "Verified payment is required before confirmation.",
      );
    if (
      status === "completed" &&
      (!manager ||
        current.status !== "confirmed" ||
        current.paymentStatus !== "paid")
    )
      throw new ConflictException(
        "Only paid confirmed reservations can be completed.",
      );
    if (
      status === "cancelled" &&
      current.status === "confirmed" &&
      current.paymentStatus === "paid"
    )
      throw new ConflictException(
        "A refund review is required before cancelling a paid reservation.",
      );
    const reservation = await this.prisma.$transaction(async (tx) => {
      if (status === "cancelled" && current.status === "pending") {
        const nights = Math.round(
          (current.checkOut.getTime() - current.checkIn.getTime()) / 86400000,
        );
        for (let i = 0; i < nights; i++) {
          const date = new Date(current.checkIn.getTime() + i * 86400000);
          await tx.roomAvailability.updateMany({
            where: { roomTypeId: current.roomTypeId, date },
            data: { availableRooms: { increment: current.rooms } },
          });
        }
      }
      return tx.accommodationBooking.update({
        where: { id },
        data: {
          status,
          cancellationReason: status === "cancelled" ? reason : undefined,
        },
      });
    });
    return { reservation };
  }
}
