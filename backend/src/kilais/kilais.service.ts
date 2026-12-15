import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { I18nService } from '../i18n/i18n.service';
import { CreateKilaiDto } from './dto/create-kilai.dto';
import { UpdateKilaiDto } from './dto/update-kilai.dto';
import {
  BulkUpdateCadreFieldsDto,
  BulkUpdateKilaiCadresDto,
} from './dto/bulk-update-kilai-cadres.dto';
import { translateAreaToEnglish, translateAreaToTamil } from '../i18n/area-translations';
import * as bcrypt from 'bcrypt';

@Injectable()
export class KilaisService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly i18nService: I18nService,
  ) {}

  async create(createKilaiDto: CreateKilaiDto) {
    const { linkedBooths, villageIds, ...data } = createKilaiDto;
    const createData: any = { ...data };

    if (!createData.panchayatId && createData.panchayat) {
      const matchPanchayat = await this.prisma.panchayat.findFirst({
        where: {
          OR: [
            { name: { equals: createData.panchayat.trim(), mode: 'insensitive' } },
            { nameTa: { equals: createData.panchayat.trim(), mode: 'insensitive' } },
          ],
          ...(createData.unionId ? { unionId: createData.unionId } : {}),
        },
      });
      if (matchPanchayat) {
        createData.panchayatId = matchPanchayat.id;
      }
    }

    if (linkedBooths && linkedBooths.length > 0) {
      createData.booths = {
        connect: linkedBooths.map((identifier: string) => {
          const isUuid =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
              identifier,
            );
          return isUuid ? { id: identifier } : { boothNo: identifier };
        }),
      };
    }

    const resolvedVillageIds = new Set<string>(villageIds || []);
    if (createData.villages && createData.villages.length > 0) {
      const matchingVillages = await this.prisma.village.findMany({
        where: {
          OR: createData.villages.flatMap((vName: string) => [
            { name: { equals: vName.trim(), mode: 'insensitive' } },
            { nameTa: { equals: vName.trim(), mode: 'insensitive' } },
          ]),
          ...(createData.panchayatId ? { panchayatId: createData.panchayatId } : {}),
        },
      });
      matchingVillages.forEach((v) => resolvedVillageIds.add(v.id));

      if (createData.panchayatId) {
        for (const vName of createData.villages) {
          const trimmed = vName.trim();
          if (!trimmed) continue;
          const exists = matchingVillages.some(
            (v) =>
              v.name.toLowerCase() === trimmed.toLowerCase() ||
              (v.nameTa && v.nameTa.toLowerCase() === trimmed.toLowerCase()),
          );
          if (!exists) {
            const newVillage = await this.prisma.village.create({
              data: {
                name: trimmed,
                nameTa: trimmed,
                code: trimmed.toLowerCase().replace(/[^a-z0-9]/g, '').trim() || undefined,
                panchayatId: createData.panchayatId,
              },
            });
            resolvedVillageIds.add(newVillage.id);
          }
        }
      }
    }

    if (resolvedVillageIds.size > 0) {
      createData.villagesRel = {
        connect: Array.from(resolvedVillageIds).map((id: string) => ({ id })),
      };
    }

    const rawName = (createData.name || '').trim();
    const isTaScript = /[\u0B80-\u0BFF]/.test(rawName);
    let enName = isTaScript
      ? translateAreaToEnglish(rawName) || rawName
      : rawName;

    // If enName still contains Tamil characters, translate with Google Cloud API
    if (/[\u0B80-\u0BFF]/.test(enName)) {
      const cloudEn = await this.i18nService.translate(enName, 'en', 'ta');
      if (cloudEn && !/[\u0B80-\u0BFF]/.test(cloudEn)) {
        enName = cloudEn;
      }
    }

    let taName =
      createData.tamilName ||
      createData.nameTa ||
      (createData.translations as any)?.ta?.name ||
      (isTaScript ? rawName : translateAreaToTamil(rawName));

    // If taName is still English, translate to Tamil with Google Cloud API
    if (!/[\u0B80-\u0BFF]/.test(taName) && enName) {
      const cloudTa = await this.i18nService.translate(enName, 'ta', 'en');
      if (cloudTa && /[\u0B80-\u0BFF]/.test(cloudTa)) {
        taName = cloudTa;
      }
    }

    createData.name = enName;
    delete createData.tamilName;
    delete createData.nameTa;

    if (!createData.translations) {
      createData.translations = {
        en: { name: enName, description: createData.description },
        ta: { name: taName, description: createData.description },
      };
    } else {
      createData.translations.en = {
        name: enName,
        ...(createData.translations.en || {}),
      };
      createData.translations.ta = {
        name: taName,
        ...(createData.translations.ta || {}),
      };
    }

    return this.prisma.kilai.create({
      data: createData,
      include: {
        panchayatRel: true,
        villagesRel: true,
        booths: true,
      },
    });
  }

  async createBulk(createKilaiDtos: CreateKilaiDto[]) {
    const panchayats = await this.prisma.panchayat.findMany();
    const villages = await this.prisma.village.findMany();

    const preparedPayloads = await Promise.all(
      createKilaiDtos.map(async (dto) => {
        const { linkedBooths, villageIds, ...data } = dto;
        const createData: any = { ...data };

        if (!createData.panchayatId && createData.panchayat) {
          const pNorm = createData.panchayat.trim().toLowerCase();
          const matched = panchayats.find(
            (p) =>
              (p.name.toLowerCase() === pNorm ||
                (p.nameTa && p.nameTa.toLowerCase() === pNorm)) &&
              (!createData.unionId || p.unionId === createData.unionId),
          );
          if (matched) {
            createData.panchayatId = matched.id;
          }
        }

        if (linkedBooths && linkedBooths.length > 0) {
          createData.booths = {
            connect: linkedBooths.map((identifier: string) => {
              const isUuid =
                /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
                  identifier,
                );
              return isUuid ? { id: identifier } : { boothNo: identifier };
            }),
          };
        }

        const resolvedVIds = new Set<string>(villageIds || []);
        if (createData.villages && createData.villages.length > 0) {
          createData.villages.forEach((vName: string) => {
            const vNorm = vName.trim().toLowerCase();
            const matchedV = villages.find(
              (v) =>
                (v.name.toLowerCase() === vNorm ||
                  (v.nameTa && v.nameTa.toLowerCase() === vNorm)) &&
                (!createData.panchayatId || v.panchayatId === createData.panchayatId),
            );
            if (matchedV) {
              resolvedVIds.add(matchedV.id);
            }
          });
        }

        if (resolvedVIds.size > 0) {
          createData.villagesRel = {
            connect: Array.from(resolvedVIds).map((id: string) => ({ id })),
          };
        }

        const rawName = (createData.name || '').trim();
        if (rawName) {
          const isTaScript = /[\u0B80-\u0BFF]/.test(rawName);
          let enName = isTaScript
            ? translateAreaToEnglish(rawName) || rawName
            : rawName;
          if (/[\u0B80-\u0BFF]/.test(enName)) {
            const cloudEn = await this.i18nService.translate(enName, 'en', 'ta');
            if (cloudEn && !/[\u0B80-\u0BFF]/.test(cloudEn)) {
              enName = cloudEn;
            }
          }

          let taName =
            createData.tamilName ||
            createData.nameTa ||
            (createData.translations as any)?.ta?.name ||
            (isTaScript ? rawName : translateAreaToTamil(rawName));

          if (!/[\u0B80-\u0BFF]/.test(taName) && enName) {
            const cloudTa = await this.i18nService.translate(enName, 'ta', 'en');
            if (cloudTa && /[\u0B80-\u0BFF]/.test(cloudTa)) {
              taName = cloudTa;
            }
          }

          createData.name = enName;
          createData.translations = {
            ...(createData.translations || {}),
            en: { name: enName, ...((createData.translations as any)?.en || {}) },
            ta: { name: taName, ...((createData.translations as any)?.ta || {}) },
          };
        }

        delete createData.tamilName;
        delete createData.nameTa;

        return createData;
      }),
    );

    return this.prisma.$transaction(
      preparedPayloads.map((createData) =>
        this.prisma.kilai.create({ data: createData }),
      ),
    );
  }

  async findAll(unionId?: string) {
    const where = unionId ? { unionId } : {};
    const kilais = await this.prisma.kilai.findMany({
      where,
      include: {
        union: true,
        panchayatRel: true,
        villagesRel: true,
        booths: true,
        _count: {
          select: {
            cadres: true,
          },
        },
        cadres: {
          where: {
            OR: [
              { role: { equals: 'Secretary', mode: 'insensitive' } },
              { role: { equals: 'SECRETARY', mode: 'insensitive' } },
              { officeBearerRoles: { some: { role: 'SECRETARY' } } },
            ],
          },
          include: { officeBearerRoles: true },
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const kilaiIds = kilais.map((k) => k.id);
    const activeSecGroups = kilaiIds.length
      ? await this.prisma.cadre.groupBy({
          by: ['homeKilaiId'],
          where: {
            homeKilaiId: { in: kilaiIds },
            level: 'KILAI',
            user: {
              role: {
                name: { in: ['KILAI_SECRETARY', 'KILAI_LEADER'] },
              },
            },
          },
          _count: { _all: true },
        })
      : [];
    const secCountMap = new Map(
      activeSecGroups.map((g) => [g.homeKilaiId, g._count._all]),
    );

    return kilais.map((kilai) => {
      const { cadres, ...rest } = kilai;
      return {
        ...rest,
        secretary: cadres && cadres.length > 0 ? cadres[0] : null,
        secretaryAccessCount: secCountMap.get(kilai.id) || 0,
      };
    });
  }

  private extractUuid(idOrSlug: string): string | null {
    const decoded = decodeURIComponent(idOrSlug || '').trim();
    const match = decoded.match(
      /(?:^|--)([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i,
    );
    return match ? match[1] : null;
  }

  private async resolveKilaiId(idOrSlug: string): Promise<string> {
    const extractedUuid = this.extractUuid(idOrSlug);
    if (extractedUuid) return extractedUuid;

    const kilai = await this.findOne(idOrSlug);
    return kilai.id;
  }

  async findOne(id: string) {
    const extractedUuid = this.extractUuid(id);

    let kilai: any = null;

    if (extractedUuid) {
      kilai = await this.prisma.kilai.findUnique({
        where: { id: extractedUuid },
        include: {
          union: true,
          panchayatRel: true,
          villagesRel: true,
          booths: true,
          officeBearers: {
            include: { cadre: true },
          },
          _count: {
            select: {
              cadres: true,
            },
          },
        },
      });
    }

    if (!kilai && !extractedUuid) {
      const decoded = decodeURIComponent(id).trim();
      const normalizedName = decoded.replace(/[-_]+/g, ' ').trim();
      const cleanSlug = decoded.toLowerCase().replace(/[^a-z0-9]/g, '');
      const enTranslated = translateAreaToEnglish(decoded);
      const enSlug = enTranslated ? enTranslated.toLowerCase().replace(/[^a-z0-9]/g, '') : '';

      // 1. Try exact or normalized name match (including translated English name if Tamil was provided)
      kilai = await this.prisma.kilai.findFirst({
        where: {
          OR: [
            { id: decoded },
            { name: { equals: decoded, mode: 'insensitive' as const } },
            { name: { equals: normalizedName, mode: 'insensitive' as const } },
            ...(enTranslated
              ? [
                  { name: { equals: enTranslated, mode: 'insensitive' as const } },
                  { name: { equals: enTranslated.replace(/[-_]+/g, ' '), mode: 'insensitive' as const } },
                ]
              : []),
          ],
        },
        include: {
          union: true,
          panchayatRel: true,
          villagesRel: true,
          booths: true,
          officeBearers: {
            include: { cadre: true },
          },
          _count: {
            select: {
              cadres: true,
            },
          },
        },
      });

      // 2. Fallback: match by alphanumeric slug or translations
      if (!kilai) {
        const allKilais = await this.prisma.kilai.findMany({
          include: {
            union: true,
            panchayatRel: true,
            villagesRel: true,
            booths: true,
            officeBearers: {
              include: { cadre: true },
            },
            _count: {
              select: {
                cadres: true,
              },
            },
          },
        });

        kilai =
          allKilais.find((k) => {
            const kSlug = (k.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            if (cleanSlug && kSlug === cleanSlug) return true;
            if (enSlug && kSlug === enSlug) return true;

            const trans = k.translations as any;
            if (trans?.ta?.name && trans.ta.name.trim() === decoded) return true;
            if (translateAreaToTamil(k.name).trim() === decoded) return true;

            return false;
          }) || null;
      }
    }

    if (!kilai) {
      throw new NotFoundException(`Kilai with ID or name "${id}" not found`);
    }

    const [kilaiCadres, unionCadres] = await Promise.all([
      this.prisma.cadre.findMany({
        where: {
          homeKilaiId: kilai.id,
          level: 'KILAI',
        },
        include: {
          officeBearerRoles: true,
          user: {
            select: {
              id: true,
              userId: true,
              role: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                  scopeLevel: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      kilai.unionId
        ? this.prisma.cadre.findMany({
            where: {
              unionId: kilai.unionId,
              level: 'UNION',
            },
            include: { officeBearerRoles: true },
            orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          })
        : Promise.resolve([]),
    ]);

    const isUnionSecretary = (cadre: any) => {
      const rawRole = cadre?.officeBearerRoles?.[0]?.role || cadre?.role || '';
      const norm = String(rawRole).toUpperCase().replace(/[_\s-]+/g, ' ').trim();
      if (
        norm.includes('JOINT SECRETARY') ||
        norm.includes('DEPUTY SECRETARY') ||
        String(rawRole).includes('இணை') ||
        String(rawRole).includes('துணை')
      ) {
        return false;
      }
      return norm.includes('SECRETARY') || String(rawRole).includes('செயலாளர்');
    };

    const unionSecretary = unionCadres.find(isUnionSecretary) || null;

    const LEVEL_WEIGHTS: Record<string, number> = {
      DISTRICT: 1,
      GROUP: 2,
      UNION: 3,
      KILAI: 4,
    };

    const ROLE_WEIGHTS: Record<string, number> = {
      President: 1,
      Secretary: 2,
      'Joint Secretary': 3,
      Treasurer: 4,
      'Deputy Secretary': 5,
      'Executive Committee Member': 6,
      'EC Member': 6,
    };

    const getRoleRank = (cadre: any) => {
      const rawRole = cadre.officeBearerRoles?.[0]?.role || cadre.role || '';
      const norm = rawRole.toUpperCase().replace(/[_\s-]+/g, ' ').trim();
      if (norm.includes('PRESIDENT') || rawRole.includes('தலைவர்')) return 1;
      if (
        norm.includes('JOINT SECRETARY') ||
        rawRole.includes('இணைச் செயலாளர்') ||
        (rawRole.includes('இணை') && rawRole.includes('செயலாளர்'))
      ) {
        return 3;
      }
      if (
        norm.includes('DEPUTY SECRETARY') ||
        rawRole.includes('துணைச் செயலாளர்') ||
        (rawRole.includes('துணை') && rawRole.includes('செயலாளர்'))
      ) {
        return 5;
      }
      if (norm.includes('SECRETARY') || rawRole.includes('செயலாளர்')) return 2;
      if (norm.includes('TREASURER') || rawRole.includes('பொருளாளர்')) return 4;
      if (norm.includes('EXECUTIVE') || norm.includes('EC') || rawRole.includes('செயற்குழு')) return 6;
      if (
        norm === 'CO COORDINATOR' ||
        norm === 'COCOORDINATOR' ||
        norm.includes('CO COORDINATOR') ||
        norm.includes('CO_COORDINATOR') ||
        norm.includes('CO-COORDINATOR') ||
        rawRole.includes('இணை ஒருங்கிணைப்பாளர்') ||
        (rawRole.includes('இணை') && rawRole.includes('ஒருங்கிணைப்பாளர்'))
      ) {
        return 8;
      }
      if (norm === 'COORDINATOR' || rawRole.includes('ஒருங்கிணைப்பாளர்')) return 7;
      return ROLE_WEIGHTS[cadre.role || ''] || 99;
    };

    kilaiCadres.sort((a, b) => {
      const levelA = LEVEL_WEIGHTS[a.level] || 99;
      const levelB = LEVEL_WEIGHTS[b.level] || 99;

      if (levelA !== levelB) {
        return levelA - levelB;
      }

      const rankA = getRoleRank(a);
      const rankB = getRoleRank(b);

      if (rankA !== rankB) {
        return rankA - rankB;
      }

      // If roles are identical, sort by position!
      const posA = a.position && a.position > 0 ? a.position : 9999;
      const posB = b.position && b.position > 0 ? b.position : 9999;
      if (posA !== posB) return posA - posB;

      return 0;
    });

    return {
      ...kilai,
      union: kilai.union
        ? {
            ...kilai.union,
            secretary: unionSecretary,
          }
        : kilai.union,
      kilaiCadres,
    };
  }

  async update(id: string, updateKilaiDto: UpdateKilaiDto) {
    const resolvedId = await this.resolveKilaiId(id);
    const kilai = await this.prisma.kilai.findUnique({ where: { id: resolvedId } });
    if (!kilai) {
      throw new NotFoundException(`Kilai with ID ${id} not found`);
    }

    const { linkedBooths, villageIds, ...data } = updateKilaiDto;
    const updateData: any = { ...data };

    if (!updateData.panchayatId && updateData.panchayat) {
      const matchPanchayat = await this.prisma.panchayat.findFirst({
        where: {
          OR: [
            { name: { equals: updateData.panchayat.trim(), mode: 'insensitive' } },
            { nameTa: { equals: updateData.panchayat.trim(), mode: 'insensitive' } },
          ],
          unionId: updateData.unionId || kilai.unionId,
        },
      });
      if (matchPanchayat) {
        updateData.panchayatId = matchPanchayat.id;
      }
    }

    if (linkedBooths !== undefined) {
      updateData.booths = {
        set: linkedBooths.map((identifier: string) => {
          const isUuid =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
              identifier,
            );
          return isUuid ? { id: identifier } : { boothNo: identifier };
        }),
      };
    }

    const pId = updateData.panchayatId || kilai.panchayatId;
    const resolvedUpdateVillageIds = new Set<string>(villageIds || []);

    if (updateData.villages && updateData.villages.length > 0) {
      const matchingVillages = await this.prisma.village.findMany({
        where: {
          OR: updateData.villages.flatMap((vName: string) => [
            { name: { equals: vName.trim(), mode: 'insensitive' } },
            { nameTa: { equals: vName.trim(), mode: 'insensitive' } },
          ]),
          ...(pId ? { panchayatId: pId } : {}),
        },
      });
      matchingVillages.forEach((v) => resolvedUpdateVillageIds.add(v.id));

      if (pId) {
        for (const vName of updateData.villages) {
          const trimmed = vName.trim();
          if (!trimmed) continue;
          const exists = matchingVillages.some(
            (v) =>
              v.name.toLowerCase() === trimmed.toLowerCase() ||
              (v.nameTa && v.nameTa.toLowerCase() === trimmed.toLowerCase()),
          );
          if (!exists) {
            const newVillage = await this.prisma.village.create({
              data: {
                name: trimmed,
                nameTa: trimmed,
                code: trimmed.toLowerCase().replace(/[^a-z0-9]/g, '').trim() || undefined,
                panchayatId: pId,
              },
            });
            resolvedUpdateVillageIds.add(newVillage.id);
          }
        }
      }
    }

    if (villageIds !== undefined || updateData.villages !== undefined) {
      updateData.villagesRel = {
        set: Array.from(resolvedUpdateVillageIds).map((villageId: string) => ({ id: villageId })),
      };
    }

    if (updateData.name) {
      const rawUpdateName = (updateData.name || '').trim();
      const isTaScriptUpdate = /[\u0B80-\u0BFF]/.test(rawUpdateName);
      let enNameUpdate = isTaScriptUpdate
        ? translateAreaToEnglish(rawUpdateName) || rawUpdateName
        : rawUpdateName;

      if (/[\u0B80-\u0BFF]/.test(enNameUpdate)) {
        const cloudEn = await this.i18nService.translate(enNameUpdate, 'en', 'ta');
        if (cloudEn && !/[\u0B80-\u0BFF]/.test(cloudEn)) {
          enNameUpdate = cloudEn;
        }
      }

      let taNameUpdate =
        updateData.tamilName ||
        updateData.nameTa ||
        (updateData.translations as any)?.ta?.name ||
        (isTaScriptUpdate ? rawUpdateName : translateAreaToTamil(rawUpdateName));

      if (!/[\u0B80-\u0BFF]/.test(taNameUpdate) && enNameUpdate) {
        const cloudTa = await this.i18nService.translate(enNameUpdate, 'ta', 'en');
        if (cloudTa && /[\u0B80-\u0BFF]/.test(cloudTa)) {
          taNameUpdate = cloudTa;
        }
      }

      updateData.name = enNameUpdate;
      delete updateData.tamilName;
      delete updateData.nameTa;

      if (!updateData.translations) {
        updateData.translations = {
          en: { name: enNameUpdate },
          ta: { name: taNameUpdate },
        };
      } else {
        updateData.translations.en = {
          name: enNameUpdate,
          ...(updateData.translations.en || {}),
        };
        updateData.translations.ta = {
          name: taNameUpdate,
          ...(updateData.translations.ta || {}),
        };
      }
    }

    return this.prisma.kilai.update({
      where: { id: resolvedId },
      data: updateData,
      include: {
        panchayatRel: true,
        villagesRel: true,
        booths: true,
      },
    });
  }

  async remove(id: string) {
    const resolvedId = await this.resolveKilaiId(id);
    const kilai = await this.prisma.kilai.findUnique({ where: { id: resolvedId } });
    if (!kilai) {
      throw new NotFoundException(`Kilai with ID ${id} not found`);
    }

    // Instead of actual deletion, we could soft delete, but for now we'll update status
    return this.prisma.kilai.update({
      where: { id: resolvedId },
      data: { status: 'INACTIVE' },
    });
  }

  // --- Sub resources ---

  async getOfficeBearers(kilaiId: string) {
    const resolvedId = await this.resolveKilaiId(kilaiId);
    return this.prisma.officeBearer.findMany({
      where: { kilaiId: resolvedId },
      include: { cadre: true },
      orderBy: { joinedOn: 'desc' },
    });
  }

  async addOfficeBearer(kilaiId: string, payload: any) {
    const resolvedId = await this.resolveKilaiId(kilaiId);
    const { role, status, joinedOn, cadre } = payload;

    return this.prisma.$transaction(async (tx) => {
      // Upsert Cadre using memberId
      const savedCadre = await tx.cadre.upsert({
        where: { memberId: cadre.memberId },
        update: {
          name: cadre.name,
          phone: cadre.phone,
          aadhaarNumber: cadre.aadhaarNumber,
          voterId: cadre.voterId,
          photoUrl: cadre.photoUrl,
          attachments: cadre.attachments,
          homeKilaiId: resolvedId, // Or keep existing
        },
        create: {
          memberId: cadre.memberId,
          name: cadre.name,
          phone: cadre.phone,
          aadhaarNumber: cadre.aadhaarNumber,
          voterId: cadre.voterId,
          photoUrl: cadre.photoUrl,
          attachments: cadre.attachments,
          homeKilaiId: resolvedId,
        },
      });

      // Create Office Bearer
      const bearer = await tx.officeBearer.create({
        data: {
          role,
          status: status || 'ACTIVE',
          joinedOn: joinedOn ? new Date(joinedOn) : new Date(),
          kilaiId: resolvedId,
          cadreId: savedCadre.id,
        },
        include: { cadre: true },
      });

      return bearer;
    });
  }

  async updateOfficeBearer(kilaiId: string, bearerId: string, payload: any) {
    const { role, status, joinedOn, cadre } = payload;

    return this.prisma.$transaction(async (tx) => {
      const existingBearer = await tx.officeBearer.findUnique({
        where: { id: bearerId },
        include: { cadre: true },
      });

      if (!existingBearer)
        throw new NotFoundException('Office Bearer not found');

      // Update Cadre
      if (cadre) {
        await tx.cadre.update({
          where: { id: existingBearer.cadreId },
          data: {
            memberId: cadre.memberId,
            name: cadre.name,
            phone: cadre.phone,
            aadhaarNumber: cadre.aadhaarNumber,
            voterId: cadre.voterId,
            photoUrl: cadre.photoUrl,
            attachments: cadre.attachments,
          },
        });
      }

      // Update Office Bearer
      const updatedBearer = await tx.officeBearer.update({
        where: { id: bearerId },
        data: {
          ...(role && { role }),
          ...(status && { status }),
          ...(joinedOn && { joinedOn: new Date(joinedOn) }),
        },
        include: { cadre: true },
      });

      return updatedBearer;
    });
  }

  async removeOfficeBearer(kilaiId: string, bearerId: string) {
    return this.prisma.officeBearer.delete({
      where: { id: bearerId },
    });
  }

  async assertKilaiWriteAccess(idOrSlug: string, user: any): Promise<string> {
    const resolvedId = await this.resolveKilaiId(idOrSlug);
    if (!user || user.role === 'SUPER_ADMIN') return resolvedId;

    const isKilaiScoped =
      user.scopeLevel === 'KILAI' ||
      user.role === 'KILAI_SECRETARY' ||
      user.role === 'KILAI_LEADER';

    if (isKilaiScoped) {
      if (!user.homeKilaiId || user.homeKilaiId !== resolvedId) {
        throw new ForbiddenException('You can only edit your own assigned Kilai details');
      }
      return resolvedId;
    }

    if (user.scopeLevel === 'UNION' || user.role === 'UNION_LEADER') {
      const kilai = await this.prisma.kilai.findUnique({
        where: { id: resolvedId },
        select: { unionId: true },
      });
      if (!kilai || (user.unionId && kilai.unionId !== user.unionId)) {
        throw new ForbiddenException('You can only edit Kilais within your assigned Union');
      }
    }

    return resolvedId;
  }

  async grantSecretaryAccess(kilaiId: string, cadreId: string) {
    if (!cadreId) {
      throw new BadRequestException('cadreId is required');
    }

    const resolvedKilaiId = await this.resolveKilaiId(kilaiId);

    const cadre = await this.prisma.cadre.findUnique({
      where: { id: cadreId },
      include: {
        user: {
          include: { role: true },
        },
      },
    });

    if (!cadre) {
      throw new NotFoundException('Cadre not found');
    }

    if (cadre.homeKilaiId !== resolvedKilaiId) {
      throw new BadRequestException(
        `"${cadre.name}" does not belong to this Kilai.`
      );
    }

    const existingRoleName = cadre.user?.role?.name;
    if (
      existingRoleName &&
      ['SUPER_ADMIN', 'DISTRICT_LEADER', 'UNION_LEADER'].includes(existingRoleName)
    ) {
      throw new BadRequestException(
        `"${cadre.name}" already holds a higher administrative role (${existingRoleName}). Manage their role from Settings → Role Assignment.`
      );
    }

    let role = await this.prisma.role.findUnique({
      where: { name: 'KILAI_SECRETARY' },
    });
    if (!role) {
      throw new NotFoundException('KILAI_SECRETARY role is not configured in the database');
    }

    const mobileNumber = cadre.phone?.trim();
    if (!mobileNumber) {
      throw new BadRequestException(
        `Cannot grant access to "${cadre.name}" (${cadre.memberId}): Mobile number is required as the login User ID.`
      );
    }

    let defaultPasswordCreated = false;

    if (cadre.user) {
      const updateData: { roleId: string; userId?: string } = {
        roleId: role.id,
      };
      if (cadre.user.userId !== mobileNumber) {
        const conflicting = await this.prisma.user.findUnique({
          where: { userId: mobileNumber },
        });
        if (conflicting && conflicting.id !== cadre.user.id) {
          throw new BadRequestException(
            `Another user account already uses mobile number "${mobileNumber}".`
          );
        }
        updateData.userId = mobileNumber;
      }

      await this.prisma.user.update({
        where: { id: cadre.user.id },
        data: updateData,
      });
    } else {
      const existingWithPhone = await this.prisma.user.findUnique({
        where: { userId: mobileNumber },
      });
      if (existingWithPhone) {
        throw new BadRequestException(
          `A user account with mobile number "${mobileNumber}" already exists.`
        );
      }

      const passwordHash = await bcrypt.hash('admin123', 10);
      await this.prisma.user.create({
        data: {
          userId: mobileNumber,
          passwordHash,
          roleId: role.id,
          cadreId: cadre.id,
        },
      });
      defaultPasswordCreated = true;
    }

    return {
      success: true,
      userId: mobileNumber,
      defaultPasswordCreated,
      roleName: role.name,
      cadreId: cadre.id,
      cadreName: cadre.name,
    };
  }

  async revokeSecretaryAccess(kilaiId: string, cadreId: string) {
    const resolvedKilaiId = await this.resolveKilaiId(kilaiId);

    const cadre = await this.prisma.cadre.findUnique({
      where: { id: cadreId },
      include: {
        user: {
          include: { role: true },
        },
      },
    });

    if (!cadre) {
      throw new NotFoundException('Cadre not found');
    }

    if (cadre.homeKilaiId !== resolvedKilaiId) {
      throw new BadRequestException(`"${cadre.name}" does not belong to this Kilai.`);
    }

    if (!cadre.user) {
      return { success: true, message: 'No active access found for this cadre' };
    }

    const currentRole = cadre.user.role?.name;
    if (currentRole && !['KILAI_SECRETARY', 'KILAI_LEADER'].includes(currentRole)) {
      throw new BadRequestException(
        `Cannot revoke ${currentRole} access from Kilai details. Manage it in Settings → Role Assignment.`
      );
    }

    await this.prisma.user.update({
      where: { id: cadre.user.id },
      data: { roleId: null },
    });

    return {
      success: true,
      cadreId: cadre.id,
      cadreName: cadre.name,
      message: `Kilai Secretary access revoked for ${cadre.name}`,
    };
  }

  async bulkUpdateCadres(id: string, payload: BulkUpdateKilaiCadresDto) {
    const resolvedKilaiId = await this.resolveKilaiId(id);

    const kilai = await this.prisma.kilai.findUnique({
      where: { id: resolvedKilaiId },
      select: { id: true },
    });
    if (!kilai) {
      throw new NotFoundException(`Kilai with ID "${id}" not found`);
    }

    const kilaiCadres = await this.prisma.cadre.findMany({
      where: {
        homeKilaiId: resolvedKilaiId,
        level: 'KILAI',
      },
      select: {
        id: true,
        boothNo: true,
        panchayat: true,
        village: true,
        area: true,
        remarks: true,
      },
    });

    const cadreById = new Map(kilaiCadres.map((c) => [c.id, c]));

    const cleanField = (value: unknown): string | null => {
      if (value === null || value === undefined) return null;
      const trimmed = String(value).trim();
      return trimmed ? trimmed : null;
    };

    const ALLOWED_FIELDS: Array<keyof BulkUpdateCadreFieldsDto> = [
      'boothNo',
      'panchayat',
      'village',
      'area',
      'remarks',
    ];

    const buildUpdateData = (
      existing: {
        panchayat: string | null;
        village: string | null;
        area: string | null;
      },
      rawFields: BulkUpdateCadreFieldsDto,
    ) => {
      const data: Record<string, string | null> = {};
      for (const key of ALLOWED_FIELDS) {
        if (rawFields[key] !== undefined) {
          data[key] = cleanField(rawFields[key]);
        }
      }

      if (
        (data.panchayat !== undefined || data.village !== undefined) &&
        rawFields.area === undefined
      ) {
        const nextPanchayat =
          data.panchayat !== undefined ? data.panchayat : existing.panchayat;
        const nextVillage =
          data.village !== undefined ? data.village : existing.village;
        data.area =
          [nextPanchayat, nextVillage].filter(Boolean).join(', ') || null;
      }

      return data;
    };

    if (Array.isArray(payload?.items) && payload.items.length > 0) {
      const seenIds = new Set<string>();
      const updates: Array<{ id: string; data: Record<string, string | null> }> = [];

      for (const item of payload.items) {
        if (!item?.cadreId || !cadreById.has(item.cadreId)) {
          throw new BadRequestException(
            'One or more selected administrators do not belong to this Kilai.',
          );
        }
        if (seenIds.has(item.cadreId)) {
          throw new BadRequestException(
            `Duplicate administrator ID "${item.cadreId}" in bulk update request.`,
          );
        }
        seenIds.add(item.cadreId);

        const existing = cadreById.get(item.cadreId)!;
        const data = buildUpdateData(existing, item);
        if (Object.keys(data).length > 0) {
          updates.push({ id: item.cadreId, data });
        }
      }

      if (updates.length === 0) {
        throw new BadRequestException(
          'At least one field (boothNo, panchayat, village, area, or remarks) must be provided.',
        );
      }

      await this.prisma.$transaction(
        updates.map((u) =>
          this.prisma.cadre.update({
            where: { id: u.id },
            data: u.data,
          }),
        ),
      );

      return {
        success: true,
        kilaiId: resolvedKilaiId,
        updatedCount: updates.length,
      };
    }

    if (payload?.fields && typeof payload.fields === 'object') {
      const hasAnyField = ALLOWED_FIELDS.some(
        (key) => payload.fields![key] !== undefined,
      );
      if (!hasAnyField) {
        throw new BadRequestException(
          'At least one field (boothNo, panchayat, village, area, or remarks) must be provided.',
        );
      }

      let targetCadres = kilaiCadres;
      if (Array.isArray(payload.cadreIds)) {
        const uniqueIds = Array.from(new Set(payload.cadreIds.filter(Boolean)));
        if (uniqueIds.length === 0) {
          throw new BadRequestException(
            'Please select at least one administrator to update.',
          );
        }
        const invalidId = uniqueIds.find((cid) => !cadreById.has(cid));
        if (invalidId) {
          throw new BadRequestException(
            'One or more selected administrators do not belong to this Kilai.',
          );
        }
        targetCadres = uniqueIds.map((cid) => cadreById.get(cid)!);
      } else if (targetCadres.length === 0) {
        throw new BadRequestException(
          'No administrators found in this Kilai to update.',
        );
      }

      await this.prisma.$transaction(
        targetCadres.map((cadre) =>
          this.prisma.cadre.update({
            where: { id: cadre.id },
            data: buildUpdateData(cadre, payload.fields!),
          }),
        ),
      );

      return {
        success: true,
        kilaiId: resolvedKilaiId,
        updatedCount: targetCadres.length,
      };
    }

    throw new BadRequestException(
      'Invalid bulk update payload. Provide either fields or items.',
    );
  }
}
