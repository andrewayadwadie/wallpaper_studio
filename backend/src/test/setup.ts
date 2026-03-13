import { PrismaClient } from '@prisma/client'
import { TEST_USER } from './fixtures.js'

export const testPrisma = new PrismaClient({
  datasources: { db: { url: process.env['DATABASE_URL'] ?? '' } },
})

/**
 * Create the test user in the test database.
 * Returns the created user record.
 */
export async function seedTestUser() {
  // Delete first to ensure clean state
  await testPrisma.user.deleteMany({ where: { email: TEST_USER.email } })

  return testPrisma.user.create({
    data: {
      email: TEST_USER.email,
      passwordHash: TEST_USER.passwordHash,
      role: 'ADMIN',
    },
  })
}

/**
 * Delete the test user from the test database.
 */
export async function cleanupTestUser() {
  await testPrisma.user.deleteMany({ where: { email: TEST_USER.email } })
}
