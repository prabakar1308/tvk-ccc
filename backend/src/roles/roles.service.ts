import { Injectable, NotFoundException, BadRequestException, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

const KILAI_SECRETARY_DEFAULT_PERMISSIONS = [
  'dashboard:view',
  'unions:read',
  'kilais:read',
  'kilais:write',
  'cadres:read',
  'cadres:write',
  'cadres:delete',
  'wings:read',
  'booths:read',
  'reports:view',
];

@Injectable()
export class RolesService implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.ensureKilaiSecretaryRole();
  }

  async ensureKilaiSecretaryRole() {
    const existing = await this.prisma.role.findUnique({
      where: { name: 'KILAI_SECRETARY' },
      include: { permissions: true },
    });

    if (existing) {
      return existing;
    }

    const created = await this.prisma.role.create({
      data: {
        name: 'KILAI_SECRETARY',
        description: 'Kilai Secretary — Edit own Kilai details; Read-only elsewhere',
        isSystem: true,
        scopeLevel: 'KILAI',
        priority: 20,
      },
    });

    const perms = await this.prisma.permission.findMany({
      where: { action: { in: KILAI_SECRETARY_DEFAULT_PERMISSIONS } },
      select: { id: true },
    });

    if (perms.length > 0) {
      await this.prisma.rolePermission.createMany({
        data: perms.map((p) => ({
          roleId: created.id,
          permissionId: p.id,
        })),
        skipDuplicates: true,
      });
    }

    return created;
  }

  async getRoles() {
    return this.prisma.role.findMany({
      include: {
        permissions: {
          include: { permission: true }
        }
      },
      orderBy: { name: 'asc' }
    });
  }

  async getPermissions() {
    return this.prisma.permission.findMany({
      orderBy: [
        { module: 'asc' },
        { action: 'asc' }
      ]
    });
  }

  async updateRolePermissions(roleId: string, permissionIds: string[]) {
    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (!role) throw new NotFoundException('Role not found');

    // Remove existing
    await this.prisma.rolePermission.deleteMany({
      where: { roleId }
    });

    // Create new
    if (permissionIds.length > 0) {
      const data = permissionIds.map(permissionId => ({
        roleId,
        permissionId
      }));
      await this.prisma.rolePermission.createMany({ data });
    }

    return this.prisma.role.findUnique({
      where: { id: roleId },
      include: {
        permissions: {
          include: { permission: true }
        }
      }
    });
  }

  async assignRoleToCadre(cadreIds: string[], roleId: string | null) {
    const targetRoleId = (!roleId || roleId === 'remove') ? null : roleId;

    let targetRole: any = null;
    if (targetRoleId) {
      targetRole = await this.prisma.role.findUnique({ where: { id: targetRoleId } });
      if (!targetRole) throw new NotFoundException('Role not found');
    }

    const defaultPassword = 'admin123';
    const passwordHash = await bcrypt.hash(defaultPassword, 10);

    let createdCount = 0;
    let updatedCount = 0;

    for (const cadreId of cadreIds) {
      const cadre = await this.prisma.cadre.findUnique({
        where: { id: cadreId },
        include: { homeKilai: true },
      });
      if (!cadre) continue;

      if (targetRole && targetRole.scopeLevel === 'KILAI' && !cadre.homeKilaiId) {
        throw new BadRequestException(
          `Cannot assign "${targetRole.name}" to "${cadre.name}" (${cadre.memberId}): Cadre is not assigned to a Kilai. Please assign them to a Kilai first.`
        );
      }

      const existingUser = await this.prisma.user.findUnique({
        where: { cadreId },
        include: { role: true },
      });

      if (existingUser && existingUser.role?.name === 'SUPER_ADMIN' && targetRole?.name !== 'SUPER_ADMIN') {
        throw new BadRequestException(
          `Cannot change or revoke role for Super Admin "${cadre.name}".`
        );
      }

      // If Cadre already has a user account, update the role
      if (existingUser) {
        const mobileNumber = cadre.phone?.trim();
        const updateData: { roleId: string | null; userId?: string } = {
          roleId: targetRoleId,
        };

        // If existing user account has a different userId (e.g. memberId/voterId) and cadre has a mobile number,
        // update it to mobile number if there's no collision
        if (mobileNumber && existingUser.userId !== mobileNumber) {
          const conflicting = await this.prisma.user.findUnique({ where: { userId: mobileNumber } });
          if (!conflicting || conflicting.id === existingUser.id) {
            updateData.userId = mobileNumber;
          }
        }

        await this.prisma.user.update({
          where: { id: existingUser.id },
          data: updateData,
        });
        updatedCount++;
      } else if (targetRoleId) {
        // Otherwise create a user account for the cadre ONLY if assigning a role.
        // userId must be the mobile number, not the member ID/voter ID.
        const mobileNumber = cadre.phone?.trim();
        if (!mobileNumber) {
          throw new BadRequestException(
            `Cannot assign role to "${cadre.name}" (${cadre.memberId}): Cadre does not have a registered mobile number. A mobile number is required as the User ID.`
          );
        }

        const existingUserWithPhone = await this.prisma.user.findUnique({
          where: { userId: mobileNumber }
        });
        if (existingUserWithPhone) {
          throw new BadRequestException(
            `Cannot create user for "${cadre.name}": A user account with mobile number "${mobileNumber}" already exists.`
          );
        }

        await this.prisma.user.create({
          data: {
            userId: mobileNumber,
            passwordHash,
            roleId: targetRoleId,
            cadreId: cadre.id,
          }
        });
        createdCount++;
      }
    }

    return {
      success: true,
      createdCount,
      updatedCount,
      message: (!roleId || roleId === 'remove')
        ? 'Roles unassigned successfully'
        : 'Roles assigned successfully',
    };
  }
}
