import { Module } from '@nestjs/common';
import { BoothsService } from './booths.service';
import { BoothsController } from './booths.controller';
import { BoothAgentsService } from './booth-agents.service';
import { BoothAgentsController } from './booth-agents.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { I18nModule } from '../i18n/i18n.module';

@Module({
  imports: [PrismaModule, I18nModule],
  controllers: [BoothsController, BoothAgentsController],
  providers: [BoothsService, BoothAgentsService],
  exports: [BoothsService, BoothAgentsService],
})
export class BoothsModule {}
