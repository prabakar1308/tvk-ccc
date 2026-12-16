import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { I18nService } from '../i18n/i18n.service';
import { CadreLevel } from '@prisma/client';
import { isKilaiScopedUser } from '../auth/utils/kilai-masking.util';

export function isExecutiveRole(role?: string | null): boolean {
  if (!role) return false;
  const upper = role.toUpperCase().trim();
  return (
    upper.includes('EXECUTIVE') ||
    upper === 'EC' ||
    upper === 'EC MEMBER' ||
    upper === 'EC_MEMBER' ||
    upper.startsWith('EC ') ||
    upper.endsWith(' EC') ||
    role.includes('செயற்குழு')
  );
}

export function isMultiMemberRole(role?: string | null): boolean {
  if (!role) return false;
  const upper = role.toUpperCase().replace(/[_\s-]+/g, ' ').trim();
  if (
    upper.includes('DEPUTY SECRETARY') ||
    role.includes('துணைச் செயலாளர்') ||
    (role.includes('துணை') && role.includes('செயலாளர்'))
  ) {
    return true;
  }
  if (
    upper === 'CO COORDINATOR' ||
    upper === 'COCOORDINATOR' ||
    upper.includes('CO COORDINATOR') ||
    upper.includes('CO_COORDINATOR') ||
    upper.includes('CO-COORDINATOR') ||
    role.includes('இணை ஒருங்கிணைப்பாளர்') ||
    (role.includes('இணை') && role.includes('ஒருங்கிணைப்பாளர்'))
  ) {
    return true;
  }
  if (isExecutiveRole(role)) {
    return true;
  }
  return false;
}

export function getRoleRank(rawRole?: string | null): number {
  if (!rawRole) return 99;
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
  if (isExecutiveRole(rawRole)) return 6;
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
  return 99;
}

/**
 * Compares two cadres of the same rank by sequential position, falling back to
 * a deterministic (createdAt desc, id asc) tie-breaker so updating unrelated
 * fields never shifts a cadre's display position due to DB heap reordering.
 */
export function compareCadrePositionAndTieBreaker(
  a: { position?: number | null; createdAt?: Date | string | null; id?: string | null },
  b: { position?: number | null; createdAt?: Date | string | null; id?: string | null },
): number {
  const posA = a.position && a.position > 0 ? a.position : 9999;
  const posB = b.position && b.position > 0 ? b.position : 9999;
  if (posA !== posB) return posA - posB;

  const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
  const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
  if (timeA !== timeB) return timeB - timeA;

  return String(a.id || '').localeCompare(String(b.id || ''));
}

