import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";
import { AuthGuard } from "../auth/auth.guard";
import { hasPermission } from "../common/roles";
import { getOrganizationIdsForPermission, hasOrganizationRelationshipAccess } from "../common/organization-relationship-access";
import {
  hasAdminPermission,
  isAdministrator,
  isOrganizationOwner,
} from "../common/permissions";
const RATES: Record<string, number> = {
  none: 0,
  bus: 800,
  minibus: 1500,
  "private-car": 3500,
  "4x4": 5000,
  "domestic-flight": 6500,
};
const fmt = (b: any) =>
  b
    ? {
        ...(b.details && typeof b.details === "object"
          ? (b.details as any)
          : {}),
        ...b,
        amountETB: Number(b.amountETB),
      }
    : b;
@Controller("bookings")
@UseGuards(AuthGuard)
export class BookingsController {
  constructor(private prisma: PrismaService) {}
  @Post() async create(@Req() req: any, @Body() body: any) {
    const user = req.user;
    const ids: string[] = [
      ...new Set<string>(
        (Array.isArray(body.destinationIds)
          ? body.destinationIds
          : [body.destinationId]
        )
          .filter((id: unknown): id is string | number => Boolean(id))
          .map((id) => String(id)),
      ),
    ];
    const travelDate = String(body.travelDate || ""),
      returnDate = String(body.returnDate || "");
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Addis_Ababa",
    }).format(new Date());
    if (
      ids.length < 1 ||
      ids.length > 12 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(travelDate) ||
      travelDate < today ||
      (returnDate && returnDate < travelDate)
    )
      throw new BadRequestException("Please provide valid booking details.");
    const travelers = Number(body.travelers ?? 1),
      transportMode = String(body.transportMode || "");
    if (
      !Number.isSafeInteger(travelers) ||
      travelers < 1 ||
      travelers > 50 ||
      RATES[transportMode] === undefined
    )
      throw new BadRequestException(
        "Invalid traveler count or transportation option.",
      );
    const destinations = await this.prisma.destination.findMany({
      where: {
        id: { in: ids },
        publicationStatus: "published",
        archivedAt: null,
      },
    });
    if (destinations.length !== ids.length)
      throw new NotFoundException(
        "One or more selected destinations are unavailable.",
      );
    const prices = destinations.map((d) =>
      Number(d.admissionPriceETB ?? (d.data as any)?.price),
    );
    if (prices.some((p) => !Number.isFinite(p) || p <= 0))
      throw new BadRequestException(
        "A selected destination has no valid published base price.",
      );
    const subtotal = prices.reduce((a, b) => a + b, 0) * travelers,
      transportFee = RATES[transportMode] * travelers;
    const names = destinations.map((d) => d.name);
    const booking = await this.prisma.booking.create({
      data: {
        userId: user.id,
        organizationId: destinations[0].organizationId,
        destinationId: destinations[0].id,
        destinationIds: ids,
        travelDate,
        returnDate: returnDate || null,
        travelers,
        amountETB: Math.round((subtotal + transportFee) * 100) / 100,
        status: "pending",
        paymentStatus: "unpaid",
        itinerary:
          typeof body.itinerary === "string"
            ? body.itinerary.slice(0, 3000)
            : undefined,
        details: {
          name: String(body.name || user.name).slice(0, 100),
          email: String(body.email || user.email).slice(0, 254),
          phone: String(body.phone || "").slice(0, 40),
          destinationName: names.join(" â†’ "),
          destinationNames: names,
          message: String(body.message || "").slice(0, 1000),
          transportMode,
          destinationSubtotalETB: subtotal,
          transportFeeETB: transportFee,
          transportFeePerTravelerETB: RATES[transportMode],
          currency: "ETB",
        },
      },
    });
    await this.prisma.notification.createMany({
      data: [
        {
          userId: user.id,
          type: "booking_created",
          title: "Booking request received",
          message: `Your trip to ${names.join(", ")} on ${travelDate} is awaiting review.`,
          relatedId: booking.id,
        },
        {
          role: "staff_admin",
          type: "booking_created",
          title: "New booking request",
          message: `${user.name} requested ${names.join(", ")} for ${travelDate}; transport: ${transportMode}.`,
          relatedId: booking.id,
        },
      ],
    });
    return {
      message: "Booking request saved and awaiting review.",
      booking: fmt(booking),
    };
  }
  @Get() async list(@Req() req: any) {
    const u = req.user;
    let where: any = { userId: u.id };

    if (isAdministrator(u)) {
      if (hasAdminPermission(u, "bookings:read")) {
        where = u.role === "organization_admin"
          ? { organizationId: { in: u.ownedOrganizationIds || ["__none__"] } }
          : {};
      }
    } else if (hasPermission(u, "bookings:read")) {
      const organizationIds = await getOrganizationIdsForPermission(
        this.prisma,
        u,
        "bookings:read",
      );
      where = {
        organizationId: { in: organizationIds.length ? organizationIds : ["__none__"] },
      };
    }

    const bookings = await this.prisma.booking.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    return { bookings: bookings.map(fmt) };
  }
  @Get("feedback/list") async feedbackList(@Req() req: any) {
    const u = req.user;
    let where: any = { userId: u.id };

    if (isAdministrator(u)) {
      if (hasAdminPermission(u, "bookings:read")) {
        where = u.role === "organization_admin"
          ? { booking: { organizationId: { in: u.ownedOrganizationIds || ["__none__"] } } }
          : {};
      }
    } else if (hasPermission(u, "bookings:read")) {
      where = {
        booking: { organizationId: u.organizationId || "__none__" },
      };
    }

    return {
      feedback: await this.prisma.bookingFeedback.findMany({
        where,
        include: { booking: true },
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
    };
  }
  @Get(":id") async getOne(@Req() req: any, @Param("id") id: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw new NotFoundException("Booking not found.");
    const u = req.user;
    const own = booking.userId === u.id;
    let staff = false;

    if (isAdministrator(u)) {
      staff =
        hasAdminPermission(u, "bookings:read") &&
        (
          u.role !== "organization_admin" ||
          isOrganizationOwner(u, booking.organizationId)
        );
    } else {
      staff =
        hasPermission(u, "bookings:read") &&
        await hasOrganizationRelationshipAccess(
          this.prisma,
          u,
          booking.organizationId,
          "bookings:read",
        );
    }

    if (!own && !staff) throw new NotFoundException("Booking not found.");
    return { booking: fmt(booking) };
  }
  @Patch() async update(@Req() req: any, @Body() body: any) {
    const actor = req.user,
      bookingId = String(body.bookingId || ""),
      status = String(body.status || ""),
      reason = String(body.reason || "").trim();
    if (
      !bookingId ||
      !["pending", "approved", "cancelled", "completed"].includes(status)
    )
      throw new BadRequestException("Invalid booking update.");
    const required =
      status === "approved"
        ? "bookings:approve"
        : status === "cancelled"
          ? "bookings:cancel"
          : "bookings:update";
    if (isAdministrator(actor)) {
      if (!hasAdminPermission(actor, required)) {
        throw new ForbiddenException(
          `You do not have permission to perform this booking action (${required}).`,
        );
      }
    } else if (!hasPermission(actor, required)) {
      throw new ForbiddenException(
        `You do not have permission to perform this booking action (${required}).`,
      );
    }
    if (reason.length < 3)
      throw new BadRequestException(
        "Provide a reason for the booking status change.",
      );
    const existing = await this.prisma.booking.findUnique({
      where: { id: bookingId },
    });
    if (!existing) throw new NotFoundException("Booking not found.");
    if (actor.role === "organization_admin") {
      if (!isOrganizationOwner(actor, existing.organizationId)) {
        throw new ForbiddenException(
          "You cannot manage a booking outside your organization scope.",
        );
      }
    } else if (actor.role !== "admin" && actor.role !== "super_admin") {
      const orgAccess = await hasOrganizationRelationshipAccess(
        this.prisma,
        actor,
        existing.organizationId,
        required,
      );

      if (!orgAccess) {
        throw new ForbiddenException(
          "You cannot manage this booking. Your organization needs an approved relationship with the required permission scope.",
        );
      }
    }
    if (existing.status === status)
      throw new ConflictException(`This booking is already ${status}.`);
    let approvedTransportAlternative = false;
    if (status === "approved") {
      if (existing.paymentStatus !== "paid")
        throw new ConflictException(
          "Booking confirmation requires finance-verified payment.",
        );
      const details =
        existing.details &&
        typeof existing.details === "object" &&
        !Array.isArray(existing.details)
          ? (existing.details as any)
          : {};
      const transportMode =
        typeof details.transportMode === "string" ? details.transportMode : "";
      if (transportMode === "none") {
        const canApprove = isAdministrator(actor)
          ? hasAdminPermission(actor, "transport:manage")
          : actor.role === "transport_coordinator" &&
            hasPermission(actor, "transport:manage");
        if (!canApprove || body.approveTransportAlternative !== true)
          throw new ConflictException(
            "An administrator or authorized transport coordinator must explicitly approve and document the no-transport alternative.",
          );
        approvedTransportAlternative = true;
      } else {
        const transport = await this.prisma.transportBooking.findFirst({
          where: {
            tourismBookingId: bookingId,
            status: { in: ["assigned", "in_progress", "completed"] },
            assignments: {
              some: {
                status: { in: ["assigned", "in_progress", "completed"] },
              },
            },
          },
          select: { id: true },
        });
        if (!transport)
          throw new ConflictException(
            "Booking confirmation requires a confirmed transport assignment.",
          );
      }
    }
    if (existing.status === "cancelled" || existing.status === "completed")
      throw new ConflictException(
        "This booking is closed and cannot be changed.",
      );
    if (
      existing.status === "pending" &&
      !["approved", "cancelled"].includes(status)
    )
      throw new ConflictException(
        "A pending booking can only be approved or cancelled.",
      );
    if (
      existing.status === "approved" &&
      !["cancelled", "completed"].includes(status)
    )
      throw new ConflictException(
        "An approved booking can only be cancelled or completed.",
      );
    if (status === "completed" && existing.paymentStatus !== "paid")
      throw new ConflictException(
        "This booking cannot be completed until payment has been verified.",
      );
    const updated = await this.prisma.$transaction(async (tx) => {
      const details =
        existing.details &&
        typeof existing.details === "object" &&
        !Array.isArray(existing.details)
          ? (existing.details as any)
          : {};
      const nextDetails = approvedTransportAlternative
        ? {
            ...details,
            transportAlternativeApproved: true,
            transportAlternativeApprovalReason: reason,
            transportAlternativeApprovedBy: String(actor.id),
            transportAlternativeApprovedAt: new Date().toISOString(),
          }
        : details;
      const row = await tx.booking.update({
        where: { id: bookingId },
        data: { status, details: nextDetails },
      });
      await tx.bookingStatusHistory.create({
        data: {
          bookingId,
          actorUserId: String(actor.id),
          previousStatus: existing.status,
          newStatus: status,
          reason,
        },
      });
      await tx.notification.create({
        data: {
          userId: row.userId,
          type: "booking_status",
          title: "Booking status updated",
          message: `Your booking for ${details.destinationName || "your trip"} is now ${status}.`,
          relatedId: row.id,
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: actor.id,
          action: `booking.${status}`,
          entityType: "Booking",
          entityId: row.id,
          details: { reason },
        },
      });
      return row;
    });
    return { message: "Booking status updated.", booking: fmt(updated) };
  }


  @Post("feedback") async feedback(@Req() req: any, @Body() body: any) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: String(body.bookingId || "") },
    });
    if (!booking || booking.userId !== req.user.id)
      throw new NotFoundException("Booking not found.");
    const rating = Number(body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5)
      throw new BadRequestException("Rating must be between 1 and 5.");
    return {
      feedback: await this.prisma.bookingFeedback.upsert({
        where: { bookingId: booking.id },
        create: {
          bookingId: booking.id,
          userId: req.user.id,
          rating,
          comment: String(body.comment || "").slice(0, 1500),
        },
        update: { rating, comment: String(body.comment || "").slice(0, 1500) },
      }),
    };
  }
}


