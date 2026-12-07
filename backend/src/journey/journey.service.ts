import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateJourneyEventDto,
  JourneyFilterDto,
  JourneyMediaItem,
  UpdateJourneyEventDto,
  JourneyEventStatusDto,
  UpsertYearConfigDto,
} from './dto/journey.dto';

@Injectable()
export class JourneyService {
  constructor(private readonly prisma: PrismaService) {}

  private isSuperAdmin(user: any): boolean {
    return user?.role === 'SUPER_ADMIN';
  }

  private countPhotos(coverImageUrl?: string | null, media?: unknown): number {
    const mediaArr = Array.isArray(media) ? (media as JourneyMediaItem[]) : [];
    const mediaCount = mediaArr.length;
    if (mediaCount > 0) return mediaCount;
    return coverImageUrl ? 1 : 0;
  }

  async findAll(filter: JourneyFilterDto, user: any) {
    const superAdmin = this.isSuperAdmin(user);
    const where: any = {};

    if (!superAdmin) {
      where.status = 'PUBLISHED';
    } else if (filter.status) {
      where.status = filter.status;
    }

    if (filter.year !== undefined && filter.year !== null) {
      const parsedYear = Number(filter.year);
      if (!Number.isNaN(parsedYear)) {
        where.year = parsedYear;
      }
    }

    if (filter.category) {
      where.category = filter.category;
    }

    if (filter.search?.trim()) {
      const q = filter.search.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { titleTa: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { descriptionTa: { contains: q, mode: 'insensitive' } },
        { location: { contains: q, mode: 'insensitive' } },
        { locationTa: { contains: q, mode: 'insensitive' } },
        { chiefGuest: { contains: q, mode: 'insensitive' } },
        { chiefGuestTa: { contains: q, mode: 'insensitive' } },
      ];
    }

    return this.prisma.journeyEvent.findMany({
      where,
      orderBy: [{ eventDate: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async getYearsSummary(user: any) {
    const superAdmin = this.isSuperAdmin(user);
    const eventWhere: any = superAdmin ? { status: { not: 'ARCHIVED' } } : { status: 'PUBLISHED' };

    const [events, yearConfigs] = await Promise.all([
      this.prisma.journeyEvent.findMany({
        where: eventWhere,
        select: {
          year: true,
          eventDate: true,
          location: true,
          participantsCount: true,
          coverImageUrl: true,
          media: true,
          status: true,
        },
      }),
      this.prisma.journeyYearConfig.findMany({
        orderBy: { year: 'asc' },
      }),
    ]);

    const configMap = new Map(yearConfigs.map((c) => [c.year, c]));
    const yearSet = new Set<number>([
      ...events.map((e) => e.year),
      ...yearConfigs.map((c) => c.year),
    ]);

    const years = Array.from(yearSet)
      .sort((a, b) => a - b)
      .map((year) => {
        const yearEvents = events.filter((e) => e.year === year);
        const publishedEvents = yearEvents.filter((e) => e.status === 'PUBLISHED');
        const statsEvents = superAdmin ? publishedEvents.length > 0 ? publishedEvents : yearEvents : publishedEvents;
        const config = configMap.get(year);

        const distinctLocations = new Set(
          statsEvents
            .map((e) => e.location?.trim().toLowerCase())
            .filter((loc): loc is string => Boolean(loc)),
        );

        const participation = statsEvents.reduce((sum, e) => sum + (e.participantsCount || 0), 0);
        const photosArchived = statsEvents.reduce(
          (sum, e) => sum + this.countPhotos(e.coverImageUrl, e.media),
          0,
        );

        return {
          year,
          eventCount: statsEvents.length,
          totalRecordsCount: yearEvents.length,
          participation,
          locationsCovered: distinctLocations.size,
          photosArchived,
          isUpcoming: config?.isUpcoming ?? (statsEvents.length === 0 && year >= new Date().getFullYear()),
          highlights: Array.isArray(config?.highlights) ? config.highlights : [],
        };
      });

    return { years };
  }

  async findOne(id: string, user: any) {
    const event = await this.prisma.journeyEvent.findUnique({ where: { id } });
    if (!event) {
      throw new NotFoundException('Journey event not found');
    }
    if (!this.isSuperAdmin(user) && event.status !== 'PUBLISHED') {
      throw new NotFoundException('Journey event not found');
    }
    return event;
  }

  async create(dto: CreateJourneyEventDto, user: any) {
    const parsedDate = new Date(dto.eventDate);
    const year = dto.year ?? parsedDate.getFullYear();
    const status = dto.status ?? JourneyEventStatusDto.DRAFT;

    return this.prisma.journeyEvent.create({
      data: {
        title: dto.title,
        titleTa: dto.titleTa,
        description: dto.description,
        descriptionTa: dto.descriptionTa,
        location: dto.location,
        locationTa: dto.locationTa,
        chiefGuest: dto.chiefGuest,
        chiefGuestTa: dto.chiefGuestTa,
        eventDate: parsedDate,
        year,
        category: dto.category ?? 'GENERAL',
        participantsCount: dto.participantsCount ?? 0,
        isFeatured: dto.isFeatured ?? false,
        sortOrder: dto.sortOrder ?? 0,
        coverImageUrl: dto.coverImageUrl,
        media: (dto.media ?? []) as any,
        status,
        publishedAt: status === JourneyEventStatusDto.PUBLISHED ? new Date() : null,
        createdById: user?.sub ?? user?.userId ?? null,
        updatedById: user?.sub ?? user?.userId ?? null,
      },
    });
  }

  async update(id: string, dto: UpdateJourneyEventDto, user: any) {
    const existing = await this.prisma.journeyEvent.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Journey event not found');
    }

    const eventDate = dto.eventDate ? new Date(dto.eventDate) : existing.eventDate;
    const year = dto.year ?? (dto.eventDate ? eventDate.getFullYear() : existing.year);

    return this.prisma.journeyEvent.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.titleTa !== undefined ? { titleTa: dto.titleTa } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.descriptionTa !== undefined ? { descriptionTa: dto.descriptionTa } : {}),
        ...(dto.location !== undefined ? { location: dto.location } : {}),
        ...(dto.locationTa !== undefined ? { locationTa: dto.locationTa } : {}),
        ...(dto.chiefGuest !== undefined ? { chiefGuest: dto.chiefGuest } : {}),
        ...(dto.chiefGuestTa !== undefined ? { chiefGuestTa: dto.chiefGuestTa } : {}),
        eventDate,
        year,
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.participantsCount !== undefined ? { participantsCount: dto.participantsCount } : {}),
        ...(dto.isFeatured !== undefined ? { isFeatured: dto.isFeatured } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        ...(dto.coverImageUrl !== undefined ? { coverImageUrl: dto.coverImageUrl } : {}),
        ...(dto.media !== undefined ? { media: dto.media as any } : {}),
        ...(dto.status !== undefined
          ? {
              status: dto.status,
              publishedAt:
                dto.status === JourneyEventStatusDto.PUBLISHED && !existing.publishedAt
                  ? new Date()
                  : existing.publishedAt,
            }
          : {}),
        updatedById: user?.sub ?? user?.userId ?? null,
      },
    });
  }

