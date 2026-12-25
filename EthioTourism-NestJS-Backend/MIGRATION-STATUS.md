# Migration status

The Next.js API has been moved into a standalone NestJS module/controller structure for the core application flows. The original Prisma schema and migration files are retained.

## Core flows ported

- Existing scrypt password verification and HMAC session cookie compatibility (requires reusing the exact original SESSION_SECRET)
- Customer registration/login/logout/current-user
- Public destination visibility and staff/admin destination management
- Booking creation with server-side destination pricing, transport rate estimate, owner scoping, organization-scoped staff access and feedback
- Organization applications and administrator review; organization relationship requests/reviews
- Payment request creation with 5% service fee and pending-only verification state; refund request/review basics
- Transport booking requests and management resources; transport payment submissions/review
- Accommodation listing, management, room types, availability, reservations and basic review actions
- Favorites, notifications and administrator overview/user/permission operations

## Not yet full parity / production blockers

- Staff creation, employment-evidence upload/review, and all specialized admin actions are not fully migrated.
- Payment-recipient onboarding and verification evidence workflows need full port and independent reviewer safeguards.
- Accommodation payment submission and the full inventory-overlap/availability validation need completion.
- Transport trip scheduling, assignment conflict detection, detailed quotes, vehicle/driver availability and all payment reconciliation cases need completion.
- Email verification delivery, password reset, backup snapshot/restore provider and FAIDA ID workflows need complete provider integration.
- Run integration tests against a non-production copy of the PostgreSQL database, and test all frontend journeys before cutover.

Do not remove or overwrite the original Next.js API source until the parity checklist is complete.
