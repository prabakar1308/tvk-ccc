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
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { UnionsService } from './unions.service';
import { CreateUnionDto } from './dto/create-union.dto';
import { UpdateUnionDto } from './dto/update-union.dto';

@ApiTags('Unions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('unions')
export class UnionsController {
  constructor(private readonly unionsService: UnionsService) {}

  @Post()
  @RequirePermissions('unions:write')
  create(@Body() createUnionDto: CreateUnionDto) {
    return this.unionsService.create(createUnionDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all Unions' })
  findAll() {
    return this.unionsService.findAll();
  }

  @Get('areas')
  @ApiOperation({ summary: 'Get all master covered areas with Tamil translations' })
  getMasterAreas() {
    return this.unionsService.getMasterAreas();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.unionsService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions('unions:write')
  update(@Param('id') id: string, @Body() updateUnionDto: UpdateUnionDto) {
    return this.unionsService.update(id, updateUnionDto);
  }

  @Delete(':id')
  @RequirePermissions('unions:delete')
  remove(@Param('id') id: string) {
    return this.unionsService.remove(id);
  }
}