  async updateStatus(id: string, status: JourneyEventStatusDto, user: any) {
    const existing = await this.prisma.journeyEvent.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Journey event not found');
    }

    return this.prisma.journeyEvent.update({
      where: { id },
      data: {
        status,
        publishedAt:
          status === JourneyEventStatusDto.PUBLISHED && !existing.publishedAt
            ? new Date()
            : existing.publishedAt,
        updatedById: user?.sub ?? user?.userId ?? null,
      },
    });
  }

  async upsertYearConfig(year: number, dto: UpsertYearConfigDto, user: any) {
    return this.prisma.journeyYearConfig.upsert({
      where: { year },
      update: {
        ...(dto.isUpcoming !== undefined ? { isUpcoming: dto.isUpcoming } : {}),
        ...(dto.highlights !== undefined ? { highlights: dto.highlights as any } : {}),
        updatedById: user?.sub ?? user?.userId ?? null,
      },
      create: {
        year,
        isUpcoming: dto.isUpcoming ?? false,
        highlights: (dto.highlights ?? []) as any,
        updatedById: user?.sub ?? user?.userId ?? null,
      },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.journeyEvent.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Journey event not found');
    }
    return this.prisma.journeyEvent.delete({ where: { id } });
  }

  async getImportableActivities() {
    return this.prisma.partyActivity.findMany({
      take: 50,
      orderBy: { date: 'desc' },
      select: {
        id: true,
        title: true,
        titleTa: true,
        type: true,
        date: true,
        participants: true,
        location: true,
        description: true,
        photos: true,
      },
    });
  }
}
