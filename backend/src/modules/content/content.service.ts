import { PrismaClient, Prisma } from '@prisma/client'
import { AppError } from '../../shared/errors/AppError.js'
import { createAuditLog } from '../../shared/services/audit.service.js'
import { storeFile } from '../../shared/services/upload.service.js'
import type { AssignImageBody, UpdateImageBody, UploadImageBody } from './content.schema.js'

const prisma = new PrismaClient()

export async function uploadImage(
  body: UploadImageBody,
  buffer: Buffer,
  mimeType: string,
  sizeBytes: number,
  userId: string,
) {
  const category = await prisma.category.findUnique({ where: { id: body.categoryId } })
  if (!category) {
    throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND')
  }

  const { storageUrl, thumbUrl } = await storeFile(buffer, mimeType, 'upload')

  return prisma.uploadedImage.create({
    data: {
      userId,
      categoryId: body.categoryId,
      storageUrl,
      thumbUrl,
      mimeType,
      sizeBytes,
      isTopRated: body.isTopRated,
    },
  })
}

export async function assignImage(data: AssignImageBody, userId: string) {
  const category = await prisma.category.findUnique({ where: { id: data.categoryId } })
  if (!category) {
    throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND')
  }

  try {
    const assignment = await prisma.imageAssignment.create({
      data: {
        unsplashId: data.unsplashId,
        imageUrl: data.imageUrl,
        thumbUrl: data.thumbUrl,
        photographerName: data.photographerName,
        photographerUrl: data.photographerUrl,
        ...(data.description !== undefined ? { description: data.description } : {}),
        width: data.width,
        height: data.height,
        isTopRated: data.isTopRated,
        categoryId: data.categoryId,
        assignedById: userId,
      },
    })
    return assignment
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError('Image already assigned to this category', 409, 'DUPLICATE_ASSIGNMENT')
    }
    throw err
  }
}

export async function updateImage(imageId: string, data: UpdateImageBody) {
  const image = await prisma.imageAssignment.findUnique({
    where: { id: imageId },
    include: { category: true },
  })
  if (!image) throw AppError.notFound('Image not found')

  if (data.categoryId !== undefined) {
    const targetCategory = await prisma.category.findUnique({ where: { id: data.categoryId } })
    if (!targetCategory) throw AppError.notFound('Target category not found')
    if (targetCategory.appId !== image.category.appId) {
      throw new AppError('Cannot move image to a category in a different app', 409, 'CROSS_APP_MOVE')
    }
  }

  try {
    return await prisma.imageAssignment.update({
      where: { id: imageId },
      data: {
        ...(data.isTopRated !== undefined ? { isTopRated: data.isTopRated } : {}),
        ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
      },
    })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError('Image already assigned to the target category', 409, 'DUPLICATE_ASSIGNMENT')
    }
    throw err
  }
}

export async function deleteImage(imageId: string, actorId: string) {
  // Try imageAssignment first (Unsplash / AI-assigned images)
  const assignment = await prisma.imageAssignment.findUnique({ where: { id: imageId } })
  if (assignment) {
    await prisma.imageAssignment.delete({ where: { id: imageId } })
    await createAuditLog(actorId, 'DELETE_IMAGE', 'imageAssignment', imageId)
    return
  }

  // Fall back to uploadedImage (device-uploaded images)
  const uploaded = await prisma.uploadedImage.findUnique({ where: { id: imageId } })
  if (uploaded) {
    await prisma.uploadedImage.delete({ where: { id: imageId } })
    await createAuditLog(actorId, 'DELETE_IMAGE', 'uploadedImage', imageId)
    return
  }

  throw AppError.notFound('Image not found')
}
