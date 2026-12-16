import { BadRequestException, NotFoundException } from '@nestjs/common';
import { KilaisService } from './kilais.service';

describe('KilaisService - bulkUpdateCadres', () => {
  let service: KilaisService;
  let mockPrisma: any;
  let mockI18n: any;

  const kilaiId = '048221f0-f0fa-41db-b7e1-bcba05e37c93';

  beforeEach(() => {
    mockPrisma = {
      kilai: {
        findUnique: jest.fn(),
      },
      cadre: {
        findMany: jest.fn(),
        update: jest.fn((args) => Promise.resolve(args)),
      },
      $transaction: jest.fn((ops: Promise<any>[]) => Promise.all(ops)),
    };
    mockI18n = {
      translate: jest.fn(),
    };
    service = new KilaisService(mockPrisma, mockI18n);
  });

  it('throws NotFoundException when Kilai does not exist', async () => {
    mockPrisma.kilai.findUnique.mockResolvedValue(null);

    await expect(
      service.bulkUpdateCadres(kilaiId, { fields: { boothNo: '12' } }),
    ).rejects.toThrow(NotFoundException);
  });

  it('updates selected fields across all Kilai cadres when cadreIds is omitted and syncs area', async () => {
    mockPrisma.kilai.findUnique.mockResolvedValue({ id: kilaiId });
    mockPrisma.cadre.findMany.mockResolvedValue([
      {
        id: 'cadre-1',
        boothNo: '10',
        panchayat: 'OldPanchayat',
        village: 'OldVillage',
        area: 'OldPanchayat, OldVillage',
        remarks: null,
      },
      {
        id: 'cadre-2',
        boothNo: null,
        panchayat: 'OldPanchayat',
        village: 'OtherVillage',
        area: 'OldPanchayat, OtherVillage',
        remarks: null,
      },
    ]);

    const res = await service.bulkUpdateCadres(kilaiId, {
      fields: {
        boothNo: '45',
        panchayat: 'Vadalur',
      },
    });

    expect(res).toEqual({
      success: true,
      kilaiId,
      updatedCount: 2,
    });
    expect(mockPrisma.cadre.update).toHaveBeenCalledTimes(2);
    expect(mockPrisma.cadre.update).toHaveBeenNthCalledWith(1, {
      where: { id: 'cadre-1' },
      data: {
        boothNo: '45',
        panchayat: 'Vadalur',
        area: 'Vadalur, OldVillage',
      },
    });
    expect(mockPrisma.cadre.update).toHaveBeenNthCalledWith(2, {
      where: { id: 'cadre-2' },
      data: {
        boothNo: '45',
        panchayat: 'Vadalur',
        area: 'Vadalur, OtherVillage',
      },
    });
  });

  it('updates per-cadre items and rejects cadres outside the Kilai', async () => {
    mockPrisma.kilai.findUnique.mockResolvedValue({ id: kilaiId });
    mockPrisma.cadre.findMany.mockResolvedValue([
      {
        id: 'cadre-1',
        boothNo: null,
        panchayat: 'Vadalur',
        village: null,
        area: 'Vadalur',
        remarks: null,
      },
    ]);

    const res = await service.bulkUpdateCadres(kilaiId, {
      items: [
        {
          cadreId: 'cadre-1',
          village: 'East Street',
          boothNo: '12, 13',
        },
      ],
    });

    expect(res.updatedCount).toBe(1);
    expect(mockPrisma.cadre.update).toHaveBeenCalledWith({
      where: { id: 'cadre-1' },
      data: {
        village: 'East Street',
        boothNo: '12, 13',
        area: 'Vadalur, East Street',
      },
    });

    await expect(
      service.bulkUpdateCadres(kilaiId, {
        items: [{ cadreId: 'other-kilai-cadre', boothNo: '99' }],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects empty fields or empty cadreIds', async () => {
    mockPrisma.kilai.findUnique.mockResolvedValue({ id: kilaiId });
    mockPrisma.cadre.findMany.mockResolvedValue([
      {
        id: 'cadre-1',
        boothNo: null,
        panchayat: null,
        village: null,
        area: null,
        remarks: null,
      },
    ]);

    await expect(
      service.bulkUpdateCadres(kilaiId, { fields: {} }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.bulkUpdateCadres(kilaiId, {
        cadreIds: [],
        fields: { boothNo: '10' },
      }),
    ).rejects.toThrow(BadRequestException);
  });
});

describe('KilaisService - findOne EC member ordering stability', () => {
  let service: KilaisService;
  let mockPrisma: any;
  let mockI18n: any;

  const kilaiId = '048221f0-f0fa-41db-b7e1-bcba05e37c93';

  beforeEach(() => {
    mockPrisma = {
      kilai: {
        findUnique: jest.fn(),
      },
      cadre: {
        findMany: jest.fn(),
      },
    };
    mockI18n = {
      translate: jest.fn(),
    };
    service = new KilaisService(mockPrisma, mockI18n);
  });

  it('uses deterministic orderBy and keeps EC members in stable order regardless of DB heap order', async () => {
    mockPrisma.kilai.findUnique.mockResolvedValue({
      id: kilaiId,
      name: 'Test Kilai',
      unionId: null,
      union: null,
    });

    const sharedCreatedAt = new Date('2026-11-18T10:00:00.000Z');
    // Simulate PostgreSQL MVCC returning an updated EC member (ec-a) at the end of the array
    mockPrisma.cadre.findMany.mockResolvedValue([
      {
        id: 'ec-b',
        level: 'KILAI',
        role: 'Executive Committee Member',
        position: 0,
        createdAt: sharedCreatedAt,
        officeBearerRoles: [],
      },
      {
        id: 'sec-1',
        level: 'KILAI',
        role: 'Secretary',
        position: 0,
        createdAt: sharedCreatedAt,
        officeBearerRoles: [],
      },
      {
        id: 'ec-c',
        level: 'KILAI',
        role: 'Executive Committee Member',
        position: 0,
        createdAt: sharedCreatedAt,
        officeBearerRoles: [],
      },
      {
        id: 'ec-a',
        level: 'KILAI',
        role: 'Executive Committee Member',
        position: 0,
        createdAt: sharedCreatedAt,
        officeBearerRoles: [],
      },
    ]);

    const res = await service.findOne(kilaiId);

    expect(mockPrisma.cadre.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
    );
    expect(res.kilaiCadres.map((c: any) => c.id)).toEqual([
      'sec-1',
      'ec-a',
      'ec-b',
      'ec-c',
    ]);
  });

  it('orders positioned EC members by position first, then unpositioned ones deterministically', async () => {
    mockPrisma.kilai.findUnique.mockResolvedValue({
      id: kilaiId,
      name: 'Test Kilai',
      unionId: null,
      union: null,
    });

    const older = new Date('2026-11-18T09:00:00.000Z');
    const newer = new Date('2026-11-18T10:00:00.000Z');
    mockPrisma.cadre.findMany.mockResolvedValue([
      {
        id: 'ec-unpos-old',
        level: 'KILAI',
        role: 'Executive Committee Member',
        position: 0,
        createdAt: older,
        officeBearerRoles: [],
      },
      {
        id: 'ec-pos-2',
        level: 'KILAI',
        role: 'Executive Committee Member',
        position: 2,
        createdAt: older,
        officeBearerRoles: [],
      },
      {
        id: 'ec-unpos-new',
        level: 'KILAI',
        role: 'Executive Committee Member',
        position: 0,
        createdAt: newer,
        officeBearerRoles: [],
      },
      {
        id: 'ec-pos-1',
        level: 'KILAI',
        role: 'Executive Committee Member',
        position: 1,
        createdAt: newer,
        officeBearerRoles: [],
      },
    ]);

    const res = await service.findOne(kilaiId);

    expect(res.kilaiCadres.map((c: any) => c.id)).toEqual([
      'ec-pos-1',
      'ec-pos-2',
      'ec-unpos-new',
      'ec-unpos-old',
    ]);
  });
});
