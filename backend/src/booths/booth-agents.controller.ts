import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { BoothAgentsService } from './booth-agents.service';
import { CreateBoothAgentDto } from './dto/create-booth-agent.dto';
import { UpdateBoothAgentDto } from './dto/update-booth-agent.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';

@Controller('booth-agents')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class BoothAgentsController {
  constructor(private readonly boothAgentsService: BoothAgentsService) {}

  @Get()
  findAll(
    @Query('search') search?: string,
    @Query('unionId') unionId?: string,
    @Query('panchayatId') panchayatId?: string,
    @Query('villageId') villageId?: string,
    @Query('limit') limit?: string,
  ) {
    return this.boothAgentsService.findAll({
      search,
      unionId,
      panchayatId,
      villageId,
      limit,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.boothAgentsService.findOne(id);
  }

  @Post()
  @RequirePermissions('booths:write')
  create(@Body() dto: CreateBoothAgentDto) {
    return this.boothAgentsService.create(dto);
  }

  @Patch(':id')
  @RequirePermissions('booths:write')
  update(@Param('id') id: string, @Body() dto: UpdateBoothAgentDto) {
    return this.boothAgentsService.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions('booths:write')
  remove(@Param('id') id: string) {
    return this.boothAgentsService.remove(id);
  }
}
