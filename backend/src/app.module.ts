import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { LocalizationInterceptor } from './i18n/localization/localization.interceptor';
import { KilaiScopeMaskingInterceptor } from './auth/interceptors/kilai-scope-masking.interceptor';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { CadreModule } from './cadre/cadre.module';
import { KilaisModule } from './kilais/kilais.module';
import { UnionsModule } from './unions/unions.module';
import { BoothsModule } from './booths/booths.module';
import { DistrictModule } from './district/district.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { StorageModule } from './storage/storage.module';
import { UploadModule } from './upload/upload.module';
import { I18nModule } from './i18n/i18n.module';
import { WingsModule } from './wings/wings.module';
import { RolesModule } from './roles/roles.module';
import { PanchayatsModule } from './panchayats/panchayats.module';
import { VillagesModule } from './villages/villages.module';
import { ElectionsModule } from './elections/elections.module';
import { ReportsModule } from './reports/reports.module';
import { JourneyModule } from './journey/journey.module';

@Module({
  imports: [
    AuthModule,
    PrismaModule,
    CadreModule,
    KilaisModule,
    UnionsModule,
    BoothsModule,
    DistrictModule,
    DashboardModule,
    StorageModule,
    UploadModule,
    I18nModule,
    WingsModule,
    RolesModule,
    PanchayatsModule,
    VillagesModule,
    ElectionsModule,
    ReportsModule,
    JourneyModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_INTERCEPTOR,
      useClass: LocalizationInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: KilaiScopeMaskingInterceptor,
    },
  ],
})
export class AppModule {}
