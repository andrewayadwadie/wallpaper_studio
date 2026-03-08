import { PrismaClient, Prisma } from '@prisma/client'
import { AppError } from '../../shared/errors/AppError.js'
import type { AssignImageBody } from './content.schema.js'

const prisma = new PrismaClient()

export async function assignImage(data: AssignImageBody, userId: string) {
  // Verify category exists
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
