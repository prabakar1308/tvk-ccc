import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Req,
  ForbiddenException,
} from '@nestjs/common';
import { KilaisService } from './kilais.service';
import { CreateKilaiDto } from './dto/create-kilai.dto';
import { UpdateKilaiDto } from './dto/update-kilai.dto';
import { BulkUpdateKilaiCadresDto } from './dto/bulk-update-kilai-cadres.dto';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';

@ApiTags('Kilais')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('kilais')
export class KilaisController {
  constructor(private readonly kilaisService: KilaisService) {}

  private isKilaiScoped(user: any): boolean {
    return (
      user?.scopeLevel === 'KILAI' ||
      user?.role === 'KILAI_SECRETARY' ||
      user?.role === 'KILAI_LEADER'
    );
  }

  @Post()
  @RequirePermissions('kilais:write')
  @ApiOperation({ summary: 'Create a new Kilai' })
  create(@Req() req: any, @Body() createKilaiDto: CreateKilaiDto) {
    if (this.isKilaiScoped(req.user)) {
      throw new ForbiddenException('Kilai Secretary cannot create new Kilais');
    }
    if (req.user.role !== 'SUPER_ADMIN') {
      if (!req.user.unionId)
        throw new ForbiddenException('User is not assigned to a union');
      createKilaiDto.unionId = req.user.unionId;
    } else {
      // Super admin can provide unionId in dto, or header. If missing, throw error
      if (!createKilaiDto.unionId) {
        const headerUnionId = req.headers['x-active-union-id'];
        if (headerUnionId) createKilaiDto.unionId = headerUnionId as string;
        else
          throw new ForbiddenException('unionId is required for SUPER_ADMIN');
      }
    }
    return this.kilaisService.create(createKilaiDto);
  }

  @Post('bulk')
  @RequirePermissions('kilais:write')
  @ApiOperation({ summary: 'Create multiple Kilais' })
  createBulk(@Req() req: any, @Body() createKilaiDtos: CreateKilaiDto[]) {
    if (this.isKilaiScoped(req.user)) {
      throw new ForbiddenException('Kilai Secretary cannot bulk create Kilais');
    }
    if (req.user.role !== 'SUPER_ADMIN') {
      if (!req.user.unionId)
        throw new ForbiddenException('User is not assigned to a union');
      createKilaiDtos.forEach((dto) => (dto.unionId = req.user.unionId));
    } else {
      createKilaiDtos.forEach((dto) => {
        if (!dto.unionId) {
          const headerUnionId = req.headers['x-active-union-id'];
          if (headerUnionId) dto.unionId = headerUnionId as string;
          else
            throw new ForbiddenException('unionId is required for SUPER_ADMIN');
        }
      });
    }
    return this.kilaisService.createBulk(createKilaiDtos);
  }

  @Get()
  @ApiOperation({ summary: 'Get all Kilais' })
  @ApiQuery({ name: 'unionId', required: false, type: String })
  findAll(@Req() req: any, @Query('unionId') unionId?: string) {
    let targetUnionId = unionId;
    if (req.user.role !== 'SUPER_ADMIN') {
      if (req.user.scopeLevel === 'UNION' && req.user.unionId) {
        targetUnionId = req.user.unionId;
      }
    } else if (!targetUnionId) {
      const headerUnionId = req.headers['x-active-union-id'];
      if (headerUnionId) targetUnionId = headerUnionId as string;
    }
    return this.kilaisService.findAll(targetUnionId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get Kilai by ID' })
  findOne(@Param('id') id: string) {
    return this.kilaisService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions('kilais:write')
  @ApiOperation({ summary: 'Update Kilai by ID' })
  async update(
    @Req() req: any,
    @Param('id') id: string,
    @Body() updateKilaiDto: UpdateKilaiDto,
  ) {
    await this.kilaisService.assertKilaiWriteAccess(id, req.user);
    if (this.isKilaiScoped(req.user)) {
      delete updateKilaiDto.unionId;
    }
    return this.kilaisService.update(id, updateKilaiDto);
  }

  @Patch(':id/cadres/bulk-update')
  @RequirePermissions('cadres:write')
  @ApiOperation({ summary: 'Bulk update specific fields for cadres in a Kilai' })
  async bulkUpdateCadres(
    @Req() req: any,
    @Param('id') id: string,
    @Body() payload: BulkUpdateKilaiCadresDto,
  ) {
    await this.kilaisService.assertKilaiWriteAccess(id, req.user);
    return this.kilaisService.bulkUpdateCadres(id, payload);
  }

  @Delete(':id')
  @RequirePermissions('kilais:delete')
  @ApiOperation({ summary: 'Archive/Soft delete Kilai by ID' })
  async remove(@Req() req: any, @Param('id') id: string) {
    if (this.isKilaiScoped(req.user)) {
      throw new ForbiddenException('Kilai Secretary cannot delete a Kilai');
    }
    await this.kilaisService.assertKilaiWriteAccess(id, req.user);
    return this.kilaisService.remove(id);
  }

  @Post(':id/secretary-access')
  @ApiOperation({ summary: 'Grant Kilai Secretary dashboard access to a Kilai cadre (Super Admin only)' })
  grantSecretaryAccess(
    @Req() req: any,
    @Param('id') id: string,
    @Body('cadreId') cadreId: string,
  ) {
    if (req.user.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only Super Admin can grant Kilai Secretary access');
    }
    return this.kilaisService.grantSecretaryAccess(id, cadreId);
  }

  @Delete(':id/secretary-access/:cadreId')
  @ApiOperation({ summary: 'Revoke Kilai Secretary dashboard access from a Kilai cadre (Super Admin only)' })
  revokeSecretaryAccess(
    @Req() req: any,
    @Param('id') id: string,
    @Param('cadreId') cadreId: string,
  ) {
    if (req.user.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only Super Admin can revoke Kilai Secretary access');
    }
    return this.kilaisService.revokeSecretaryAccess(id, cadreId);
  }

  @Get(':id/office-bearers')
  @ApiOperation({ summary: 'Get Office Bearers of a Kilai' })
  getOfficeBearers(@Param('id') id: string) {
    return this.kilaisService.getOfficeBearers(id);
  }

  @Post(':id/office-bearers')
  @RequirePermissions('kilais:write')
  @ApiOperation({ summary: 'Add an Office Bearer to a Kilai' })
  async addOfficeBearer(@Req() req: any, @Param('id') id: string, @Body() payload: any) {
    await this.kilaisService.assertKilaiWriteAccess(id, req.user);
    return this.kilaisService.addOfficeBearer(id, payload);
  }

  @Patch(':id/office-bearers/:bearerId')
  @RequirePermissions('kilais:write')
  @ApiOperation({ summary: 'Update an Office Bearer' })
  async updateOfficeBearer(
    @Req() req: any,
    @Param('id') id: string,
    @Param('bearerId') bearerId: string,
    @Body() payload: any,
  ) {
    await this.kilaisService.assertKilaiWriteAccess(id, req.user);
    return this.kilaisService.updateOfficeBearer(id, bearerId, payload);
  }

  @Delete(':id/office-bearers/:bearerId')
  @RequirePermissions('kilais:write')
  @ApiOperation({ summary: 'Remove an Office Bearer' })
  async removeOfficeBearer(
    @Req() req: any,
    @Param('id') id: string,
    @Param('bearerId') bearerId: string,
  ) {
    await this.kilaisService.assertKilaiWriteAccess(id, req.user);
    return this.kilaisService.removeOfficeBearer(id, bearerId);
  }
}
