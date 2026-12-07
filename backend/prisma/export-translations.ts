import * as fs from 'fs';
import * as path from 'path';
import { createPrismaForScript } from './db-env';

const { prisma, isUat } = createPrismaForScript();

const args = process.argv.slice(2);
const cadresOnly = args.includes('--cadres-only');

function escapeCsv(value: string | null | undefined): string {
  if (!value) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function main() {
  console.log(`Starting export of records for translation (cadresOnly=${cadresOnly})...`);

  const csvRows: string[] = [];
  // CSV Header (first 4 columns match import-translations.ts)
  csvRows.push('ModelType,ID,EnglishName,TamilName,Context');

  if (!cadresOnly) {
    // 1. Export Districts
    const districts = await prisma.district.findMany({ orderBy: { name: 'asc' } });
    for (const district of districts) {
      const translations = (district.translations as any) || {};
      const taName = translations.ta?.name || '';
      csvRows.push(`District,${district.id},${escapeCsv(district.name)},${escapeCsv(taName)},`);
    }
    console.log(`Exported ${districts.length} Districts.`);

    // 2. Export Unions
    const unions = await prisma.union.findMany({ orderBy: { name: 'asc' } });
    for (const union of unions) {
      const translations = (union.translations as any) || {};
      const taName = translations.ta?.name || '';
      csvRows.push(`Union,${union.id},${escapeCsv(union.name)},${escapeCsv(taName)},${escapeCsv(union.unitType)}`);
    }
    console.log(`Exported ${unions.length} Unions.`);

    // 3. Export Kilais
    const kilais = await prisma.kilai.findMany({
      include: { union: { select: { name: true } }, panchayatRel: { select: { name: true } } },
      orderBy: { name: 'asc' },
    });
    for (const kilai of kilais) {
      const translations = (kilai.translations as any) || {};
      const taName = translations.ta?.name || '';
      const ctx = [kilai.union?.name, kilai.panchayatRel?.name || kilai.panchayat].filter(Boolean).join(' / ');
      csvRows.push(`Kilai,${kilai.id},${escapeCsv(kilai.name)},${escapeCsv(taName)},${escapeCsv(ctx)}`);
    }
    console.log(`Exported ${kilais.length} Kilais.`);

    // 4. Export Booths
    const booths = await prisma.booth.findMany({ orderBy: { boothNo: 'asc' } });
    for (const booth of booths) {
      const translations = (booth.translations as any) || {};
      const taName = translations.ta?.name || '';
      csvRows.push(`Booth,${booth.id},${escapeCsv(booth.name)},${escapeCsv(taName)},${escapeCsv(booth.boothNo)}`);
    }
    console.log(`Exported ${booths.length} Booths.`);
  }

  // 5. Export Cadres
  const cadres = await prisma.cadre.findMany({
    include: {
      union: { select: { name: true } },
      homeKilai: { select: { name: true } },
    },
    orderBy: [{ level: 'asc' }, { name: 'asc' }],
  });
  for (const cadre of cadres) {
    const translations = (cadre.translations as any) || {};
    const taName = translations.ta?.name || '';
    const ctx = [cadre.level, cadre.union?.name, cadre.homeKilai?.name, cadre.role].filter(Boolean).join(' / ');
    csvRows.push(`Cadre,${cadre.id},${escapeCsv(cadre.name)},${escapeCsv(taName)},${escapeCsv(ctx)}`);
  }
  console.log(`Exported ${cadres.length} Cadres.`);

  // Write with UTF-8 BOM so Microsoft Excel renders Tamil script properly
  const fileName = isUat ? 'translations-export-uat.csv' : 'translations-export.csv';
  const outputPath = path.join(__dirname, fileName);
  fs.writeFileSync(outputPath, '\uFEFF' + csvRows.join('\n'), 'utf-8');

  console.log(`\n✅ Successfully exported data to: ${outputPath}`);
  console.log('Open this CSV in Excel, edit the TamilName column, save it, and run import-translations.ts.');
}

main()
  .catch((e) => {
    console.error('❌ Script failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
