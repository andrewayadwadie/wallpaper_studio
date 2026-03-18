import type { FastifyRequest, FastifyReply } from 'fastify'
import { AppIdParamSchema, CategoryContentParamSchema, PaginationQuerySchema } from './mobile.schema.js'
import { getApp, listAppsWithCategories } from '../apps/apps.service.js'
import { getCategoryImages, listCategories } from '../apps/categories.service.js'
import { listClassifications } from '../apps/classifications.service.js'
import { AppError } from '../../shared/errors/AppError.js'

export const mobileController = {
  async listApps(_request: FastifyRequest, reply: FastifyReply) {
    const apps = await listAppsWithCategories()

    return reply.send({
      success: true,
      data: {
        apps: apps.map((app) => ({
          id: app.id,
          name: app.name,
          platform: app.platform,
          categories: app.categories.map((cat) => ({
            id: cat.id,
            name: cat.name,
            type: cat.type,
            displayOrder: cat.displayOrder,
            imageCount: cat._count.imageAssignments + cat._count.uploadedImages,
          })),
        })),
      },
      message: 'Apps retrieved',
    })
  },

  async getApp(request: FastifyRequest, reply: FastifyReply) {
    const { appId } = AppIdParamSchema.parse(request.params)

    const [app, categories] = await Promise.all([
      getApp(appId),
      listCategories(appId),
    ])

    const mobileCategories = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      type: cat.type,
      displayOrder: cat.displayOrder,
      imageCount: cat._count.imageAssignments + (cat._count.uploadedImages ?? 0),
    }))

    return reply.send({
      success: true,
      data: {
        app: {
          id: app.id,
          name: app.name,
          description: app.description,
          platform: app.platform,
          about: app.about,
          privacyPolicy: app.privacyPolicy,
          termsOfUse: app.termsOfUse,
          androidShareLink: app.androidShareLink,
          iphoneShareLink: app.iphoneShareLink,
          contactEmail: app.contactEmail,
          categories: mobileCategories,
        },
      },
      message: 'App retrieved',
    })
  },

  async getCategoryContent(request: FastifyRequest, reply: FastifyReply) {
    const { appId, categoryId } = CategoryContentParamSchema.parse(request.params)
    const { page, limit, classificationId } = PaginationQuerySchema.parse(request.query)

    const result = await getCategoryImages(appId, categoryId, page, limit, classificationId)

    const items = result.images.map((img) => ({
      id: img.id,
      url: img.imageUrl,
      thumbUrl: img.thumbUrl,
      isTopRated: img.isTopRated,
      mediaType: (img as { mediaType?: string }).mediaType ?? 'IMAGE',
      classificationId: (img as { classificationId?: string | null }).classificationId ?? null,
      classificationName: (img as { classificationName?: string | null }).classificationName ?? null,
      classificationThumbnailUrl: (img as { classificationThumbnailUrl?: string | null }).classificationThumbnailUrl ?? null,
      createdAt: img.assignedAt,
    }))

    return reply.send({
      success: true,
      data: {
        items,
        pagination: result.pagination,
      },
      message: 'Content retrieved',
    })
  },

  async getClassifications(request: FastifyRequest, reply: FastifyReply) {
    const { appId, categoryId } = CategoryContentParamSchema.parse(request.params)

    // Verify category exists and is IMAGE_CLASSIFICATION type
    const categories = await listCategories(appId)
    const category = categories.find((c) => c.id === categoryId)
    if (!category) {
      throw AppError.notFound('Category not found')
    }
    if (category.type !== 'IMAGE_CLASSIFICATION') {
      throw new AppError(
        'Classifications are only available for IMAGE_CLASSIFICATION categories',
        400,
        'INVALID_CATEGORY_TYPE',
      )
    }

    const classifications = await listClassifications(categoryId)

    return reply.send({
      success: true,
      data: {
        classifications: classifications.map((cls) => ({
          id: cls.id,
          name: cls.name,
          thumbnailUrl: cls.thumbnailUrl,
          itemCount: cls._count.uploadedImages,
        })),
      },
      message: 'Classifications retrieved',
    })
  },
}
