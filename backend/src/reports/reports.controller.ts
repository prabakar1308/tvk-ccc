import {
  Controller,
  Get,
  Query,
  UseGuards,
  Req,
  Res,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ReportsService } from './reports.service';
import { ReportFilterDto } from './dto/report-filter.dto';
import type { Response } from 'express';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('hierarchy')
  @ApiOperation({ summary: 'Get organizational hierarchy tree for explorer' })
  getHierarchy(@Req() req: any, @Query() filter: ReportFilterDto) {
    return this.reportsService.getHierarchy(filter, req.user);
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Get consolidated scoped analytics for reports dashboard' })
  getAnalytics(@Req() req: any, @Query() filter: ReportFilterDto) {
    return this.reportsService.getAnalytics(filter, req.user);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get top 6 KPI summary metric cards' })
  getSummary(@Req() req: any, @Query() filter: ReportFilterDto) {
    return this.reportsService.getSummary(filter, req.user);
  }

  @Get('charts')
  @ApiOperation({ summary: 'Get graphical analytics datasets for charts' })
  getCharts(@Req() req: any, @Query() filter: ReportFilterDto) {
    return this.reportsService.getCharts(filter, req.user);
  }

  @Get('table')
  @ApiOperation({ summary: 'Get paginated tabular data for specified report tab' })
  getTable(@Req() req: any, @Query() filter: ReportFilterDto) {
    return this.reportsService.getTable(filter, req.user);
  }

  @Get('export')
  @ApiOperation({ summary: 'Export report data as Excel (.xlsx) or CSV' })
  async exportReport(
    @Req() req: any,
    @Query() filter: ReportFilterDto,
    @Query('format') format: 'xlsx' | 'csv' = 'xlsx',
    @Res() res: Response,
  ) {
    const fileBuffer = await this.reportsService.exportReport(filter, format, req.user);
    const tabName = filter.tab || 'report';
    const filename = `tvk_report_${tabName}_${Date.now()}.${format === 'csv' ? 'csv' : 'xlsx'}`;

    res.set({
      'Content-Type':
        format === 'csv'
          ? 'text/csv'
          : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': fileBuffer.length,
    });

    res.end(fileBuffer);
  }
}
