import * as path from 'path';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

/**
 * Creates a PrismaClient targeting either local DB (default) or UAT DB (`--uat` flag).
 */
export function createPrismaForScript() {
  const isUat = process.argv.includes('--uat');

  try {
    process.loadEnvFile(path.resolve(__dirname, '../.env'));
  } catch {
    // Ignore if .env is not present and environment variables are already set
  }

  const connectionString = isUat
    ? process.env.UAT_DATABASE_URL ||
      process.env.DATABASE_URL_UAT ||
      'postgresql://tcc_user:tcc_db_password_123!@localhost:5433/tcc_db?schema=public'
    : process.env.DATABASE_URL ||
      'postgresql://postgres:pgadmin1234@localhost:5432/tcc?schema=public';

  console.log(
    `Target DB: ${isUat ? 'UAT' : 'LOCAL'} (${connectionString.replace(/:[^:@]+@/, ':****@')})`,
  );

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });
  return { prisma, isUat };
}
