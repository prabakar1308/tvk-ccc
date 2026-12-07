import { translateRoleToTamil } from '../src/i18n/name-translations';
import { translateOrgUnitNameToTamil } from '../src/i18n/org-unit-translations';
import { I18nService } from '../src/i18n/i18n.service';
import { createPrismaForScript } from './db-env';

const { prisma } = createPrismaForScript();
const i18nService = new I18nService();

const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const onlyMissing = args.includes('--only-missing');
const entityArg = args.find((a) => a.startsWith('--entity='))?.split('=')[1]?.toLowerCase() || 'all';

const hasTamilScript = (val?: string | null) => Boolean(val && /[\u0B80-\u0BFF]/.test(val));

async function transliterateCached(
  cache: Map<string, string>,
  text: string,
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return '';
  const key = trimmed.toLowerCase();
  if (cache.has(key)) return cache.get(key)!;
  const translated = await i18nService.transliterate(trimmed, 'ta', 'en');
  cache.set(key, translated);
  return translated;
}

async function main() {
  console.log(
    `--- Synchronizing Names to Tamil (entity=${entityArg}, dryRun=${isDryRun}, onlyMissing=${onlyMissing}) ---`,
  );

  const translitCache = new Map<string, string>();
  let updatedCount = 0;
  let skippedCount = 0;

  // 1. Update Union Names & Contact Names
  if (entityArg === 'all' || entityArg === 'union') {
    const unions = await prisma.union.findMany();
    console.log(`\nFound ${unions.length} unions.`);
    for (const union of unions) {
      const currentTranslations = (union.translations as any) || {};
      const taTranslations = currentTranslations.ta || {};

      const taName =
        onlyMissing && hasTamilScript(taTranslations.name)
          ? taTranslations.name
          : translateOrgUnitNameToTamil(union.name);
      const taContact = union.contactName
        ? onlyMissing && hasTamilScript(taTranslations.contactName)
          ? taTranslations.contactName
          : await transliterateCached(translitCache, union.contactName)
        : taTranslations.contactName;

      const enName = currentTranslations.en?.name || union.name;
      const unchanged =
        taTranslations.name === taName &&
        taTranslations.contactName === taContact &&
        currentTranslations.en?.name === enName;

      if (unchanged) {
        skippedCount++;
        continue;
      }

      console.log(
        `[Union] "${union.name}": "${taTranslations.name || ''}" -> "${taName}"${
          union.contactName ? ` | Contact: "${taContact}"` : ''
        }`,
      );

      if (!isDryRun) {
        await prisma.union.update({
          where: { id: union.id },
          data: {
            translations: {
              ...currentTranslations,
              en: {
                ...(currentTranslations.en || {}),
                name: enName,
              },
              ta: {
                ...taTranslations,
                name: taName,
                ...(taContact ? { contactName: taContact } : {}),
              },
            },
          },
        });
      }
      updatedCount++;
    }
  }

  // 2. Update Cadres
  if (entityArg === 'all' || entityArg === 'cadre') {
    const cadres = await prisma.cadre.findMany();
    console.log(`\nFound ${cadres.length} cadres.`);
    for (const cadre of cadres) {
      const currentTranslations = (cadre.translations as any) || {};
      const taTranslations = currentTranslations.ta || {};

      const taName =
        onlyMissing && hasTamilScript(taTranslations.name)
          ? taTranslations.name
          : await transliterateCached(translitCache, cadre.name);
      const taRole = cadre.role
        ? onlyMissing && hasTamilScript(taTranslations.role)
          ? taTranslations.role
          : translateRoleToTamil(cadre.role)
        : taTranslations.role;

      const enName = currentTranslations.en?.name || cadre.name;
      const unchanged =
        taTranslations.name === taName &&
        taTranslations.role === taRole &&
        currentTranslations.en?.name === enName;

      if (unchanged) {
        skippedCount++;
        continue;
      }

      console.log(
        `[Cadre] "${cadre.name}": "${taTranslations.name || ''}" -> "${taName}" (${taRole || ''})`,
      );

      if (!isDryRun) {
        await prisma.cadre.update({
          where: { id: cadre.id },
          data: {
            translations: {
              ...currentTranslations,
              en: {
                ...(currentTranslations.en || {}),
                name: enName,
              },
              ta: {
                ...taTranslations,
                name: taName,
                ...(taRole ? { role: taRole } : {}),
              },
            },
          },
        });
      }
      updatedCount++;
    }
  }

  // 3. Update Kilais
  if (entityArg === 'all' || entityArg === 'kilai') {
    const kilais = await prisma.kilai.findMany();
    console.log(`\nFound ${kilais.length} kilais.`);
    for (const kilai of kilais) {
      const currentTranslations = (kilai.translations as any) || {};
      const taTranslations = currentTranslations.ta || {};

      const taName =
        onlyMissing && hasTamilScript(taTranslations.name)
          ? taTranslations.name
          : await transliterateCached(translitCache, kilai.name);
      const taSec = kilai.secretaryName
        ? onlyMissing && hasTamilScript(taTranslations.secretaryName)
          ? taTranslations.secretaryName
          : await transliterateCached(translitCache, kilai.secretaryName)
        : taTranslations.secretaryName;

      const enName = currentTranslations.en?.name || kilai.name;
      const unchanged =
        taTranslations.name === taName &&
        taTranslations.secretaryName === taSec &&
        currentTranslations.en?.name === enName;

      if (unchanged) {
        skippedCount++;
        continue;
      }

      console.log(
        `[Kilai] "${kilai.name}": "${taTranslations.name || ''}" -> "${taName}"${
          taSec ? ` | Secretary: "${taSec}"` : ''
        }`,
      );

      if (!isDryRun) {
        await prisma.kilai.update({
          where: { id: kilai.id },
          data: {
            translations: {
              ...currentTranslations,
              en: {
                ...(currentTranslations.en || {}),
                name: enName,
              },
              ta: {
                ...taTranslations,
                name: taName,
                ...(taSec ? { secretaryName: taSec } : {}),
              },
            },
          },
        });
      }
      updatedCount++;
    }
  }

  console.log(
    `\n✅ Done! ${isDryRun ? 'Would update' : 'Updated'}: ${updatedCount}, Unchanged/Skipped: ${skippedCount}`,
  );
}

main()
  .catch((e) => {
    console.error('❌ Sync failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
