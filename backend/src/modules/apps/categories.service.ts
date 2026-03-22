import { PrismaClient, Prisma, CategoryType } from '@prisma/client'
import { AppError } from '../../shared/errors/AppError.js'
import { createAuditLog } from '../../shared/services/audit.service.js'
import type { CreateCategoryBody, UpdateCategoryBody } from './categories.schema.js'

function toCategoryTypeEnum(type: string): CategoryType {
  const map: Record<string, CategoryType> = {
    images: CategoryType.IMAGES,
    videos: CategoryType.VIDEOS,
    image_classification: CategoryType.IMAGE_CLASSIFICATION,
  }
  return map[type] ?? CategoryType.IMAGES
}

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

export async function listCategories(appId: string, typeFilter?: string) {
  await verifyApp(appId)
  return prisma.category.findMany({
    where: {
      appId,
      ...(typeFilter ? { type: toCategoryTypeEnum(typeFilter) } : {}),
    },
    orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    include: { _count: { select: { imageAssignments: true, uploadedImages: true } } },
  })
}

export async function createCategory(appId: string, data: CreateCategoryBody) {
  await verifyApp(appId)
  try {
    return await prisma.category.create({
      data: {
        name: data.name,
        displayOrder: data.displayOrder,
        type: toCategoryTypeEnum(data.type),
        appId,
      },
      include: { _count: { select: { imageAssignments: true, uploadedImages: true } } },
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
  // type is intentionally excluded — it is immutable after creation
  const { name, displayOrder } = data
  try {
    return await prisma.category.update({
      where: { id: categoryId },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(displayOrder !== undefined ? { displayOrder } : {}),
      },
      include: { _count: { select: { imageAssignments: true, uploadedImages: true } } },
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
  classificationId?: string,
) {
  await verifyApp(appId)
  const category = await verifyCategory(appId, categoryId)
  if (!category) throw AppError.notFound('Category not found')

  const skip = (page - 1) * limit

  const uploadedWhere: Prisma.UploadedImageWhereInput = {
    categoryId,
    ...(classificationId ? { classificationId } : {}),
  }

  const [imageAssignments, uploadedImgs] = await Promise.all([
    // Only include image assignments when not filtering by classificationId
    // (image assignments do not have classifications)
    classificationId
      ? Promise.resolve([])
      : prisma.imageAssignment.findMany({
          where: { categoryId },
          orderBy: { assignedAt: 'desc' },
        }),
    prisma.uploadedImage.findMany({
      where: uploadedWhere,
      orderBy: { createdAt: 'desc' },
      include: { classification: { select: { id: true, name: true, thumbnailUrl: true } } },
    }),
  ])

  const existingMapped = imageAssignments.map((img) => ({
    id: img.id,
    unsplashId: img.unsplashId,
    imageUrl: img.imageUrl,
    thumbUrl: img.thumbUrl,
    photographerName: img.photographerName,
    photographerUrl: img.photographerUrl,
    description: img.description ?? null,
    isTopRated: img.isTopRated,
    width: img.width,
    height: img.height,
    assignedAt: img.assignedAt.toISOString(),
    source: 'unsplash' as const,
    classificationId: null as string | null,
    classificationName: null as string | null,
    classificationThumbnailUrl: null as string | null,
  }))

  const uploadedMapped = uploadedImgs.map((u) => ({
    id: u.id,
    unsplashId: u.id,
    imageUrl: u.storageUrl,
    thumbUrl: u.thumbUrl,
    photographerName: 'Device Upload',
    photographerUrl: '',
    description: null,
    isTopRated: u.isTopRated,
    width: 0,
    height: 0,
    assignedAt: u.createdAt.toISOString(),
    source: 'upload' as const,
    mediaType: u.mediaType,
    classificationId: u.classificationId,
    classificationName: u.classification?.name ?? null,
    classificationThumbnailUrl: u.classification?.thumbnailUrl ?? null,
  }))

  const allImages = [...existingMapped, ...uploadedMapped].sort(
    (a, b) => new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime(),
  )

  const paginated = allImages.slice(skip, skip + limit)
  const total = allImages.length

  return {
    images: paginated,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}
