import type { FastifyRequest, FastifyReply } from 'fastify'
import crypto from 'crypto'
import { AppIdParamSchema, CategoryContentParamSchema, PaginationQuerySchema, RegisterUserSchema, AppIdForRegisterSchema } from './mobile.schema.js'
import { getApp, listAppsWithCategories } from '../apps/apps.service.js'
import { getCategoryImages, listCategories } from '../apps/categories.service.js'
import { listClassifications } from '../apps/classifications.service.js'
import { findByTokenHash, registerMobileUser } from '../app-users/app-users.service.js'
import { AppError } from '../../shared/errors/AppError.js'

export const mobileController = {
  async listApps(request: FastifyRequest, reply: FastifyReply) {
    const apps = await listAppsWithCategories()

    const apps_mapped = apps.map((app) => ({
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
    }))

    return reply.send({
      success: true,
      data: {
        apps: apps_mapped,
        ...(request.appUser ? { user: { id: request.appUser.id, name: request.appUser.name, userType: request.appUser.userType } } : {}),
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
        ...(request.appUser ? { user: { id: request.appUser.id, name: request.appUser.name, userType: request.appUser.userType } } : {}),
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
        ...(request.appUser ? { user: { id: request.appUser.id, name: request.appUser.name, userType: request.appUser.userType } } : {}),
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
        ...(request.appUser ? { user: { id: request.appUser.id, name: request.appUser.name, userType: request.appUser.userType } } : {}),
      },
      message: 'Classifications retrieved',
    })
  },

  async checkUserStatus(request: FastifyRequest, reply: FastifyReply) {
    const token = request.headers['x-user-token']
    if (!token) {
      return reply.status(401).send({
        success: false,
        data: null,
        message: 'Token is required',
      })
    }

    const tokenHash = crypto.createHash('sha256').update(token as string).digest('hex')
    const user = await findByTokenHash(tokenHash)

    if (!user) {
      return reply.status(401).send({
        success: false,
        data: null,
        message: 'Invalid or expired token',
      })
    }

    return reply.send({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        deviceId: user.deviceId,
        userType: user.userType,
        appId: user.appId,
        createdAt: user.createdAt,
      },
      message: 'User status retrieved',
    })
  },

  async registerUser(request: FastifyRequest, reply: FastifyReply) {
    const parsedParams = AppIdForRegisterSchema.parse(request.params)
    const parsedBody = RegisterUserSchema.parse(request.body)

    const { user, token } = await registerMobileUser(
      parsedParams.appId,
      parsedBody.deviceId,
      parsedBody.name,
      parsedBody.email,
    )

    const statusCode = Math.abs(new Date().getTime() - new Date(user.createdAt).getTime()) < 5000 ? 201 : 200

    return reply.status(statusCode).send({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          deviceId: user.deviceId,
          userType: user.userType,
          createdAt: user.createdAt,
        },
        token,
      },
      message: 'User registered successfully',
    })
  },
}
