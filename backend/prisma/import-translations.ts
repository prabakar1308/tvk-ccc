import * as fs from 'fs';
import * as path from 'path';
import { createPrismaForScript } from './db-env';

const { prisma, isUat } = createPrismaForScript();

// Zero-dependency CSV line parser
function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++; // skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

async function main() {
  const customArgPath = process.argv.slice(2).find((a) => !a.startsWith('--'));
  const defaultTamilPath = path.join(
    __dirname,
    isUat ? 'translations-export-uat-tamil.csv' : 'translations-export-tamil.csv',
  );
  const defaultExportPath = path.join(
    __dirname,
    isUat ? 'translations-export-uat.csv' : 'translations-export.csv',
  );
  const csvPath = customArgPath
    ? path.resolve(customArgPath)
    : fs.existsSync(defaultTamilPath)
      ? defaultTamilPath
      : defaultExportPath;

  if (!fs.existsSync(csvPath)) {
    console.error(`❌ CSV file not found at: ${csvPath}`);
    console.log('Run export-translations.ts first or pass the CSV path as an argument.');
    process.exit(1);
  }

  console.log(`Reading CSV file: ${csvPath}`);
  const fileContent = fs.readFileSync(csvPath, 'utf-8').replace(/^\uFEFF/, '');
  const lines = fileContent.split(/\r?\n/).filter((line) => line.trim() !== '');

  // Skip header
  const dataLines = lines.slice(1);
  console.log(`Found ${dataLines.length} records to process.`);

  let successCount = 0;

  for (let i = 0; i < dataLines.length; i++) {
    const row = parseCsvLine(dataLines[i]);
    if (row.length < 4) continue;

    const [modelTypeRaw, idRaw, englishNameRaw, tamilNameRaw] = row;
    const modelType = modelTypeRaw.trim();
    const id = idRaw.trim();
    const englishName = englishNameRaw.trim();
    const tamilName = tamilNameRaw.trim();

    // Only update if a Tamil name was provided
    if (!id || !tamilName) {
      continue;
    }

    try {
      let currentTranslations: any = {};

      switch (modelType) {
        case 'District': {
          const d = await prisma.district.findUnique({ where: { id } });
          if (!d) {
            console.warn(`District not found: ${id}`);
            continue;
          }
          currentTranslations = (d.translations as any) || {};
          currentTranslations.en = { ...currentTranslations.en, name: currentTranslations.en?.name || englishName || d.name };
          currentTranslations.ta = { ...currentTranslations.ta, name: tamilName };
          await prisma.district.update({ where: { id }, data: { translations: currentTranslations } });
          break;
        }

        case 'Union': {
          const u = await prisma.union.findUnique({ where: { id } });
          if (!u) {
            console.warn(`Union not found: ${id}`);
            continue;
          }
          currentTranslations = (u.translations as any) || {};
          currentTranslations.en = { ...currentTranslations.en, name: currentTranslations.en?.name || englishName || u.name };
          currentTranslations.ta = { ...currentTranslations.ta, name: tamilName };
          await prisma.union.update({ where: { id }, data: { translations: currentTranslations } });
          break;
        }

        case 'Kilai': {
          const k = await prisma.kilai.findUnique({ where: { id } });
          if (!k) {
            console.warn(`Kilai not found: ${id}`);
            continue;
          }
          currentTranslations = (k.translations as any) || {};
          currentTranslations.en = { ...currentTranslations.en, name: currentTranslations.en?.name || englishName || k.name };
          currentTranslations.ta = { ...currentTranslations.ta, name: tamilName };
          await prisma.kilai.update({ where: { id }, data: { translations: currentTranslations } });
          break;
        }

        case 'Booth': {
          const b = await prisma.booth.findUnique({ where: { id } });
          if (!b) {
            console.warn(`Booth not found: ${id}`);
            continue;
          }
          currentTranslations = (b.translations as any) || {};
          currentTranslations.en = { ...currentTranslations.en, name: currentTranslations.en?.name || englishName || b.name };
          currentTranslations.ta = { ...currentTranslations.ta, name: tamilName };
          await prisma.booth.update({ where: { id }, data: { translations: currentTranslations } });
          break;
        }

        case 'Cadre': {
          const c = await prisma.cadre.findUnique({ where: { id } });
          if (!c) {
            console.warn(`Cadre not found: ${id}`);
            continue;
          }
          currentTranslations = (c.translations as any) || {};
          currentTranslations.en = { ...currentTranslations.en, name: currentTranslations.en?.name || englishName || c.name };
          currentTranslations.ta = { ...currentTranslations.ta, name: tamilName };
          await prisma.cadre.update({ where: { id }, data: { translations: currentTranslations } });
          break;
        }

        default:
          console.warn(`Unknown model type: ${modelType} for ID ${id}`);
          continue;
      }

      successCount++;
    } catch (error) {
      console.error(`Error updating ${modelType} with ID ${id}:`, error);
    }
  }

  console.log(`\n✅ Successfully updated ${successCount} records with Tamil translations from the CSV!`);
}

main()
  .catch((e) => {
    console.error('❌ Script failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
