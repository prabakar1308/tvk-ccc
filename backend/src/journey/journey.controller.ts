import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  ForbiddenException,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JourneyService } from './journey.service';
import {
  CreateJourneyEventDto,
  JourneyFilterDto,
  UpdateJourneyEventDto,
  UpdateJourneyStatusDto,
  UpsertYearConfigDto,
} from './dto/journey.dto';

@ApiTags('Journey')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('journey')
export class JourneyController {
  constructor(private readonly journeyService: JourneyService) {}

  private assertSuperAdmin(req: any) {
    if (req.user?.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only Super Admin can manage journey records');
    }
  }

  @Get()
  @ApiOperation({ summary: 'List journey events filtered by year, category, search, or status' })
  findAll(@Req() req: any, @Query() filter: JourneyFilterDto) {
    return this.journeyService.findAll(filter, req.user);
  }

  @Get('years')
  @ApiOperation({ summary: 'Get year-wise summary statistics, upcoming flags, and highlights' })
  getYearsSummary(@Req() req: any) {
    return this.journeyService.getYearsSummary(req.user);
  }

  @Get('importable-activities')
  @ApiOperation({ summary: 'List recent PartyActivity records for Super Admin promotion to Journey' })
  getImportableActivities(@Req() req: any) {
    this.assertSuperAdmin(req);
    return this.journeyService.getImportableActivities();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single journey event details' })
  findOne(@Req() req: any, @Param('id') id: string) {
    return this.journeyService.findOne(id, req.user);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new journey event (Super Admin only)' })
  create(@Req() req: any, @Body() dto: CreateJourneyEventDto) {
    this.assertSuperAdmin(req);
    return this.journeyService.create(dto, req.user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an existing journey event (Super Admin only)' })
  update(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateJourneyEventDto) {
    this.assertSuperAdmin(req);
    return this.journeyService.update(id, dto, req.user);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Publish, unpublish, or archive a journey event (Super Admin only)' })
  updateStatus(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateJourneyStatusDto,
  ) {
    this.assertSuperAdmin(req);
    return this.journeyService.updateStatus(id, dto.status, req.user);
  }

  @Put('years/:year')
  @ApiOperation({ summary: 'Update yearly highlights and upcoming status (Super Admin only)' })
  upsertYearConfig(
    @Req() req: any,
    @Param('year', ParseIntPipe) year: number,
    @Body() dto: UpsertYearConfigDto,
  ) {
    this.assertSuperAdmin(req);
    return this.journeyService.upsertYearConfig(year, dto, req.user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a journey event (Super Admin only)' })
  remove(@Req() req: any, @Param('id') id: string) {
    this.assertSuperAdmin(req);
    return this.journeyService.remove(id);
  }
}
