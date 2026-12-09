import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { ElectionsService } from './elections.service';
import { CreateElectionDto } from './dto/create-election.dto';
import { UpdateElectionDto } from './dto/update-election.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';

@Controller('elections')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ElectionsController {
  constructor(private readonly electionsService: ElectionsService) {}

  @Get()
  findAll() {
    return this.electionsService.findAll();
  }

  @Get('current')
  findCurrent() {
    return this.electionsService.findCurrent();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.electionsService.findOne(id);
  }

  @Post()
  @RequirePermissions('settings:update')
  create(@Body() createElectionDto: CreateElectionDto) {
    return this.electionsService.create(createElectionDto);
  }

  @Patch(':id')
  @RequirePermissions('settings:update')
  update(
    @Param('id') id: string,
    @Body() updateElectionDto: UpdateElectionDto,
  ) {
    return this.electionsService.update(id, updateElectionDto);
  }

  @Post(':id/set-current')
  @RequirePermissions('settings:update')
  setCurrent(@Param('id') id: string) {
    return this.electionsService.setCurrent(id);
  }

  @Delete(':id')
  @RequirePermissions('settings:update')
  remove(@Param('id') id: string) {
    return this.electionsService.remove(id);
  }
}

