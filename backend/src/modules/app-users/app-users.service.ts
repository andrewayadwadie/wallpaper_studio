import crypto from 'crypto'
import { Prisma, AppUserType } from '@prisma/client'
import { AppError } from '../../shared/errors/AppError.js'
import { prisma } from '../../shared/lib/prisma.js'
import type { CreateAppUserBody, UpdateAppUserBody } from './app-users.schema.js'

function toAppUserType(userType?: string): AppUserType {
  if (userType === 'PREMIUM') return AppUserType.PREMIUM
  return AppUserType.GUEST
}

export async function listAppUsers(
  appId: string,
  query: { page: number; limit: number; search?: string | undefined; type?: string | undefined }
) {
  const where: Prisma.AppUserWhereInput = { appId }

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
    ]
  }

  if (query.type) {
    where.userType = toAppUserType(query.type)
  }

  const [users, total] = await Promise.all([
    prisma.appUser.findMany({
      where,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.appUser.count({ where }),
  ])

  return {
    users,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  }
}

export async function getAppUser(appId: string, userId: string) {
  const user = await prisma.appUser.findFirst({
    where: { id: userId, appId },
  })
  if (!user) throw AppError.notFound('User not found')
  return user
}

export async function createAppUser(appId: string, data: CreateAppUserBody) {
  const app = await prisma.app.findUnique({ where: { id: appId } })
  if (!app) throw AppError.notFound('App not found')

  try {
    return await prisma.appUser.create({
      data: {
        appId,
        name: data.name,
        ...(data.email !== undefined ? { email: data.email } : {}),
        deviceId: data.deviceId,
        userType: toAppUserType(data.userType),
      },
    })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw AppError.conflict('Device ID already exists for this app')
    }
    throw err
  }
}

export async function updateAppUser(appId: string, userId: string, data: UpdateAppUserBody) {
  await getAppUser(appId, userId)

  return await prisma.appUser.update({
    where: { id: userId },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.email !== undefined ? { email: data.email } : {}),
      ...(data.userType !== undefined ? { userType: toAppUserType(data.userType) } : {}),
    },
  })
}

export async function deleteAppUser(appId: string, userId: string) {
  await getAppUser(appId, userId)
  await prisma.appUser.delete({ where: { id: userId } })
}

export async function findByTokenHash(tokenHash: string) {
  return await prisma.appUser.findUnique({
    where: { tokenHash },
  })
}

export async function registerMobileUser(
  appId: string,
  deviceId: string,
  name?: string,
  email?: string
) {
  const app = await prisma.app.findUnique({ where: { id: appId } })
  if (!app) throw AppError.notFound('App not found')

  const rawToken = crypto.randomBytes(32).toString('hex')
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex')

  const user = await prisma.appUser.upsert({
    where: { appId_deviceId: { appId, deviceId } },
    create: {
      appId,
      deviceId,
      ...(name !== undefined ? { name } : {}),
      ...(email !== undefined ? { email } : {}),
      userType: 'GUEST',
      tokenHash,
    },
    update: {
      tokenHash,
      ...(name !== undefined ? { name } : {}),
      ...(email !== undefined ? { email } : {}),
    },
  })

  return { user, token: rawToken }
}
