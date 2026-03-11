import { PrismaClient, Prisma } from '@prisma/client'
import { AppError } from '../../shared/errors/AppError.js'
import { createAuditLog } from '../../shared/services/audit.service.js'
import type { CreateCategoryBody, UpdateCategoryBody } from './categories.schema.js'

const prisma = new PrismaClient()

async function verifyApp(appId: string) {
  const app = await prisma.app.findUnique({ where: { id: appId } })
  if (!app) throw AppError.notFound('App not found')
  return app
}

async function verifyCategory(appId: string, categoryId: string) {
  const category = await prisma.category.findUnique({ where: { id: categoryId } })
  if (!category || category.appId !== appId) throw AppError.notFound('Category not found')
  return category
}

export async function listCategories(appId: string) {
  await verifyApp(appId)
  return prisma.category.findMany({
    where: { appId },
    orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    include: { _count: { select: { imageAssignments: true } } },
  })
}

export async function createCategory(appId: string, data: CreateCategoryBody) {
  await verifyApp(appId)
  try {
    return await prisma.category.create({
      data: { name: data.name, displayOrder: data.displayOrder, appId },
      include: { _count: { select: { imageAssignments: true } } },
    })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError('A category with this name already exists in this app', 409, 'DUPLICATE_CATEGORY_NAME')
    }
    throw err
  }
}

export async function updateCategory(appId: string, categoryId: string, data: UpdateCategoryBody) {
  await verifyApp(appId)
  await verifyCategory(appId, categoryId)
  try {
    return await prisma.category.update({
      where: { id: categoryId },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.displayOrder !== undefined ? { displayOrder: data.displayOrder } : {}),
      },
      include: { _count: { select: { imageAssignments: true } } },
    })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError('A category with this name already exists in this app', 409, 'DUPLICATE_CATEGORY_NAME')
    }
    throw err
  }
}

export async function deleteCategory(appId: string, categoryId: string, actorId: string) {
  await verifyApp(appId)
  await verifyCategory(appId, categoryId)
  await prisma.category.delete({ where: { id: categoryId } })
  await createAuditLog(actorId, 'DELETE_CATEGORY', 'category', categoryId)
}

export async function getCategoryImages(
  appId: string,
  categoryId: string,
  page: number,
  limit: number,
) {
  await verifyApp(appId)
  const category = await verifyCategory(appId, categoryId)
  if (!category) throw AppError.notFound('Category not found')

  const [images, total] = await Promise.all([
    prisma.imageAssignment.findMany({
      where: { categoryId },
      orderBy: { assignedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.imageAssignment.count({ where: { categoryId } }),
  ])

  return {
    images,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}
