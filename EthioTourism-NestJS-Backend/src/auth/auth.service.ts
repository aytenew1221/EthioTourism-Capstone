import {
  ConflictException,
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from "@nestjs/common";
import {
  createHmac,
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { PrismaService } from "../prisma/prisma.service";
import { STAFF_ROLES } from "../common/roles";
import { ADMIN_ROLES } from "../common/permissions";
import { MailService } from "../mail/mail.service";

const scrypt = promisify(scryptCallback);
export const SESSION_COOKIE = "ethio_tourism_session";
export const SESSION_SECONDS = 60 * 60 * 8;
const VERIFICATION_SECONDS = 30 * 60;
const ALLOWED_ROLES = [
  "customer",
  "staff",
  "reception",
  "admin",
  "super_admin",
  "organization_admin",
  "tourism_operator",
  "monastery",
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

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private mail: MailService,
  ) {}

  private secret() {
    const value = process.env.SESSION_SECRET || "";
    if (Buffer.byteLength(value) < 32) {
      throw new Error("SESSION_SECRET must contain at least 32 bytes.");
    }
    return value;
  }

  async hashPassword(password: string) {
    if (
      typeof password !== "string" ||
      password.length < 1 ||
      password.length > 1024
    ) {
      throw new BadRequestException("Invalid password.");
    }
    const salt = randomBytes(16).toString("hex");
    const key = (await scrypt(password, salt, 64)) as Buffer;
    return `scrypt:${salt}:${key.toString("hex")}`;
  }

  async verifyPassword(password: string, stored: string) {
    try {
      if (
        typeof password !== "string" ||
        password.length > 1024 ||
        typeof stored !== "string" ||
        stored.length > 256
      )
        return false;
      const [algorithm, salt, saved] = stored.split(":");
      if (
        algorithm !== "scrypt" ||
        !/^[a-f0-9]{32}$/i.test(salt || "") ||
        !/^[a-f0-9]{128}$/i.test(saved || "")
      )
        return false;
      const actual = Buffer.from((await scrypt(password, salt, 64)) as Buffer);
      const expected = Buffer.from(saved, "hex");
      return (
        actual.length === expected.length && timingSafeEqual(actual, expected)
      );
    } catch {
      return false;
    }
  }

  createToken(user: any) {
    const now = Math.floor(Date.now() / 1000);
    const payload = {
      sub: String(user.id),
      role: user.role,
      sv: Number(user.sessionVersion || 0),
      iat: now,
      exp: now + SESSION_SECONDS,
      nonce: randomBytes(16).toString("hex"),
    };
    const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const signature = createHmac("sha256", this.secret())
      .update(encoded)
      .digest("base64url");
    return `${encoded}.${signature}`;
  }

  private decodeToken(token?: string) {
    try {
      if (!token || token.length > 4096) return null;
      const [encoded, signature, extra] = token.split(".");
      if (!encoded || !signature || extra) return null;
      const expected = Buffer.from(
        createHmac("sha256", this.secret()).update(encoded).digest("base64url"),
      );
      const supplied = Buffer.from(signature);
      if (
        expected.length !== supplied.length ||
        !timingSafeEqual(expected, supplied)
      )
        return null;
      const payload = JSON.parse(
        Buffer.from(encoded, "base64url").toString("utf8"),
      );
      const now = Math.floor(Date.now() / 1000);
      if (
        typeof payload.sub !== "string" ||
        !payload.sub ||
        !ALLOWED_ROLES.includes(payload.role) ||
        !Number.isInteger(payload.iat) ||
        !Number.isInteger(payload.exp) ||
        payload.exp <= now ||
        payload.iat > now ||
        payload.exp <= payload.iat ||
        payload.exp - payload.iat > SESSION_SECONDS ||
        !/^[a-f0-9]{32}$/i.test(payload.nonce) ||
        (payload.sv !== undefined &&
          (!Number.isInteger(payload.sv) || payload.sv < 0))
      )
        return null;
      payload.sv = payload.sv ?? 0;
      return payload;
    } catch {
      return null;
    }
  }

  async getPasswordChangeUser(token?: string) {
    const session = this.decodeToken(token);
    if (!session) return null;
    const user = await this.prisma.user.findUnique({
      where: { id: session.sub },
      include: { staffProfile: true },
    });
    if (
      !user ||
      !user.isActive ||
      user.deletedAt !== null ||
      user.role !== session.role ||
      Number(user.sessionVersion || 0) !== Number(session.sv || 0) ||
      !STAFF_ROLES.includes(user.role)
    )
      return null;
    const profile = user.staffProfile;
    if (user.role !== "staff" && user.role !== "reception" && !profile)
      return null;
    if (
      profile &&
      (profile.employmentStatus.toLowerCase() === "inactive" ||
        profile.employmentVerificationStatus.toLowerCase() === "rejected")
    )
      return null;
    return {
      ...user,
      employmentVerificationStatus:
        profile?.employmentVerificationStatus || "approved",
      employmentReviewReason: profile?.employmentReviewReason || null,
    };
  }

  async getCurrentUser(token?: string) {
    const session = this.decodeToken(token);
    if (!session) return null;

    const user = await this.prisma.user.findUnique({
      where: { id: session.sub },
      include: {
        permissionGrants: {
          select: { resource: true, action: true, granted: true },
        },
        adminPermissionGrants: {
          select: { resource: true, action: true, granted: true },
        },
        ownedOrganizations: {
          select: {
            id: true,
            name: true,
            status: true,
            organizationUnitId: true,
          },
        },
        staffProfile: {
          select: {
            employmentStatus: true,
            employmentVerificationStatus: true,
            organizationId: true,
            organizationUnitId: true,
          },
        },
      },
    });

    if (
      !user ||
      user.isActive === false ||
      user.deletedAt != null ||
      user.role !== session.role ||
      Number(user.sessionVersion || 0) !== Number(session.sv || 0) ||
      user.mustChangePassword
    ) {
      return null;
    }

    if (
      STAFF_ROLES.includes(user.role) &&
      user.role !== "staff" &&
      user.role !== "reception"
    ) {
      if (
        !user.staffProfile ||
        user.staffProfile.employmentStatus.toLowerCase() !== "active" ||
        user.staffProfile.employmentVerificationStatus.toLowerCase() !==
          "approved"
      ) {
        return null;
      }
    }

    if (
      user.staffProfile &&
      STAFF_ROLES.includes(user.role) &&
      (user.staffProfile.employmentStatus.toLowerCase() !== "active" ||
        user.staffProfile.employmentVerificationStatus.toLowerCase() !==
          "approved")
    ) {
      return null;
    }

    const { passwordHash, emailVerificationTokenHash, ...safe } = user as any;

    const ownedOrganizations = user.ownedOrganizations || [];
    const ownedOrganizationIds = ownedOrganizations.map(
      (organization) => organization.id,
    );

    const organizationId =
      user.staffProfile?.organizationId ||
      (user.role === "organization_admin"
        ? ownedOrganizationIds[0] || null
        : null);

    const organizationUnitId =
      user.staffProfile?.organizationUnitId ||
      (user.role === "organization_admin"
        ? ownedOrganizations[0]?.organizationUnitId
        : null) ||
      user.organizationUnitId ||
      null;

    return {
      ...safe,
      organizationId,
      organizationUnitId,
      ownedOrganizations,
      ownedOrganizationIds,
    };
  }
  private createVerificationToken() {
    const token = randomBytes(32).toString("hex");
    return {
      token,
      tokenHash: createHash("sha256").update(token).digest("hex"),
      expiresAt: new Date(Date.now() + VERIFICATION_SECONDS * 1000),
    };
  }

  async register(body: any) {
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const organizationUnitId =
      typeof body?.organizationUnitId === "string"
        ? body.organizationUnitId.trim()
        : "";

    if (
      name.length < 2 ||
      name.length > 80 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 254 ||
      password.length < 12 ||
      password.length > 1024 ||
      !["government-tourism", "orthodox-tewahedo"].includes(organizationUnitId)
    ) {
      throw new BadRequestException(
        "Enter a valid name and email. Passwords must contain at least 12 characters.",
      );
    }

    if (process.env.ADMIN_EMAIL?.trim().toLowerCase() === email) {
      throw new ConflictException(
        "This email cannot be registered as a customer account.",
      );
    }

    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new ConflictException(
        "An account with this email already exists. If it is not verified, request a new verification email.",
      );
    }

    const user = await this.prisma.user.create({
      data: {
        name,
        email,
        passwordHash: await this.hashPassword(password),
        role: "customer",
        organizationUnitId,
        emailVerifiedAt: new Date(),
      },
    });

    return {
      message: "Account created successfully. You can now sign in.",
      user: this.publicUser(user),
    };
  }

  async verifyEmail(token: string) {
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) {
      throw new BadRequestException("Verification link is invalid or expired.");
    }

    const tokenHash = createHash("sha256").update(token).digest("hex");
    const now = new Date();

    const user = await this.prisma.user.findFirst({
      where: {
        emailVerificationTokenHash: tokenHash,
        emailVerificationExpiresAt: { gt: now },
        emailVerifiedAt: null,
      },
      select: { id: true },
    });

    if (!user) {
      throw new BadRequestException("Verification link is invalid or expired.");
    }

    const result = await this.prisma.user.updateMany({
      where: {
        id: user.id,
        emailVerificationTokenHash: tokenHash,
        emailVerificationExpiresAt: { gt: now },
        emailVerifiedAt: null,
      },
      data: {
        emailVerifiedAt: now,
        emailVerificationTokenHash: null,
        emailVerificationExpiresAt: null,
      },
    });

    if (result.count !== 1) {
      throw new BadRequestException("Verification link is invalid or expired.");
    }

    return { message: "Email verified successfully. You can now sign in." };
  }

  async resendVerification(emailInput: string) {
    const email =
      typeof emailInput === "string" ? emailInput.trim().toLowerCase() : "";
    const genericMessage =
      "If an unverified customer account exists for this email, a verification link will be sent.";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return { message: genericMessage };
    }

    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user || user.role !== "customer" || user.emailVerifiedAt) {
      return { message: genericMessage };
    }

    const verification = this.createVerificationToken();

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerificationTokenHash: verification.tokenHash,
        emailVerificationExpiresAt: verification.expiresAt,
      },
    });

    try {
      await this.mail.sendVerificationEmail(
        user.email,
        user.name,
        verification.token,
      );
    } catch {
      // Keep the response generic to avoid revealing whether an account exists.
    }

    return { message: genericMessage };
  }

  async login(emailInput: string, password: string) {
    const email = (emailInput || "").trim().toLowerCase();
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !password ||
      password.length > 1024
    ) {
      throw new BadRequestException("Invalid email or password.");
    }

    let user = await this.prisma.user.findUnique({ where: { email } });

    if (
      process.env.ADMIN_EMAIL?.trim().toLowerCase() === email &&
      process.env.ADMIN_PASSWORD &&
      password === process.env.ADMIN_PASSWORD
    ) {
      if (!user) {
        user = await this.prisma.user.create({
          data: {
            name: "Site Administrator",
            email,
            passwordHash: await this.hashPassword(password),
            role: "super_admin",
            emailVerifiedAt: new Date(),
          },
        });
      }
      if (user.role !== "admin" && user.role !== "super_admin")
        throw new UnauthorizedException("Invalid email or password.");
    }

    if (
      !user ||
      user.isActive === false ||
      user.deletedAt != null ||
      !(await this.verifyPassword(password, user.passwordHash))
    ) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    const employment =
      !ADMIN_ROLES.includes(user.role as (typeof ADMIN_ROLES)[number]) &&
      user.role !== "customer"
        ? await this.prisma.staffProfile.findUnique({
            where: { userId: user.id },
            select: { employmentVerificationStatus: true },
          })
        : null;

    return {
      user: {
        ...this.publicUser(user),
        employmentVerificationStatus:
          employment?.employmentVerificationStatus || "approved",
      },
      token: this.createToken(user),
    };
  }

  publicUser(user: any) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      organizationUnitId: user.organizationUnitId,
      mustChangePassword: user.mustChangePassword,
      emailVerified: Boolean(user.emailVerifiedAt),
      favorites: user.favorites || [],
    };
  }
}
