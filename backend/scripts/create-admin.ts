import 'dotenv/config'
import * as readline from 'readline'
import bcrypt from 'bcrypt'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
})

function prompt(question: string): Promise<string> {
  return new Promise((resolve) => rl.question(question, resolve))
}

async function main() {
  console.log('=== Wallpaper Studio — Create Admin User ===\n')

  const email = (await prompt('Enter email: ')).trim().toLowerCase()
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error('Invalid email address.')
    process.exit(1)
  }

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    console.error(`User with email "${email}" already exists.`)
    process.exit(1)
  }

  const password = await prompt('Enter password (min 8 characters): ')
  if (password.length < 8) {
    console.error('Password must be at least 8 characters.')
    process.exit(1)
  }

  const confirm = await prompt('Confirm password: ')
  if (password !== confirm) {
    console.error('Passwords do not match.')
    process.exit(1)
  }

  const bcryptRounds = parseInt(process.env['BCRYPT_ROUNDS'] ?? '12', 10)
  const passwordHash = await bcrypt.hash(password, bcryptRounds)

  const user = await prisma.user.create({
    data: { email, passwordHash, role: 'ADMIN' },
    select: { id: true, email: true, role: true, createdAt: true },
  })

  console.log('\n✓ Admin user created successfully:')
  console.log(`  ID:    ${user.id}`)
  console.log(`  Email: ${user.email}`)
  console.log(`  Role:  ${user.role}`)
}

main()
  .catch((err: unknown) => {
    console.error('Error:', (err as Error).message)
    process.exit(1)
  })
  .finally(async () => {
    rl.close()
    await prisma.$disconnect()
  })
