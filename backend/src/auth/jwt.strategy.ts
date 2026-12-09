import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'super-secret',
    });
  }

  async validate(payload: any) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        role: {
          include: {
            permissions: {
              include: { permission: true },
            },
          },
        },
        cadre: {
          include: {
            homeKilai: true,
          },
        },
      },
    });
    if (!user || !user.roleId || !user.role) return null;

    const permissions =
      user.role.permissions?.map((rp) => rp.permission.action) ||
      payload.permissions ||
      [];
    const resolvedUnionId =
      user.cadre?.unionId ||
      user.cadre?.homeKilai?.unionId ||
      payload.unionId ||
      null;

    return {
      ...user,
      role: user.role.name,
      scopeLevel: user.role.scopeLevel,
      permissions,
      level: user.cadre?.level || payload.level || null,
      unionId: resolvedUnionId,
      districtId: user.cadre?.districtId || payload.districtId || null,
      homeKilaiId: user.cadre?.homeKilaiId || payload.homeKilaiId || null,
    };
  }
}
