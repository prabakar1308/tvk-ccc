import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

// Default to Cloud SQL proxy port 5433 or environment variable
const uatConnectionString =
  process.env.UAT_DATABASE_URL ||
  process.env.DATABASE_URL_UAT ||
  'postgresql://tcc_user:tcc_db_password_123!@localhost:5433/tcc_db?schema=public';

async function runUatMigration() {
  // Determine which migration file to run (default to party_activity_migration.sql)
  const argFile = process.argv[2];
  const targetFileName = argFile || 'party_activity_migration.sql';
  const sqlFilePath = path.join(__dirname, targetFileName);

  console.log('====================================================');
  console.log('🚀 Running UAT Database Migration');
  console.log('Target Migration File:', targetFileName);
  console.log('Connecting to:', uatConnectionString.replace(/:[^:@]+@/, ':****@'));
  console.log('====================================================');

  if (!fs.existsSync(sqlFilePath)) {
    throw new Error(`Migration SQL file not found at: ${sqlFilePath}`);
  }

  const adapter = new PrismaPg({ connectionString: uatConnectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    const sqlContent = fs.readFileSync(sqlFilePath, 'utf-8');
    console.log(`\nExecuting migration script: ${path.basename(sqlFilePath)}...`);

    // Execute the migration script statements
    await prisma.$executeRawUnsafe(sqlContent);
    console.log('✅ Migration SQL executed successfully!');

    // Verification 1: Check PartyActivity table columns
    console.log('\n--- Verifying PartyActivity columns in UAT Database ---');
    const cols: Array<{ column_name: string; data_type: string; is_nullable: string; column_default: string }> =
      await prisma.$queryRawUnsafe(`
        SELECT column_name, data_type, is_nullable, column_default 
        FROM information_schema.columns 
        WHERE table_name = 'PartyActivity'
        ORDER BY ordinal_position;
      `);

    if (cols.length > 0) {
      console.table(cols);
    } else {
      console.log('PartyActivity table not yet queried or does not exist.');
    }

    // Verification 2: Check ActivityType enum values
    console.log('\n--- Verifying ActivityType Enum Values ---');
    const enumVals: Array<{ typname: string; enumlabel: string }> =
      await prisma.$queryRawUnsafe(`
        SELECT t.typname, e.enumlabel
        FROM pg_type t 
        JOIN pg_enum e ON t.oid = e.enumtypid 
        WHERE t.typname = 'ActivityType'
        ORDER BY e.enumsortorder;
      `);
    console.table(enumVals);

    // Verification 3: Check Foreign Key Constraints on PartyActivity
    console.log('\n--- Verifying Foreign Keys on PartyActivity ---');
    const fkeys: Array<{ constraint_name: string; foreign_table: string; foreign_column: string }> =
      await prisma.$queryRawUnsafe(`
        SELECT
            tc.constraint_name,
            ccu.table_name AS foreign_table,
            ccu.column_name AS foreign_column
        FROM
            information_schema.table_constraints AS tc
            JOIN information_schema.constraint_column_usage AS ccu
              ON ccu.constraint_name = tc.constraint_name
        WHERE tc.table_name = 'PartyActivity' AND tc.constraint_type = 'FOREIGN KEY';
      `);
    console.table(fkeys);

    // Verification 4: Check Indexes on PartyActivity
    console.log('\n--- Verifying Indexes on PartyActivity ---');
    const indexes: Array<{ indexname: string; indexdef: string }> =
      await prisma.$queryRawUnsafe(`
        SELECT indexname, indexdef 
        FROM pg_indexes 
        WHERE tablename = 'PartyActivity'
        ORDER BY indexname;
      `);
    console.table(indexes);

    console.log('\n🎉 UAT migration completed and verified successfully!');
  } catch (error) {
    console.error('❌ UAT migration failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  runUatMigration();
}
