import { CadreService, compareCadrePositionAndTieBreaker } from './cadre.service';

describe('CadreService', () => {
  let service: CadreService;
  let mockPrisma: any;
  let mockI18n: any;

  beforeEach(() => {
    mockPrisma = {
      cadre: {
        findMany: jest.fn(),
        createMany: jest.fn(),
      },
    };
    mockI18n = {
      transliterate: jest.fn(async (val: string) => val),
    };
    service = new CadreService(mockPrisma, mockI18n);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('compareCadrePositionAndTieBreaker keeps same-position EC members deterministically ordered', () => {
    const sameCreatedAt = new Date('2026-11-18T10:00:00.000Z');
    const items = [
      { id: 'ec-3', position: 0, createdAt: sameCreatedAt },
      { id: 'ec-1', position: 0, createdAt: sameCreatedAt },
      { id: 'ec-2', position: 0, createdAt: sameCreatedAt },
    ];

    const sorted = [...items].sort(compareCadrePositionAndTieBreaker);
    expect(sorted.map((i) => i.id)).toEqual(['ec-1', 'ec-2', 'ec-3']);
  });

  it('findAll queries with deterministic tie-breaker and preserves EC order across updates', async () => {
    const sameCreatedAt = new Date('2026-11-18T10:00:00.000Z');
    mockPrisma.cadre.findMany.mockResolvedValue([
      { id: 'ec-2', level: 'KILAI', role: 'Executive Committee Member', position: 0, createdAt: sameCreatedAt },
      { id: 'ec-1', level: 'KILAI', role: 'Executive Committee Member', position: 0, createdAt: sameCreatedAt },
    ]);

    const res = await service.findAll({ level: 'KILAI' });
    expect(mockPrisma.cadre.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
    );
    expect(res.map((c: any) => c.id)).toEqual(['ec-1', 'ec-2']);
  });

  it('createBulk staggers createdAt timestamps to preserve spreadsheet order', async () => {
    mockPrisma.cadre.findMany.mockResolvedValue([]);
    mockPrisma.cadre.createMany.mockResolvedValue({ count: 3 });

    await service.createBulk([
      { name: 'EC One', role: 'Executive Committee Member', level: 'KILAI' },
      { name: 'EC Two', role: 'Executive Committee Member', level: 'KILAI' },
      { name: 'EC Three', role: 'Executive Committee Member', level: 'KILAI' },
    ]);

    const createManyArg = mockPrisma.cadre.createMany.mock.calls[0][0];
    const timestamps = createManyArg.data.map((d: any) => d.createdAt.getTime());
    expect(timestamps[0]).toBeGreaterThan(timestamps[1]);
    expect(timestamps[1]).toBeGreaterThan(timestamps[2]);
  });
});
