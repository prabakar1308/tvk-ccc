import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { I18nService } from '../i18n/i18n.service';
import { CreateBoothAgentDto } from './dto/create-booth-agent.dto';
import { UpdateBoothAgentDto } from './dto/update-booth-agent.dto';

@Injectable()
export class BoothAgentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly i18nService: I18nService,
  ) {}

  private async resolveBilingualNames(rawName: string, rawTamilName?: string | null) {
    const trimmedName = (rawName || '').trim();
    const trimmedTa = (rawTamilName || '').trim();
    const isNameTamil = /[\u0B80-\u0BFF]/.test(trimmedName);

    let name = trimmedName;
    if (isNameTamil) {
      const translitEn = await this.i18nService.transliterate(trimmedName, 'en', 'ta');
      if (translitEn && !/[\u0B80-\u0BFF]/.test(translitEn)) {
        name = translitEn;
      }
    }

    let tamilName = trimmedTa || (isNameTamil ? trimmedName : '');
    if (!tamilName && name) {
      tamilName = await this.i18nService.transliterate(name, 'ta', 'en');
    }

    return {
      name,
      tamilName: tamilName || null,
    };
  }

  private async resolveAreaRelations(dto: {
    unionId?: string;
    panchayat?: string;
    panchayatId?: string;
    village?: string;
    villageId?: string;
  }) {
    let unionId: string | null = dto.unionId?.trim() || null;
    if (unionId && unionId !== '__NONE__') {
      const foundUnion = await this.prisma.union.findUnique({
        where: { id: unionId },
        select: { id: true },
      });
      unionId = foundUnion ? foundUnion.id : null;
    } else {
      unionId = null;
    }

    let panchayatId: string | null = dto.panchayatId?.trim() || null;
    let panchayat: string | null = dto.panchayat?.trim() || null;

    if (panchayatId && panchayatId !== '__NONE__') {
      const foundPanchayat = await this.prisma.panchayat.findUnique({
        where: { id: panchayatId },
        select: { id: true, name: true, unionId: true },
      });
      if (foundPanchayat) {
        panchayatId = foundPanchayat.id;
        if (!panchayat) panchayat = foundPanchayat.name;
        if (!unionId && foundPanchayat.unionId) {
          unionId = foundPanchayat.unionId;
        }
      } else {
        panchayatId = null;
      }
    } else {
      panchayatId = null;
    }

    if (!panchayatId && panchayat) {
      const matchedPanchayat = await this.prisma.panchayat.findFirst({
        where: {
          ...(unionId ? { unionId } : {}),
          OR: [
            { name: { equals: panchayat, mode: 'insensitive' } },
            { nameTa: { equals: panchayat, mode: 'insensitive' } },
          ],
        },
        select: { id: true, name: true, unionId: true },
      });
      if (matchedPanchayat) {
        panchayatId = matchedPanchayat.id;
        if (!unionId && matchedPanchayat.unionId) {
          unionId = matchedPanchayat.unionId;
        }
      }
    }

    let villageId: string | null = dto.villageId?.trim() || null;
    let village: string | null = dto.village?.trim() || null;

    if (villageId && villageId !== '__NONE__') {
      const foundVillage = await this.prisma.village.findUnique({
        where: { id: villageId },
        select: { id: true, name: true, panchayatId: true, panchayat: { select: { unionId: true } } },
      });
      if (foundVillage) {
        villageId = foundVillage.id;
        if (!village) village = foundVillage.name;
        if (!panchayatId && foundVillage.panchayatId) {
          panchayatId = foundVillage.panchayatId;
        }
        if (!unionId && foundVillage.panchayat?.unionId) {
          unionId = foundVillage.panchayat.unionId;
        }
      } else {
        villageId = null;
      }
    } else {
      villageId = null;
    }

    if (!villageId && village) {
      const matchedVillage = await this.prisma.village.findFirst({
        where: {
          ...(panchayatId ? { panchayatId } : {}),
          OR: [
            { name: { equals: village, mode: 'insensitive' } },
            { nameTa: { equals: village, mode: 'insensitive' } },
          ],
        },
        select: { id: true, name: true },
      });
      if (matchedVillage) {
        villageId = matchedVillage.id;
      }
    }

    return { unionId, panchayatId, panchayat, villageId, village };
  }

  async findAll(query: {
    search?: string;
    unionId?: string;
    panchayatId?: string;
    villageId?: string;
    limit?: string;
  }) {
    const { search, unionId, panchayatId, villageId, limit } = query || {};
    const where: any = {};

    if (unionId) where.unionId = unionId;
    if (panchayatId) where.panchayatId = panchayatId;
    if (villageId) where.villageId = villageId;

    if (search && search.trim()) {
      const cleanSearch = search.trim();
      const digitsOnly = cleanSearch.replace(/\s+/g, '');
      const orConditions: any[] = [
        { name: { contains: cleanSearch, mode: 'insensitive' } },
        { tamilName: { contains: cleanSearch, mode: 'insensitive' } },
        { phone: { contains: cleanSearch, mode: 'insensitive' } },
        { panchayat: { contains: cleanSearch, mode: 'insensitive' } },
        { village: { contains: cleanSearch, mode: 'insensitive' } },
        { union: { name: { contains: cleanSearch, mode: 'insensitive' } } },
        { panchayatRel: { name: { contains: cleanSearch, mode: 'insensitive' } } },
        { panchayatRel: { nameTa: { contains: cleanSearch, mode: 'insensitive' } } },
        { villageRel: { name: { contains: cleanSearch, mode: 'insensitive' } } },
        { villageRel: { nameTa: { contains: cleanSearch, mode: 'insensitive' } } },
      ];
      if (digitsOnly && digitsOnly !== cleanSearch) {
        orConditions.push({ phone: { contains: digitsOnly, mode: 'insensitive' } });
      }
      where.OR = orConditions;
    }

    const parsedLimit = limit ? parseInt(limit, 10) : undefined;

    const agents = await this.prisma.boothAgent.findMany({
      where,
      include: {
        union: true,
        panchayatRel: true,
        villageRel: true,
        _count: {
          select: {
            assignments: true,
          },
        },
      },
      orderBy: [{ name: 'asc' }, { createdAt: 'desc' }],
      ...(parsedLimit && !isNaN(parsedLimit) && parsedLimit > 0 ? { take: parsedLimit } : {}),
    });

    return agents.map((agent) => ({
      ...agent,
      agentType: 'BOOTH_AGENT' as const,
    }));
  }

  async findOne(id: string) {
    const agent = await this.prisma.boothAgent.findUnique({
      where: { id },
      include: {
        union: true,
        panchayatRel: true,
        villageRel: true,
        assignments: {
          include: {
            booth: true,
            election: true,
          },
        },
      },
    });
    if (!agent) {
      throw new NotFoundException(`Booth Agent with ID ${id} not found`);
    }
    return {
      ...agent,
      agentType: 'BOOTH_AGENT' as const,
    };
  }

  async create(dto: CreateBoothAgentDto) {
    const rawName = (dto.name || '').trim();
    const rawPhone = (dto.phone || '').trim();
    if (!rawName) {
      throw new BadRequestException('Name is required');
    }
    if (!rawPhone) {
      throw new BadRequestException('Mobile number is required');
    }

    const { name, tamilName } = await this.resolveBilingualNames(rawName, dto.tamilName);
    const area = await this.resolveAreaRelations(dto);

    const created = await this.prisma.boothAgent.create({
      data: {
        name,
        tamilName,
        phone: rawPhone,
        unionId: area.unionId,
        panchayat: area.panchayat,
        panchayatId: area.panchayatId,
        village: area.village,
        villageId: area.villageId,
      },
      include: {
        union: true,
        panchayatRel: true,
        villageRel: true,
      },
    });

    return {
      ...created,
      agentType: 'BOOTH_AGENT' as const,
    };
  }

  async update(id: string, dto: UpdateBoothAgentDto) {
    const existing = await this.findOne(id);
    const nextRawName = dto.name !== undefined ? dto.name : existing.name;
    const nextRawTamil = dto.tamilName !== undefined ? dto.tamilName : existing.tamilName;

    const names =
      dto.name !== undefined || dto.tamilName !== undefined
        ? await this.resolveBilingualNames(nextRawName, nextRawTamil)
        : { name: existing.name, tamilName: existing.tamilName };

    const area =
      dto.unionId !== undefined ||
      dto.panchayat !== undefined ||
      dto.panchayatId !== undefined ||
      dto.village !== undefined ||
      dto.villageId !== undefined
        ? await this.resolveAreaRelations({
            unionId: dto.unionId !== undefined ? dto.unionId : existing.unionId || undefined,
            panchayat: dto.panchayat !== undefined ? dto.panchayat : existing.panchayat || undefined,
            panchayatId:
              dto.panchayatId !== undefined ? dto.panchayatId : existing.panchayatId || undefined,
            village: dto.village !== undefined ? dto.village : existing.village || undefined,
            villageId:
              dto.villageId !== undefined ? dto.villageId : existing.villageId || undefined,
          })
        : {
            unionId: existing.unionId,
            panchayat: existing.panchayat,
            panchayatId: existing.panchayatId,
            village: existing.village,
            villageId: existing.villageId,
          };

    const updated = await this.prisma.boothAgent.update({
      where: { id },
      data: {
        name: names.name,
        tamilName: names.tamilName,
        ...(dto.phone !== undefined ? { phone: dto.phone.trim() } : {}),
        unionId: area.unionId,
        panchayat: area.panchayat,
        panchayatId: area.panchayatId,
        village: area.village,
        villageId: area.villageId,
      },
      include: {
        union: true,
        panchayatRel: true,
        villageRel: true,
      },
    });

    return {
      ...updated,
      agentType: 'BOOTH_AGENT' as const,
    };
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.boothAgent.delete({
      where: { id },
    });
  }
}
