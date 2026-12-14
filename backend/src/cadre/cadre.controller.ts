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
import { CadreService } from './cadre.service';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';

@ApiTags('Cadres')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('cadres')
export class CadreController {
  constructor(private readonly cadreService: CadreService) {}

  private isKilaiScoped(user: any): boolean {
    return (
      user?.scopeLevel === 'KILAI' ||
      user?.role === 'KILAI_SECRETARY' ||
      user?.role === 'KILAI_LEADER'
    );
  }

  @Post()
  @RequirePermissions('cadres:write')
  @ApiOperation({ summary: 'Create a new cadre' })
  create(@Req() req: any, @Body() payload: any) {
    if (this.isKilaiScoped(req.user)) {
      if (!req.user.homeKilaiId) {
        throw new ForbiddenException('User is not assigned to a Kilai');
      }
      if (payload.homeKilaiId && payload.homeKilaiId !== req.user.homeKilaiId) {
        throw new ForbiddenException('You can only add administrators to your own Kilai');
      }
      if (payload.level && payload.level !== 'KILAI') {
        throw new ForbiddenException('Kilai Secretary can only add Kilai-level administrators');
      }
      payload = {
        ...payload,
        level: 'KILAI',
        homeKilaiId: req.user.homeKilaiId,
        ...(req.user.unionId ? { unionId: req.user.unionId } : {}),
      };
    }
    return this.cadreService.create(payload);
  }

  @Post('bulk')
  @RequirePermissions('cadres:write')
  @ApiOperation({ summary: 'Create multiple cadres in bulk' })
  createBulk(@Req() req: any, @Body() payload: any[]) {
    if (this.isKilaiScoped(req.user)) {
      if (!req.user.homeKilaiId) {
        throw new ForbiddenException('User is not assigned to a Kilai');
      }
      payload = (payload || []).map((item) => {
        if (item.homeKilaiId && item.homeKilaiId !== req.user.homeKilaiId) {
          throw new ForbiddenException('You can only import administrators into your own Kilai');
        }
        if (item.level && item.level !== 'KILAI') {
          throw new ForbiddenException('Kilai Secretary can only import Kilai-level administrators');
        }
        return {
          ...item,
          level: 'KILAI',
          homeKilaiId: req.user.homeKilaiId,
          ...(req.user.unionId ? { unionId: req.user.unionId } : {}),
        };
      });
    }
    return this.cadreService.createBulk(payload);
  }

  @Post('swap')
  @RequirePermissions('cadres:write')
  @ApiOperation({ summary: 'Swap assignments and roles between two cadres' })
  async swap(
    @Req() req: any,
    @Body() payload: { cadreAId: string; cadreBId: string; roleA?: string; roleB?: string; swapAssignments?: boolean },
  ) {
    if (this.isKilaiScoped(req.user)) {
      await this.cadreService.assertCadresInKilai(
        [payload.cadreAId, payload.cadreBId].filter(Boolean),
        req.user,
      );
    }
    return this.cadreService.swap(payload);
  }

  @Post(':id/move')
  @RequirePermissions('cadres:write')
  @ApiOperation({ summary: 'Move a cadre to a new assignment or role' })
  async move(@Req() req: any, @Param('id') id: string, @Body() payload: any) {
    if (this.isKilaiScoped(req.user)) {
      if (!req.user.homeKilaiId) {
        throw new ForbiddenException('User is not assigned to a Kilai');
      }
      await this.cadreService.assertCadresInKilai([id], req.user);
      if (payload?.level && payload.level !== 'KILAI') {
        throw new ForbiddenException('Kilai Secretary can only reassign roles within Kilai level');
      }
      if (payload?.homeKilaiId && payload.homeKilaiId !== req.user.homeKilaiId) {
        throw new ForbiddenException('Kilai Secretary cannot move administrators to another Kilai');
      }
      if (payload?.unionId && req.user.unionId && payload.unionId !== req.user.unionId) {
        throw new ForbiddenException('Kilai Secretary cannot move administrators to another Union');
      }
      payload = {
        ...payload,
        level: 'KILAI',
        homeKilaiId: req.user.homeKilaiId,
        ...(req.user.unionId ? { unionId: req.user.unionId } : {}),
        ...(req.user.districtId ? { districtId: req.user.districtId } : {}),
      };
    }
    return this.cadreService.move(id, payload);
  }

  @Get()
  @ApiOperation({ summary: 'Get cadres based on filters' })
  findAll(@Req() req: any, @Query() query: any) {
    return this.cadreService.findAll(query, req.user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get cadre details' })
  findOne(@Param('id') id: string) {
    return this.cadreService.findOne(id);
  }

  @Patch('reorder-positions')
  @RequirePermissions('cadres:write')
  @ApiOperation({ summary: 'Reorder positions for Executive Committee members' })
  async reorderPositions(
    @Req() req: any,
    @Body() payload: { items?: { id: string; position: number }[]; cadreIds?: string[] },
  ) {
    if (this.isKilaiScoped(req.user)) {
      const ids =
        payload.items?.map((i) => i.id) || payload.cadreIds || [];
      if (ids.length > 0) {
        await this.cadreService.assertCadresInKilai(ids, req.user);
      }
    }
    return this.cadreService.reorderPositions(payload);
  }

  @Patch(':id')
  @RequirePermissions('cadres:write')
  @ApiOperation({ summary: 'Update a cadre' })
  async update(@Req() req: any, @Param('id') id: string, @Body() payload: any) {
    if (this.isKilaiScoped(req.user)) {
      await this.cadreService.assertCadresInKilai([id], req.user);
      payload = {
        ...payload,
        level: 'KILAI',
        homeKilaiId: req.user.homeKilaiId,
        ...(req.user.unionId ? { unionId: req.user.unionId } : {}),
      };
    }
    return this.cadreService.update(id, payload);
  }

  @Delete(':id')
  @RequirePermissions('cadres:delete')
  @ApiOperation({ summary: 'Delete a cadre' })
  async remove(@Req() req: any, @Param('id') id: string) {
    if (this.isKilaiScoped(req.user)) {
      await this.cadreService.assertCadresInKilai([id], req.user);
    }
    return this.cadreService.remove(id);
  }
}
