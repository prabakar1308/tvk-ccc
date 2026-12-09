import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { BoothsService } from './booths.service';
import { CreateBoothDto } from './dto/create-booth.dto';
import { UpdateBoothDto } from './dto/update-booth.dto';
import { CreateBoothElectionResultDto } from './dto/create-booth-election-result.dto';
import { BulkUpdateBoothDemographicsDto } from './dto/update-demographics.dto';
import { BulkUpdateBoothElectionResultsDto } from './dto/update-election-results.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';

@Controller('booths')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class BoothsController {
  constructor(private readonly boothsService: BoothsService) {}

  @Post()
  @RequirePermissions('booths:write')
  create(@Body() createBoothDto: CreateBoothDto) {
    return this.boothsService.create(createBoothDto);
  }

  @Post('bulk-demographics')
  @RequirePermissions('booths:write')
  updateDemographicsBulk(@Body() dto: BulkUpdateBoothDemographicsDto) {
    return this.boothsService.updateDemographicsBulk(dto);
  }

  @Post('bulk-election-results')
  @RequirePermissions('booths:write')
  updateElectionResultsBulk(@Body() dto: BulkUpdateBoothElectionResultsDto) {
    return this.boothsService.updateElectionResultsBulk(dto);
  }

  @Get()
  findAll(
    @Query('unionId') unionId?: string,
    @Query('panchayatId') panchayatId?: string,
    @Query('villageId') villageId?: string,
  ) {
    return this.boothsService.findAll(unionId, panchayatId, villageId);
  }

  @Get('areas')
  getDistinctAreas() {
    return this.boothsService.getDistinctAreas();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.boothsService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions('booths:write')
  update(@Param('id') id: string, @Body() updateBoothDto: UpdateBoothDto) {
    return this.boothsService.update(id, updateBoothDto);
  }

  @Delete(':id')
  @RequirePermissions('booths:delete')
  remove(@Param('id') id: string) {
    return this.boothsService.remove(id);
  }

  @Post(':id/election-results')
  @RequirePermissions('booths:write')
  addElectionResult(
    @Param('id') id: string,
    @Body() dto: CreateBoothElectionResultDto,
  ) {
    return this.boothsService.addElectionResult(id, dto);
  }

  @Patch(':id/election-results/:resultId')
  @RequirePermissions('booths:write')
  updateElectionResult(
    @Param('id') id: string,
    @Param('resultId') resultId: string,
    @Body() dto: Partial<CreateBoothElectionResultDto>,
  ) {
    return this.boothsService.updateElectionResult(id, resultId, dto);
  }

  @Delete(':id/election-results/:resultId')
  @RequirePermissions('booths:write')
  removeElectionResult(
    @Param('id') id: string,
    @Param('resultId') resultId: string,
  ) {
    return this.boothsService.removeElectionResult(id, resultId);
  }

  // --- Booth Agent Assignments per Election ---

  @Get(':id/elections/:electionId/agents')
  getElectionAgents(
    @Param('id') id: string,
    @Param('electionId') electionId: string,
  ) {
    return this.boothsService.getElectionAgents(id, electionId);
  }

  @Post(':id/elections/:electionId/agents')
  @RequirePermissions('booths:write')
  assignElectionAgents(
    @Param('id') id: string,
    @Param('electionId') electionId: string,
    @Body()
    body: {
      cadreIds?: string[];
      agents?: Array<{
        cadreId?: string;
        boothAgentId?: string;
        agentType?: 'CADRE' | 'BOOTH_AGENT';
        role?: string;
        blaFormUrl?: string | null;
        notes?: string;
      }>;
      role?: string;
    },
  ) {
    const list =
      body.agents !== undefined
        ? body.agents
        : body.cadreIds || [];
    return this.boothsService.assignElectionAgents(
      id,
      electionId,
      list,
      body.role,
    );
  }

  @Post(':id/elections/:electionId/agents/single')
  @RequirePermissions('booths:write')
  addElectionAgent(
    @Param('id') id: string,
    @Param('electionId') electionId: string,
    @Body()
    body: {
      cadreId?: string;
      boothAgentId?: string;
      role?: string;
      blaFormUrl?: string | null;
      notes?: string;
    },
  ) {
    return this.boothsService.addElectionAgent(
      id,
      electionId,
      { cadreId: body.cadreId, boothAgentId: body.boothAgentId },
      body.role,
      body.blaFormUrl,
      body.notes,
    );
  }

  @Patch(':id/elections/:electionId/agents/:agentId')
  @RequirePermissions('booths:write')
  updateElectionAgent(
    @Param('id') id: string,
    @Param('electionId') electionId: string,
    @Param('agentId') agentId: string,
    @Body()
    body: {
      role?: string;
      blaFormUrl?: string | null;
      notes?: string;
      newCadreId?: string;
      newBoothAgentId?: string;
    },
  ) {
    return this.boothsService.updateElectionAgent(
      id,
      electionId,
      agentId,
      body,
    );
  }

  @Delete(':id/elections/:electionId/agents/:agentId')
  @RequirePermissions('booths:write')
  removeElectionAgent(
    @Param('id') id: string,
    @Param('electionId') electionId: string,
    @Param('agentId') agentId: string,
  ) {
    return this.boothsService.removeElectionAgent(id, electionId, agentId);
  }
}
