import { PrismaClient, Prisma, Platform } from '@prisma/client'
import { AppError } from '../../shared/errors/AppError.js'
import { createAuditLog } from '../../shared/services/audit.service.js'
import type { CreateAppBody, UpdateAppBody } from './apps.schema.js'

const prisma = new PrismaClient()

function toPlatformEnum(platform: string): Platform {
  const map: Record<string, Platform> = {
    android: Platform.ANDROID,
    ios: Platform.IOS,
    both: Platform.BOTH,
  }
  return map[platform] ?? Platform.BOTH
}

export async function listApps() {
  return prisma.app.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { categories: true } },
    },
  })
}

export async function listAppsWithCategories() {
  return prisma.app.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      platform: true,
      categories: {
        orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
        select: {
          id: true,
          name: true,
          type: true,
          displayOrder: true,
          _count: { select: { imageAssignments: true, uploadedImages: true } },
        },
      },
    },
  })
}

export async function getApp(id: string) {
  const app = await prisma.app.findUnique({
    where: { id },
    include: {
      categories: {
        orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
        include: { _count: { select: { imageAssignments: true } } },
      },
    },
  })
  if (!app) throw AppError.notFound('App not found')
  return app
}

export async function createApp(data: CreateAppBody) {
  try {
    return await prisma.app.create({
      data: {
        name: data.name,
        ...(data.description !== undefined ? { description: data.description } : {}),
        platform: toPlatformEnum(data.platform),
        ...(data.about !== undefined ? { about: data.about } : {}),
        ...(data.privacyPolicy !== undefined ? { privacyPolicy: data.privacyPolicy } : {}),
        ...(data.termsOfUse !== undefined ? { termsOfUse: data.termsOfUse } : {}),
        ...(data.androidShareLink !== undefined ? { androidShareLink: data.androidShareLink } : {}),
        ...(data.iphoneShareLink !== undefined ? { iphoneShareLink: data.iphoneShareLink } : {}),
        ...(data.contactEmail !== undefined ? { contactEmail: data.contactEmail } : {}),
      },
      include: { _count: { select: { categories: true } } },
    })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError('An app with this name already exists', 409, 'DUPLICATE_APP_NAME')
    }
    throw err
  }
}

export async function updateApp(id: string, data: UpdateAppBody) {
  const existing = await prisma.app.findUnique({ where: { id } })
  if (!existing) throw AppError.notFound('App not found')

  try {
    return await prisma.app.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.platform !== undefined ? { platform: toPlatformEnum(data.platform) } : {}),
        ...(data.about !== undefined ? { about: data.about } : {}),
        ...(data.privacyPolicy !== undefined ? { privacyPolicy: data.privacyPolicy } : {}),
        ...(data.termsOfUse !== undefined ? { termsOfUse: data.termsOfUse } : {}),
        ...(data.androidShareLink !== undefined ? { androidShareLink: data.androidShareLink } : {}),
        ...(data.iphoneShareLink !== undefined ? { iphoneShareLink: data.iphoneShareLink } : {}),
        ...(data.contactEmail !== undefined ? { contactEmail: data.contactEmail } : {}),
      },
      include: { _count: { select: { categories: true } } },
    })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError('An app with this name already exists', 409, 'DUPLICATE_APP_NAME')
    }
    throw err
  }
}

export async function getAppProfile(id: string) {
  const app = await prisma.app.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      about: true,
      privacyPolicy: true,
      termsOfUse: true,
      androidShareLink: true,
      iphoneShareLink: true,
      contactEmail: true,
    },
  })
  if (!app) throw AppError.notFound('App not found')
  return app
}

export async function deleteApp(id: string, actorId: string) {
  const existing = await prisma.app.findUnique({ where: { id } })
  if (!existing) throw AppError.notFound('App not found')

  await prisma.app.delete({ where: { id } })
  await createAuditLog(actorId, 'DELETE_APP', 'app', id)
}
