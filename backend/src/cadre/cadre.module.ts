import { Module } from '@nestjs/common';
import { CadreService } from './cadre.service';
import { CadreController } from './cadre.controller';
import { I18nModule } from '../i18n/i18n.module';

@Module({
  imports: [I18nModule],
  providers: [CadreService],
  controllers: [CadreController],
})
export class CadreModule {}
