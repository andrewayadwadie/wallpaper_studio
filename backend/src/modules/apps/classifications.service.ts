import { PrismaClient, Prisma, CategoryType } from '@prisma/client'
import { AppError } from '../../shared/errors/AppError.js'
import { createAuditLog } from '../../shared/services/audit.service.js'
import { storeFile } from '../../shared/services/upload.service.js'

const prisma = new PrismaClient()

async function verifyCategoryForClassification(appId: string, categoryId: string) {
  const category = await prisma.category.findUnique({ where: { id: categoryId } })
  if (!category || category.appId !== appId) {
    throw AppError.notFound('Category not found')
  }
  return category
}

export async function listClassifications(categoryId: string) {
  return prisma.classification.findMany({
    where: { categoryId },
    orderBy: { createdAt: 'asc' },
    include: {
      _count: { select: { uploadedImages: true } },
    },
  })
}

export async function createClassification(
  appId: string,
  categoryId: string,
  name: string,
  thumbnailBuffer: Buffer,
  thumbnailMimeType: string,
) {
  const category = await verifyCategoryForClassification(appId, categoryId)

  if (category.type !== CategoryType.IMAGE_CLASSIFICATION) {
    throw AppError.badRequest(
      'Classifications can only be added to categories of type IMAGE_CLASSIFICATION',
      'INVALID_CATEGORY_TYPE',
    )
  }

  const { storageUrl } = await storeFile(thumbnailBuffer, thumbnailMimeType, 'classification-thumb')

  try {
    return await prisma.classification.create({
      data: {
        name,
        thumbnailUrl: storageUrl,
        categoryId,
      },
      include: {
        _count: { select: { uploadedImages: true } },
      },
    })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError(
        'A classification with this name already exists in this category',
        409,
        'DUPLICATE_CLASSIFICATION_NAME',
      )
    }
    throw err
  }
}

export async function updateClassification(
  appId: string,
  categoryId: string,
  classificationId: string,
  name?: string,
  thumbnailBuffer?: Buffer,
  thumbnailMimeType?: string,
) {
  await verifyCategoryForClassification(appId, categoryId)

  const existing = await prisma.classification.findUnique({ where: { id: classificationId } })
  if (!existing || existing.categoryId !== categoryId) {
    throw AppError.notFound('Classification not found')
  }

  let thumbnailUrl: string | undefined
  if (thumbnailBuffer && thumbnailMimeType) {
    const result = await storeFile(thumbnailBuffer, thumbnailMimeType, 'classification-thumb')
    thumbnailUrl = result.storageUrl
  }

  try {
    return await prisma.classification.update({
      where: { id: classificationId },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(thumbnailUrl !== undefined ? { thumbnailUrl } : {}),
      },
      include: {
        _count: { select: { uploadedImages: true } },
      },
    })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError(
        'A classification with this name already exists in this category',
        409,
        'DUPLICATE_CLASSIFICATION_NAME',
      )
    }
    throw err
  }
}

export async function deleteClassification(
  appId: string,
  categoryId: string,
  classificationId: string,
  actorId: string,
) {
  await verifyCategoryForClassification(appId, categoryId)

  const existing = await prisma.classification.findUnique({
    where: { id: classificationId },
    include: { _count: { select: { uploadedImages: true } } },
  })
  if (!existing || existing.categoryId !== categoryId) {
    throw AppError.notFound('Classification not found')
  }

  await prisma.classification.delete({ where: { id: classificationId } })
  await createAuditLog(actorId, 'DELETE_CLASSIFICATION', 'classification', classificationId)

  return { deletedImageCount: existing._count.uploadedImages }
}
