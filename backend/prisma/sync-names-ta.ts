process.loadEnvFile();
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { translateRoleToTamil } from '../src/i18n/name-translations';
import { translateOrgUnitNameToTamil } from '../src/i18n/org-unit-translations';
import { I18nService } from '../src/i18n/i18n.service';

const connectionString = process.env.DATABASE_URL || "postgresql://postgres:pgadmin1234@localhost:5432/tcc?schema=public";
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });
const i18nService = new I18nService();

async function main() {
  console.log('--- Synchronizing Union Names, Contacts, Cadres & Kilais to Tamil in Database ---');

  // 1. Update Union Names & Contact Names
  const unions = await prisma.union.findMany();
  console.log(`Found ${unions.length} unions.`);
  for (const union of unions) {
    const currentTranslations = (union.translations as any) || {};
    const taTranslations = currentTranslations.ta || {};
    const taName = translateOrgUnitNameToTamil(union.name);
    const taContact = union.contactName
      ? await i18nService.transliterate(union.contactName, 'ta', 'en')
      : taTranslations.contactName;

    console.log(`Union "${union.name}" -> "${taName}", Contact: "${union.contactName}" -> "${taContact}"`);

    await prisma.union.update({
      where: { id: union.id },
      data: {
        translations: {
          ...currentTranslations,
          en: {
            ...(currentTranslations.en || {}),
            name: currentTranslations.en?.name || union.name,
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

  // 2. Update Cadres
  const cadres = await prisma.cadre.findMany();
  console.log(`\nFound ${cadres.length} cadres.`);
  for (const cadre of cadres) {
    const currentTranslations = (cadre.translations as any) || {};
    const taTranslations = currentTranslations.ta || {};
    const taName = await i18nService.transliterate(cadre.name, 'ta', 'en');
    const taRole = cadre.role ? translateRoleToTamil(cadre.role) : null;

    console.log(`Cadre "${cadre.name}" (${cadre.role || 'Member'}) -> "${taName}" (${taRole || ''})`);

    await prisma.cadre.update({
      where: { id: cadre.id },
      data: {
        translations: {
          ...currentTranslations,
          en: {
            ...(currentTranslations.en || {}),
            name: currentTranslations.en?.name || cadre.name,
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

  // 3. Update Kilais
  const kilais = await prisma.kilai.findMany();
  console.log(`\nFound ${kilais.length} kilais.`);
  for (const kilai of kilais) {
    const currentTranslations = (kilai.translations as any) || {};
    const taTranslations = currentTranslations.ta || {};
    const taName = await i18nService.transliterate(kilai.name, 'ta', 'en');
    const taSec = kilai.secretaryName
      ? await i18nService.transliterate(kilai.secretaryName, 'ta', 'en')
      : taTranslations.secretaryName;

    console.log(`Kilai "${kilai.name}" -> "${taName}"${taSec ? `, Secretary: "${taSec}"` : ''}`);
    await prisma.kilai.update({
      where: { id: kilai.id },
      data: {
        translations: {
          ...currentTranslations,
          en: {
            ...(currentTranslations.en || {}),
            name: currentTranslations.en?.name || kilai.name,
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

  console.log('\n✅ Names synchronization completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Sync failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
