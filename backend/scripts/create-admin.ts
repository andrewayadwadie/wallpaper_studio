import 'dotenv/config'
import * as readline from 'readline'
import bcrypt from 'bcrypt'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

function prompt(rl: readline.Interface, question: string): Promise<string> {
  return new Promise((resolve) => rl.question(question, resolve))
}

async function createAdmin(email: string, password: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase()
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    console.error('Invalid email address.')
    process.exit(1)
  }

  if (password.length < 8) {
    console.error('Password must be at least 8 characters.')
    process.exit(1)
  }

  const bcryptRounds = parseInt(process.env['BCRYPT_ROUNDS'] ?? '12', 10)
  const passwordHash = await bcrypt.hash(password, bcryptRounds)

  const user = await prisma.user.create({
    data: { email: normalizedEmail, passwordHash, role: 'ADMIN' },
    select: { id: true, email: true, role: true, createdAt: true },
  })

  console.log('\n✓ Admin user created successfully:')
  console.log(`  ID:    ${user.id}`)
  console.log(`  Email: ${user.email}`)
  console.log(`  Role:  ${user.role}`)
}

// Non-interactive path: for running this script as a one-off container against
// a hosted database (see specs/019-docker-containerization). Interactive
// prompts remain the default so `docker run -it` still works unattended-free.
async function main() {
  const envEmail = process.env['ADMIN_EMAIL']
  const envPassword = process.env['ADMIN_PASSWORD']

  if (envEmail && envPassword) {
    const normalizedEmail = envEmail.trim().toLowerCase()
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } })
    if (existing) {
      console.log(`User with email "${normalizedEmail}" already exists — skipping.`)
      return
    }
    await createAdmin(envEmail, envPassword)
    return
  }

  console.log('=== Wallpaper Studio — Create Admin User ===\n')
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })

  try {
    const email = (await prompt(rl, 'Enter email: ')).trim().toLowerCase()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      console.error('Invalid email address.')
      process.exit(1)
    }

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      console.error(`User with email "${email}" already exists.`)
      process.exit(1)
    }

    const password = await prompt(rl, 'Enter password (min 8 characters): ')
    if (password.length < 8) {
      console.error('Password must be at least 8 characters.')
      process.exit(1)
    }

    const confirm = await prompt(rl, 'Confirm password: ')
    if (password !== confirm) {
      console.error('Passwords do not match.')
      process.exit(1)
    }

    await createAdmin(email, password)
  } finally {
    rl.close()
  }
}

main()
  .catch((err: unknown) => {
    console.error('Error:', (err as Error).message)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