@Injectable()
export class CadreService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly i18nService: I18nService,
  ) {}

  private async resolveBilingualName(
    rawName: string,
    explicitTaName?: string | null,
    existingTranslations?: any,
  ) {
    const trimmed = (rawName || '').trim();
    const isTaScript = /[\u0B80-\u0BFF]/.test(trimmed);

    let enName = trimmed;
    if (isTaScript) {
      const translitEn = await this.i18nService.transliterate(trimmed, 'en', 'ta');
      if (translitEn && !/[\u0B80-\u0BFF]/.test(translitEn)) {
        enName = translitEn;
      }
    }

    const cleanExplicitTa = explicitTaName ? String(explicitTaName).trim() : '';
    let taName = cleanExplicitTa || (isTaScript ? trimmed : '');
    if (!taName && enName) {
      taName = await this.i18nService.transliterate(enName, 'ta', 'en');
    }

    const baseTrans =
      existingTranslations && typeof existingTranslations === 'object'
        ? existingTranslations
        : {};

    return {
      name: enName,
      translations: {
        ...baseTrans,
        en: {
          ...(baseTrans.en || {}),
          name: enName,
        },
        ta: {
          ...(baseTrans.ta || {}),
          name: taName || enName,
        },
      },
    };
  }

  private async sanitizePayload(payload: any, isUpdate = false) {
    const p = { ...payload };

    if (p.name !== undefined) {
      p.name = p.name ? String(p.name).trim() : (isUpdate ? undefined : 'Unknown');
    }

    if (p.memberId !== undefined) {
      p.memberId = p.memberId && String(p.memberId).trim() ? String(p.memberId).trim() : null;
    }

    if (p.voterId !== undefined) {
      p.voterId = p.voterId && String(p.voterId).trim() ? String(p.voterId).trim() : null;
    }

    // If memberId is missing/empty, but voterId exists, use voterId as memberId
    if (!p.memberId && p.voterId) {
      p.memberId = p.voterId;
    }

    // Auto-generate internal Member ID when omitted/cleared so Voter ID & Member ID remain optional
    if (!p.memberId && (!isUpdate || payload.memberId !== undefined)) {
      p.memberId = `TVK-M-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    }

    if (p.phone !== undefined) {
      p.phone = p.phone && String(p.phone).trim() ? String(p.phone).trim() : null;
    }

    if (p.gender !== undefined) {
      const g = p.gender && String(p.gender).trim() ? String(p.gender).trim() : 'Male';
      const lower = g.toLowerCase();
      if (lower === 'female' || lower === 'பெண்') {
        p.gender = 'Female';
      } else if (lower === '3rd gender' || lower === 'third gender' || lower === 'மூன்றாம் பாலினம்' || lower === 'transgender' || lower === 'other') {
        p.gender = '3rd Gender';
      } else {
        p.gender = 'Male';
      }
    } else if (!isUpdate) {
      p.gender = 'Male';
    }

    if (p.aadhaarNumber !== undefined) {
      p.aadhaarNumber = p.aadhaarNumber && String(p.aadhaarNumber).trim() ? String(p.aadhaarNumber).trim() : null;
    }

    if (p.role !== undefined) {
      p.role = p.role && String(p.role).trim() ? String(p.role).trim() : null;
    }

    if (p.area !== undefined) {
      p.area = p.area && String(p.area).trim() ? String(p.area).trim() : null;
    }

    if (p.boothNo !== undefined) {
      p.boothNo = p.boothNo && String(p.boothNo).trim() ? String(p.boothNo).trim() : null;
    }

    if (p.panchayat !== undefined) {
      p.panchayat = p.panchayat && String(p.panchayat).trim() ? String(p.panchayat).trim() : null;
    }

    if (p.village !== undefined) {
      p.village = p.village && String(p.village).trim() ? String(p.village).trim() : null;
    }

    if (p.dateOfBirth !== undefined || p.dob !== undefined) {
      const dobVal = p.dateOfBirth ?? p.dob;
      const cleanDob = dobVal && String(dobVal).trim() ? String(dobVal).trim() : null;
      p.dateOfBirth = cleanDob;
      p.dob = cleanDob;
    }

    if (p.remarks !== undefined) {
      p.remarks = p.remarks && String(p.remarks).trim() ? String(p.remarks).trim() : null;
    }

    if (p.districtId !== undefined) {
      p.districtId = p.districtId && String(p.districtId).trim() ? String(p.districtId).trim() : null;
    }

    if (p.unionId !== undefined) {
      p.unionId = p.unionId && String(p.unionId).trim() ? String(p.unionId).trim() : null;
    }

    if (p.homeKilaiId !== undefined) {
      p.homeKilaiId = p.homeKilaiId && String(p.homeKilaiId).trim() ? String(p.homeKilaiId).trim() : null;
    }

    if (p.wingId !== undefined) {
      p.wingId = p.wingId && String(p.wingId).trim() ? String(p.wingId).trim() : null;
    }

    if (p.photoUrl !== undefined) {
      p.photoUrl = p.photoUrl && String(p.photoUrl).trim() ? String(p.photoUrl).trim() : null;
    }

    if (p.position !== undefined) {
      p.position = p.position !== null && p.position !== '' && !isNaN(Number(p.position)) ? parseInt(String(p.position), 10) : 0;
    }

    // Auto-resolve unionId from Kilai if missing
    if (p.homeKilaiId && !p.unionId) {
      const kilai = await this.prisma.kilai.findUnique({
        where: { id: p.homeKilaiId },
        select: { unionId: true },
      });
      if (kilai?.unionId) p.unionId = kilai.unionId;
    }

    // Auto-resolve districtId and districtGroup from Union if not present
    if (p.unionId && (!p.districtId || !p.districtGroup)) {
      const union = await this.prisma.union.findUnique({
        where: { id: p.unionId },
        select: { districtId: true, group: true },
      });
      if (union) {
        if (!p.districtId && union.districtId) p.districtId = union.districtId;
        if (!p.districtGroup && union.group) p.districtGroup = union.group;
      }
    }

    // Remove non-schema relation fields if passed
    delete p.district;
    delete p.union;
    delete p.homeKilai;
    delete p.wing;
    delete p.user;
    delete p.officeBearerRoles;
    delete p.boothsAsAgent;
    delete p.fatherName;
    delete p.nameTa;
    delete p.tamilName;
    delete p.id;
    delete p.createdAt;
    delete p.updatedAt;

    return p;
  }

  private async checkDuplicates(payload: any, excludeId?: string) {
    const { memberId, voterId, aadhaarNumber } = payload;
    const orConditions: any[] = [];

    if (memberId) {
      orConditions.push({ memberId });
    }

    if (voterId) {
      orConditions.push({ voterId });
    }

    if (aadhaarNumber) {
      orConditions.push({ aadhaarNumber });
      const stripped = aadhaarNumber.replace(/\s+/g, '');
      const formatted = stripped.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
      if (stripped !== aadhaarNumber) orConditions.push({ aadhaarNumber: stripped });
      if (formatted !== aadhaarNumber) orConditions.push({ aadhaarNumber: formatted });
    }

    if (orConditions.length === 0) return;

    const existingRecords = await this.prisma.cadre.findMany({
      where: {
        OR: orConditions,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: {
        id: true,
        name: true,
        memberId: true,
        voterId: true,
        aadhaarNumber: true,
      },
    });

    if (existingRecords.length > 0) {
      const duplicate = existingRecords[0];
      const matchReasons: string[] = [];

      if (memberId && duplicate.memberId === memberId) {
        matchReasons.push(`Member ID "${memberId}"`);
      }
      if (voterId && duplicate.voterId === voterId) {
        matchReasons.push(`Voter ID "${voterId}"`);
      }
      if (aadhaarNumber && (
        duplicate.aadhaarNumber === aadhaarNumber ||
        duplicate.aadhaarNumber?.replace(/\s+/g, '') === aadhaarNumber.replace(/\s+/g, '')
      )) {
        matchReasons.push(`Aadhaar Number "${aadhaarNumber}"`);
      }

      const reasonStr = matchReasons.length > 0 ? matchReasons.join(', ') : 'details';
      throw new BadRequestException(
        `A cadre with this ${reasonStr} is already registered (${duplicate.name || 'Existing Cadre'}).`
      );
    }
  }

  async create(payload: any) {
    const explicitTaName =
      payload?.nameTa ?? payload?.tamilName ?? payload?.translations?.ta?.name;
    const sanitized = await this.sanitizePayload(payload, false);

    if (!sanitized.name) {
      throw new BadRequestException('Name is required.');
    }

    await this.checkDuplicates(sanitized);

    if (sanitized.wingId) {
      await this.validateWingLimits(sanitized);
    }

    const bilingual = await this.resolveBilingualName(
      sanitized.name,
      explicitTaName,
      sanitized.translations,
    );
    sanitized.name = bilingual.name;
    sanitized.translations = bilingual.translations;

    try {
      return await this.prisma.cadre.create({
        data: sanitized,
      });
    } catch (error: any) {
      if (error.code === 'P2002') {
        const target = Array.isArray(error.meta?.target)
          ? error.meta.target.join(', ')
          : (error.meta?.target || 'field');
        throw new BadRequestException(`A cadre with this ${target} already exists.`);
      }
      if (error.code === 'P2003') {
        throw new BadRequestException('Invalid reference: selected organization or unit does not exist.');
      }
      throw error;
    }
  }

  private async validateWingLimits(payload: any, excludeId?: string) {
    const { wingId, role, level, districtId, unionId } = payload;
    if (!wingId || !role || !level) return;

    const count = await this.prisma.cadre.count({
      where: {
        wingId,
        role,
        level,
        ...(level === 'DISTRICT' && districtId ? { districtId } : {}),
        ...(level === 'UNION' && unionId ? { unionId } : {}),
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });

    if (role === 'COORDINATOR' && count >= 1) {
      throw new BadRequestException('A Coordinator already exists for this wing at this level.');
    }
    if (role === 'CO_COORDINATOR' && count >= 10) {
      throw new BadRequestException('Maximum of 10 Co-coordinators are allowed for this wing at this level.');
    }
  }

  async createBulk(payloads: any[]) {
    // Sanitize payloads: clean strings, ensure unique memberId, convert empty strings to null for unique/optional fields
    const sanitizedPayloads = payloads.map((payload, idx) => {
      const p = { ...payload };
      const voterIdVal = p.voterId && String(p.voterId).trim() ? String(p.voterId).trim() : null;
      const memberIdVal = p.memberId && String(p.memberId).trim() ? String(p.memberId).trim() : (voterIdVal || `TVK-M-${Date.now().toString().slice(-6)}-${idx + 1}`);

      p.name = p.name ? String(p.name).trim() : 'Unknown';
      p.memberId = memberIdVal;
      p.voterId = voterIdVal;
      p.phone = p.phone && String(p.phone).trim() ? String(p.phone).trim() : null;
      if (p.gender !== undefined) {
        const g = p.gender && String(p.gender).trim() ? String(p.gender).trim() : 'Male';
        const lower = g.toLowerCase();
        if (lower === 'female' || lower === 'பெண்') {
          p.gender = 'Female';
        } else if (lower === '3rd gender' || lower === 'third gender' || lower === 'மூன்றாம் பாலினம்' || lower === 'transgender' || lower === 'other') {
          p.gender = '3rd Gender';
        } else {
          p.gender = 'Male';
        }
      } else {
        p.gender = 'Male';
      }
      p.aadhaarNumber = p.aadhaarNumber && String(p.aadhaarNumber).trim() ? String(p.aadhaarNumber).trim() : null;
      p.role = p.role && String(p.role).trim() ? String(p.role).trim() : null;
      p.area = p.area && String(p.area).trim() ? String(p.area).trim() : null;
      p.boothNo = p.boothNo && String(p.boothNo).trim() ? String(p.boothNo).trim() : null;
      p.panchayat = p.panchayat && String(p.panchayat).trim() ? String(p.panchayat).trim() : null;
      p.village = p.village && String(p.village).trim() ? String(p.village).trim() : null;
      const dobVal = p.dateOfBirth ?? p.dob;
      const cleanDob = dobVal && String(dobVal).trim() ? String(dobVal).trim() : null;
      p.dateOfBirth = cleanDob;
      p.dob = cleanDob;
      p.remarks = p.remarks && String(p.remarks).trim() ? String(p.remarks).trim() : null;

      // Remove non-schema fields if passed
      delete p.fatherName;
      delete p.nameTa;
      delete p.tamilName;

      return p;
    });

    // Check for duplicates within the uploaded batch (Aadhaar, Voter ID, Member ID)
    // Note: Phone numbers are allowed to be duplicate across multiple cadres (e.g., family members)
    const seenAadhaars = new Map<string, string>();
    const seenVoterIds = new Map<string, string>();
    const seenMemberIds = new Map<string, string>();
    const intraBatchDuplicates: any[] = [];

    for (const p of sanitizedPayloads) {
      const reasons: string[] = [];
      if (p.aadhaarNumber) {
        if (seenAadhaars.has(p.aadhaarNumber)) {
          reasons.push(`Aadhaar duplicate with ${seenAadhaars.get(p.aadhaarNumber)}`);
        } else {
          seenAadhaars.set(p.aadhaarNumber, p.name);
        }
      }
      if (p.voterId) {
        if (seenVoterIds.has(p.voterId)) {
          reasons.push(`Voter ID duplicate with ${seenVoterIds.get(p.voterId)}`);
        } else {
          seenVoterIds.set(p.voterId, p.name);
        }
      }
      if (p.memberId) {
        if (seenMemberIds.has(p.memberId)) {
          reasons.push(`Member ID duplicate with ${seenMemberIds.get(p.memberId)}`);
        } else {
          seenMemberIds.set(p.memberId, p.name);
        }
      }
      if (reasons.length > 0) {
        intraBatchDuplicates.push({
          name: p.name || 'Unknown',
          phone: p.phone || '-',
          aadhaarNumber: p.aadhaarNumber || '-',
          voterId: p.voterId || '-',
          reason: reasons.join(', '),
        });
      }
    }

    if (intraBatchDuplicates.length > 0) {
      throw new BadRequestException({
        message: 'Duplicate records found in the uploaded file',
        duplicates: intraBatchDuplicates,
      });
    }

    const aadhaars = sanitizedPayloads.map((p) => p.aadhaarNumber).filter(Boolean);
    const voterIds = sanitizedPayloads.map((p) => p.voterId).filter(Boolean);
    const memberIds = sanitizedPayloads.map((p) => p.memberId).filter(Boolean);

    const orConditions: any[] = [];
    if (aadhaars.length > 0)
      orConditions.push({ aadhaarNumber: { in: aadhaars } });
    if (voterIds.length > 0) orConditions.push({ voterId: { in: voterIds } });
    if (memberIds.length > 0) orConditions.push({ memberId: { in: memberIds } });

    if (orConditions.length > 0) {
      const existingRecords = await this.prisma.cadre.findMany({
        where: { OR: orConditions },
        select: {
          name: true,
          phone: true,
          aadhaarNumber: true,
          voterId: true,
          memberId: true,
          level: true,
          unionId: true,
          homeKilaiId: true,
        },
      });

      if (existingRecords.length > 0) {
        const duplicates = [];

        for (const payload of sanitizedPayloads) {
          const matching = existingRecords.find(
            (r) =>
              (payload.aadhaarNumber &&
                r.aadhaarNumber === payload.aadhaarNumber) ||
              (payload.voterId && r.voterId === payload.voterId) ||
              (payload.memberId && r.memberId === payload.memberId),
          );

          if (matching) {
            const reason = [];
            if (
              payload.aadhaarNumber &&
              matching.aadhaarNumber === payload.aadhaarNumber
            )
              reason.push('Aadhaar');
            if (payload.voterId && matching.voterId === payload.voterId)
              reason.push('Voter ID');
            if (payload.memberId && matching.memberId === payload.memberId)
              reason.push('Member ID');

            duplicates.push({
              name: payload.name || 'Unknown',
              phone: payload.phone || '-',
              aadhaarNumber: payload.aadhaarNumber || '-',
              voterId: payload.voterId || '-',
              reason: `${reason.join(', ')} already exists in database`,
            });
          }
        }

        if (duplicates.length > 0) {
          throw new BadRequestException({
            message: 'Duplicate records found',
            duplicates,
          });
        }
      }
    }

    const bilingualCache = new Map<string, { name: string; translations: any }>();
    const baseTimestamp = Date.now();
    for (let i = 0; i < sanitizedPayloads.length; i++) {
      const p = sanitizedPayloads[i];
      const rawPayload = payloads[i] || {};
      const explicitTaName =
        rawPayload.nameTa ?? rawPayload.tamilName ?? rawPayload.translations?.ta?.name ?? '';
      const cacheKey = `${p.name}|${explicitTaName}`;
      let resolved = bilingualCache.get(cacheKey);
      if (!resolved) {
        resolved = await this.resolveBilingualName(p.name, explicitTaName, p.translations);
        bilingualCache.set(cacheKey, resolved);
      }
      p.name = resolved.name;
      p.translations = resolved.translations;
      // Stagger createdAt by 1ms per row so bulk imports preserve spreadsheet order under desc sort
      if (p.createdAt === undefined) {
        p.createdAt = new Date(baseTimestamp - i);
      }
    }

    const result = await this.prisma.cadre.createMany({
      data: sanitizedPayloads,
    });

    return { message: 'Cadres imported successfully', count: result.count };
  }

  async findAll(query: any, user?: any) {
    const {
      level,
      districtId,
      districtGroup,
      unionId,
      kilaiId,
      search,
      limit,
      isWing,
      wingId,
    } = query;
    const where: any = {};
    const andConditions: any[] = [];

    if (level) where.level = level;
    if (districtId) where.districtId = districtId;
    if (districtGroup) where.districtGroup = districtGroup;
    if (unionId) where.unionId = unionId;
    if (kilaiId) where.kilaiId = kilaiId;

    if (search && search.trim()) {
      const cleanSearch = search.trim();
      const digitsOnly = cleanSearch.replace(/\s+/g, '');
      const kilaiScoped = isKilaiScopedUser(user);
      const piiConditions: any[] = [
        { phone: { contains: cleanSearch, mode: 'insensitive' } },
        { voterId: { contains: cleanSearch, mode: 'insensitive' } },
        { memberId: { contains: cleanSearch, mode: 'insensitive' } },
      ];
      if (digitsOnly && digitsOnly !== cleanSearch) {
        piiConditions.push({ phone: { contains: digitsOnly, mode: 'insensitive' } });
      }

      const searchOr: any[] = [
        { name: { contains: cleanSearch, mode: 'insensitive' } },
        { role: { contains: cleanSearch, mode: 'insensitive' } },
        { homeKilai: { name: { contains: cleanSearch, mode: 'insensitive' } } },
        { union: { name: { contains: cleanSearch, mode: 'insensitive' } } },
        { district: { name: { contains: cleanSearch, mode: 'insensitive' } } },
        { wing: { name: { contains: cleanSearch, mode: 'insensitive' } } },
        ...(kilaiScoped
          ? user?.homeKilaiId
              ? [
                  {
                    AND: [
                      { level: 'KILAI', homeKilaiId: user.homeKilaiId },
                      { OR: piiConditions },
                    ],
                  },
                ]
              : []
          : piiConditions),
      ];
      andConditions.push({ OR: searchOr });
    }

    if (isWing === 'true') {
      where.role = { in: ['COORDINATOR', 'CO_COORDINATOR'] };
      if (wingId) where.wingId = wingId;
    } else if (isWing === 'false') {
      andConditions.push({
        OR: [
          { role: null },
          { role: { notIn: ['COORDINATOR', 'CO_COORDINATOR'] } }
        ],
      });
    } else if (isWing === 'all' || (search && search.trim())) {
      // Allow all cadres (both general and wing administrators) when searching or when isWing='all'
      if (wingId) where.wingId = wingId;
    } else {
      andConditions.push({
        OR: [
          { role: null },
          { role: { notIn: ['COORDINATOR', 'CO_COORDINATOR'] } }
        ],
      });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    const limitNum = limit ? parseInt(limit, 10) : undefined;

    const cadres = await this.prisma.cadre.findMany({
      where,
      ...(limitNum && { take: limitNum }),
      include: {
        wing: true,
        user: {
          include: {
            role: true,
          },
        },
        union: true,
        homeKilai: true,
        district: true,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });

    const LEVEL_WEIGHTS: Record<string, number> = {
      DISTRICT: 1,
      GROUP: 2,
      UNION: 3,
      KILAI: 4,
    };

    return cadres.sort((a, b) => {
      if (isWing === 'true') {
        const wingOrderA = (a as any).wing?.order || 999;
        const wingOrderB = (b as any).wing?.order || 999;
        if (wingOrderA !== wingOrderB) return wingOrderA - wingOrderB;
      }

      const levelA = LEVEL_WEIGHTS[a.level] || 99;
      const levelB = LEVEL_WEIGHTS[b.level] || 99;

      if (levelA !== levelB) {
        return levelA - levelB;
      }

      const roleA = getRoleRank(a.role);
      const roleB = getRoleRank(b.role);

      if (roleA !== roleB) {
        return roleA - roleB;
      }

      // If roles are identical, sort by sequential position and deterministic tie-breaker!
      return compareCadrePositionAndTieBreaker(a, b);
    });
  }

  async reorderPositions(payload: { items?: { id: string; position: number }[]; cadreIds?: string[] }) {
    const items = payload.items || (payload.cadreIds ? payload.cadreIds.map((id, index) => ({ id, position: index + 1 })) : []);
    if (!items || items.length === 0) {
      throw new BadRequestException('No items provided for reordering');
    }

    // Verify all items exist and belong to valid multi-member roles
    const cadres = await this.prisma.cadre.findMany({
      where: { id: { in: items.map((i) => i.id) } },
      select: { id: true, role: true },
    });

    for (const cadre of cadres) {
      if (!isMultiMemberRole(cadre.role)) {
        throw new BadRequestException(
          `Cadre with role '${cadre.role}' cannot be manually reordered. Positions can only be set for multi-member roles (Deputy Secretary, Co-coordinator, Executive Committee Member).`
        );
      }
    }

    await this.prisma.$transaction(
      items.map((item) =>
        this.prisma.cadre.update({
          where: { id: item.id },
          data: { position: item.position },
        })
      )
    );

    return { message: 'Cadre positions updated successfully', success: true };
  }

  async assertCadresInKilai(cadreIds: string[], user: any) {
    if (!user || user.role === 'SUPER_ADMIN') return;
    const isKilaiScoped =
      user.scopeLevel === 'KILAI' ||
      user.role === 'KILAI_SECRETARY' ||
      user.role === 'KILAI_LEADER';
    if (!isKilaiScoped) return;

    if (!user.homeKilaiId) {
      throw new ForbiddenException('User is not assigned to a Kilai');
    }

    const cadres = await this.prisma.cadre.findMany({
      where: { id: { in: cadreIds } },
      select: { id: true, homeKilaiId: true, level: true },
    });

    if (cadres.length !== cadreIds.length) {
      throw new NotFoundException('One or more cadres not found');
    }

    const unauthorized = cadres.some(
      (c) => c.homeKilaiId !== user.homeKilaiId || c.level !== 'KILAI',
    );
    if (unauthorized) {
      throw new ForbiddenException('You can only modify administrators in your own Kilai');
    }
  }

  async findOne(id: string) {
    const cadre = await this.prisma.cadre.findUnique({
      where: { id },
      include: {
        district: true,
        union: true,
        homeKilai: true,
        wing: true,
        officeBearerRoles: true,
      },
    });
    if (!cadre) throw new NotFoundException('Cadre not found');
    return cadre;
  }

  async update(id: string, payload: any) {
    const cadre = await this.prisma.cadre.findUnique({ where: { id } });
    if (!cadre) throw new NotFoundException('Cadre not found');

    const explicitTaName =
      payload?.nameTa ?? payload?.tamilName ?? payload?.translations?.ta?.name;
    const sanitized = await this.sanitizePayload(payload, true);

    await this.checkDuplicates(sanitized, id);

    if (sanitized.wingId && (sanitized.role !== cadre.role || sanitized.wingId !== cadre.wingId)) {
      await this.validateWingLimits({ ...cadre, ...sanitized }, id);
    }

    if (sanitized.name !== undefined || explicitTaName !== undefined) {
      const targetName = sanitized.name !== undefined ? sanitized.name : cadre.name;
      const nameChanged =
        sanitized.name !== undefined &&
        sanitized.name.trim().toLowerCase() !== (cadre.name || '').trim().toLowerCase();
      const existingTa = !nameChanged
        ? (cadre.translations as any)?.ta?.name
        : undefined;
      const bilingual = await this.resolveBilingualName(
        targetName,
        explicitTaName !== undefined ? explicitTaName : existingTa,
        sanitized.translations || cadre.translations,
      );
      sanitized.name = bilingual.name;
      sanitized.translations = bilingual.translations;
    }

    try {
      return await this.prisma.cadre.update({
        where: { id },
        data: sanitized,
      });
    } catch (error: any) {
      if (error.code === 'P2002') {
        const target = Array.isArray(error.meta?.target)
          ? error.meta.target.join(', ')
          : (error.meta?.target || 'field');
        throw new BadRequestException(`A cadre with this ${target} already exists.`);
      }
      if (error.code === 'P2003') {
        throw new BadRequestException('Invalid reference: selected organization or unit does not exist.');
      }
      throw error;
    }
  }

  async remove(id: string) {
    const cadre = await this.prisma.cadre.findUnique({ where: { id } });
    if (!cadre) throw new NotFoundException('Cadre not found');

    return this.prisma.cadre.delete({ where: { id } });
  }

  async move(id: string, payload: any) {
    const cadre = await this.prisma.cadre.findUnique({
      where: { id },
      include: { officeBearerRoles: true },
    });
    if (!cadre) throw new NotFoundException('Cadre not found');

    const {
      role,
      level,
      districtId,
      districtGroup,
      unionId,
      homeKilaiId,
      wingId,
      panchayat,
      village,
      area,
      boothNo,
    } = payload;

    // Validate wing limits if moving into or within a wing
    if (wingId) {
      await this.validateWingLimits(
        {
          wingId,
          role: role !== undefined ? role : cadre.role,
          level: level || cadre.level,
          districtId: districtId !== undefined ? districtId : cadre.districtId,
          unionId: unionId !== undefined ? unionId : cadre.unionId,
        },
        id
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Update cadre
      const updatedCadre = await tx.cadre.update({
        where: { id },
        data: {
          role: role !== undefined ? (role ? String(role).trim() : null) : cadre.role,
          level: level || cadre.level,
          districtId: districtId !== undefined ? (districtId ? String(districtId).trim() : null) : cadre.districtId,
          districtGroup: districtGroup !== undefined ? districtGroup : cadre.districtGroup,
          unionId: unionId !== undefined ? (unionId ? String(unionId).trim() : null) : cadre.unionId,
          homeKilaiId: homeKilaiId !== undefined ? (homeKilaiId ? String(homeKilaiId).trim() : null) : cadre.homeKilaiId,
          wingId: wingId !== undefined ? (wingId ? String(wingId).trim() : null) : cadre.wingId,
          panchayat: panchayat !== undefined ? (panchayat ? String(panchayat).trim() : null) : cadre.panchayat,
          village: village !== undefined ? (village ? String(village).trim() : null) : cadre.village,
          area: area !== undefined ? (area ? String(area).trim() : null) : cadre.area,
          boothNo: boothNo !== undefined ? (boothNo ? String(boothNo).trim() : null) : cadre.boothNo,
        },
        include: {
          district: true,
          union: true,
          homeKilai: true,
          wing: true,
          officeBearerRoles: true,
        },
      });

      // 2. If cadre had officeBearerRoles in Kilai, sync or cleanup
      if (cadre.officeBearerRoles && cadre.officeBearerRoles.length > 0) {
        for (const ob of cadre.officeBearerRoles) {
          if (level && level !== 'KILAI') {
            await tx.officeBearer.delete({ where: { id: ob.id } }).catch(() => null);
          } else if (homeKilaiId && homeKilaiId !== ob.kilaiId) {
            await tx.officeBearer.update({
              where: { id: ob.id },
              data: { kilaiId: homeKilaiId },
            }).catch(() => null);
          }
        }
      }

      return updatedCadre;
    });
  }

  async swap(payload: {
    cadreAId: string;
    cadreBId: string;
    roleA?: string;
    roleB?: string;
    swapAssignments?: boolean;
  }) {
    const { cadreAId, cadreBId, roleA, roleB, swapAssignments = true } = payload;
    if (!cadreAId || !cadreBId) {
      throw new BadRequestException('Both cadreAId and cadreBId are required for a swap.');
    }
    if (cadreAId === cadreBId) {
      throw new BadRequestException('Cannot swap a cadre with themselves.');
    }

    return this.prisma.$transaction(async (tx) => {
      const cadreA = await tx.cadre.findUnique({
        where: { id: cadreAId },
        include: { officeBearerRoles: true },
      });
      const cadreB = await tx.cadre.findUnique({
        where: { id: cadreBId },
        include: { officeBearerRoles: true },
      });

      if (!cadreA) throw new NotFoundException(`Cadre with ID ${cadreAId} not found.`);
      if (!cadreB) throw new NotFoundException(`Cadre with ID ${cadreBId} not found.`);

      // Target roles: Cadre A gets Cadre B's role (or explicit roleA), Cadre B gets Cadre A's role (or explicit roleB)
      const targetRoleA = roleA !== undefined ? (roleA ? String(roleA).trim() : null) : cadreB.role;
      const targetRoleB = roleB !== undefined ? (roleB ? String(roleB).trim() : null) : cadreA.role;

      // Target assignments
      const targetAssignmentA = swapAssignments
        ? {
            level: cadreB.level,
            districtId: cadreB.districtId,
            districtGroup: cadreB.districtGroup,
            unionId: cadreB.unionId,
            homeKilaiId: cadreB.homeKilaiId,
            wingId: cadreB.wingId,
            panchayat: cadreB.panchayat,
            village: cadreB.village,
            area: cadreB.area,
            boothNo: cadreB.boothNo,
          }
        : {
            level: cadreA.level,
            districtId: cadreA.districtId,
            districtGroup: cadreA.districtGroup,
            unionId: cadreA.unionId,
            homeKilaiId: cadreA.homeKilaiId,
            wingId: cadreA.wingId,
            panchayat: cadreA.panchayat,
            village: cadreA.village,
            area: cadreA.area,
            boothNo: cadreA.boothNo,
          };

      const targetAssignmentB = swapAssignments
        ? {
            level: cadreA.level,
            districtId: cadreA.districtId,
            districtGroup: cadreA.districtGroup,
            unionId: cadreA.unionId,
            homeKilaiId: cadreA.homeKilaiId,
            wingId: cadreA.wingId,
            panchayat: cadreA.panchayat,
            village: cadreA.village,
            area: cadreA.area,
            boothNo: cadreA.boothNo,
          }
        : {
            level: cadreB.level,
            districtId: cadreB.districtId,
            districtGroup: cadreB.districtGroup,
            unionId: cadreB.unionId,
            homeKilaiId: cadreB.homeKilaiId,
            wingId: cadreB.wingId,
            panchayat: cadreB.panchayat,
            village: cadreB.village,
            area: cadreB.area,
            boothNo: cadreB.boothNo,
          };

      // Validate wing limits excluding both cadres
      if (targetAssignmentA.wingId) {
        await this.validateWingLimitsExcluding(
          tx,
          {
            wingId: targetAssignmentA.wingId,
            role: targetRoleA,
            level: targetAssignmentA.level,
            districtId: targetAssignmentA.districtId,
            unionId: targetAssignmentA.unionId,
          },
          [cadreAId, cadreBId]
        );
      }

      if (targetAssignmentB.wingId) {
        await this.validateWingLimitsExcluding(
          tx,
          {
            wingId: targetAssignmentB.wingId,
            role: targetRoleB,
            level: targetAssignmentB.level,
            districtId: targetAssignmentB.districtId,
            unionId: targetAssignmentB.unionId,
          },
          [cadreAId, cadreBId]
        );
      }

      // Execute updates (swapping roles and their respective position slots)
      const updatedA = await tx.cadre.update({
        where: { id: cadreAId },
        data: {
          role: targetRoleA,
          position: cadreB.position,
          ...targetAssignmentA,
        },
        include: {
          district: true,
          union: true,
          homeKilai: true,
          wing: true,
        },
      });

      const updatedB = await tx.cadre.update({
        where: { id: cadreBId },
        data: {
          role: targetRoleB,
          position: cadreA.position,
          ...targetAssignmentB,
        },
        include: {
          district: true,
          union: true,
          homeKilai: true,
          wing: true,
        },
      });

      // Handle officeBearer records if any
      if (swapAssignments) {
        for (const obA of cadreA.officeBearerRoles || []) {
          await tx.officeBearer.update({
            where: { id: obA.id },
            data: { cadreId: cadreBId },
          }).catch(() => null);
        }
        for (const obB of cadreB.officeBearerRoles || []) {
          await tx.officeBearer.update({
            where: { id: obB.id },
            data: { cadreId: cadreAId },
          }).catch(() => null);
        }
      }

      return {
        message: 'Cadres swapped successfully',
        cadreA: updatedA,
        cadreB: updatedB,
      };
    });
  }

  private async validateWingLimitsExcluding(
    tx: any,
    payload: any,
    excludeIds: string[]
  ) {
    const { wingId, role, level, districtId, unionId } = payload;
    if (!wingId || !role || !level) return;

    const count = await tx.cadre.count({
      where: {
        wingId,
        role,
        level,
        ...(level === 'DISTRICT' && districtId ? { districtId } : {}),
        ...(level === 'UNION' && unionId ? { unionId } : {}),
        id: { notIn: excludeIds },
      },
    });

    if (role === 'COORDINATOR' && count >= 1) {
      throw new BadRequestException('A Coordinator already exists for this wing at this level.');
    }
    if (role === 'CO_COORDINATOR' && count >= 10) {
      throw new BadRequestException('Maximum of 10 Co-coordinators are allowed for this wing at this level.');
    }
  }
}
