import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { DestinationsController } from './destinations/destinations.controller';
import { BookingsController } from './bookings/bookings.controller';
import { OrganizationsController, OrganizationRelationshipsController } from './organizations/organizations.controller';
import { PaymentsController } from './payments/payments.controller';
import { TransportController, TransportPaymentsController } from './transport/transport.controller';
import { AccommodationsController } from './accommodations/accommodations.controller';
import { FavoritesController } from './favorites/favorites.controller';
import { NotificationsController } from './notifications/notifications.controller';
import { AdminController } from './admin/admin.controller';
import { BackupService } from './admin/backup.service';
@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]), PrismaModule, AuthModule],
  providers: [BackupService],
  controllers: [DestinationsController, BookingsController, OrganizationsController, OrganizationRelationshipsController, PaymentsController, TransportController, TransportPaymentsController, AccommodationsController, FavoritesController, NotificationsController, AdminController],
})
export class AppModule {}
