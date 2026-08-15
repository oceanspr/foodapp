#!/usr/bin/env ts-node

/**
 * Test Environment Validation Script
 * Checks if the test environment is properly configured before running tests
 *
 * Run with: npx ts-node src/__tests__/validate-env.ts
 */

import { PrismaClient } from '@prisma/client';

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

function log(message: string, color: string = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function success(message: string) {
  log(`✅ ${message}`, colors.green);
}

function error(message: string) {
  log(`❌ ${message}`, colors.red);
}

function warning(message: string) {
  log(`⚠️  ${message}`, colors.yellow);
}

function info(message: string) {
  log(`ℹ️  ${message}`, colors.blue);
}

async function validateEnvironment() {
  log('\n🧪 FoodApp Test Environment Validator\n', colors.blue);

  let isValid = true;

  // Check 1: NODE_ENV
  info('Checking environment configuration...');
  const nodeEnv = process.env.NODE_ENV || 'development';
  success(`NODE_ENV: ${nodeEnv}`);

  // Check 2: DATABASE_URL
  info('\nChecking database configuration...');
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    error('DATABASE_URL is not set in .env file');
    isValid = false;
  } else {
    success(`DATABASE_URL configured`);
    // Parse and display (without password)
    const url = new URL(databaseUrl);
    info(`  Database: ${url.hostname}:${url.port}`);
    info(`  Database Name: ${url.pathname.replace('/', '')}`);
  }

  // Check 3: Prisma Client Connection
  info('\nChecking Prisma client connectivity...');
  const prisma = new PrismaClient({
    log: [],
  });

  try {
    await prisma.$queryRaw`SELECT 1`;
    success('Successfully connected to PostgreSQL');
  } catch (err: any) {
    error(`Failed to connect to database: ${err.message}`);
    isValid = false;
  }

  // Check 4: Database Tables
  if (isValid) {
    info('\nValidating database schema...');
    try {
      const tables = await prisma.$queryRaw`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public'
      `;
      const tableList = (tables as any[]).map((t: any) => t.table_name);

      const requiredTables = ['User', 'Restaurant', 'MenuItem', 'Order'];
      const missingTables = requiredTables.filter(t => !tableList.includes(t));

      if (missingTables.length > 0) {
        warning(`Missing tables: ${missingTables.join(', ')}`);
        warning('Run: npm run db:push');
        isValid = false;
      } else {
        success('All required tables exist');
      }

      info(`Found ${tableList.length} tables: ${tableList.join(', ')}`);
    } catch (err) {
      error('Failed to query schema information');
      isValid = false;
    }
  }

  // Check 5: Sample Data
  if (isValid) {
    info('\nChecking sample data...');
    try {
      const userCount = await prisma.user.count();
      const restaurantCount = await prisma.restaurant.count();
      const orderCount = await prisma.order.count();

      info(`Users in database: ${userCount}`);
      info(`Restaurants in database: ${restaurantCount}`);
      info(`Orders in database: ${orderCount}`);

      if (userCount === 0 || restaurantCount === 0) {
        warning('Database appears empty');
        warning('Run: npm run db:seed');
      }
    } catch (err) {
      warning('Could not verify sample data');
    }
  }

  // Check 6: Prisma Generate
  info('\nChecking Prisma client generation...');
  try {
    const prismaCheck = new PrismaClient({
      log: [],
    });
    success('Prisma client is properly generated');
    await prismaCheck.$disconnect();
  } catch (err: any) {
    error(`Prisma client error: ${err.message}`);
    warning('Run: npx prisma generate');
    isValid = false;
  }

  // Check 7: TypeScript
  info('\nChecking TypeScript configuration...');
  try {
    const tsconfig = require('../../../tsconfig.json');
    if (tsconfig.compilerOptions?.strict) {
      success('TypeScript strict mode enabled');
    }
  } catch (err) {
    warning('Could not verify TypeScript configuration');
  }

  // Check 8: Jest Configuration
  info('\nChecking Jest configuration...');
  try {
    const jestConfig = require('../../jest.config.js');
    if (jestConfig.testMatch?.includes('**/*.test.ts')) {
      success('Jest is configured to run .test.ts files');
    }
  } catch (err) {
    warning('Could not verify Jest configuration');
  }

  // Cleanup
  await prisma.$disconnect();

  // Summary
  log('\n' + '='.repeat(50), colors.blue);
  if (isValid) {
    success('\n✅ All checks passed! Ready to run tests.\n');
    info('Run tests with: npm test\n');
  } else {
    error('\n❌ Some checks failed. Please fix issues above.\n');
  }

  process.exit(isValid ? 0 : 1);
}

validateEnvironment().catch(err => {
  error(`Validation failed: ${err.message}`);
  process.exit(1);
});
