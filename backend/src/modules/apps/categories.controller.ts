import type { FastifyReply, FastifyRequest } from 'fastify'
import { CreateCategorySchema, UpdateCategorySchema, ListCategoriesQuerySchema } from './categories.schema.js'
import * as categoriesService from './categories.service.js'

export const categoriesController = {
  async listCategories(
    request: FastifyRequest,
    reply: FastifyReply,
  ) {
    const queryParsed = ListCategoriesQuerySchema.safeParse(request.query)
    const typeFilter = queryParsed.success ? queryParsed.data.type : undefined
    const categories = await categoriesService.listCategories(
      (request.params as { appId: string }).appId,
      typeFilter,
    )
    return reply.status(200).send({ success: true, data: { categories }, message: 'OK' })
  },

  async createCategory(
    request: FastifyRequest,
    reply: FastifyReply,
  ) {
    const parsed = CreateCategorySchema.safeParse(request.body)
    if (!parsed.success) {
      return reply
        .status(422)
        .send({ success: false, data: null, message: parsed.error.issues[0]?.message ?? 'Validation error' })
    }
    const category = await categoriesService.createCategory((request.params as { appId: string }).appId, parsed.data)
    return reply.status(201).send({ success: true, data: { category }, message: 'Category created' })
  },

  async updateCategory(
    request: FastifyRequest,
    reply: FastifyReply,
  ) {
    const parsed = UpdateCategorySchema.safeParse(request.body)
    if (!parsed.success) {
      return reply
        .status(422)
        .send({ success: false, data: null, message: parsed.error.issues[0]?.message ?? 'Validation error' })
    }
    const params = request.params as { appId: string; categoryId: string }
    const category = await categoriesService.updateCategory(
      params.appId,
      params.categoryId,
      parsed.data,
    )
    return reply.status(200).send({ success: true, data: { category }, message: 'Category updated' })
  },

  async deleteCategory(
    request: FastifyRequest,
    reply: FastifyReply,
  ) {
    const params = request.params as { appId: string; categoryId: string }
    await categoriesService.deleteCategory(
      params.appId,
      params.categoryId,
      request.user.sub,
    )
    return reply.status(200).send({ success: true, data: null, message: 'Category deleted' })
  },

  async getImages(
    request: FastifyRequest,
    reply: FastifyReply,
  ) {
    const params = request.params as { appId: string; categoryId: string }
    const query = request.query as { page?: string; limit?: string; classificationId?: string }
    const page = Math.max(1, parseInt(query.page ?? '1', 10) || 1)
    const limit = Math.min(50, Math.max(1, parseInt(query.limit ?? '20', 10) || 20))
    const classificationId = query.classificationId || undefined
    const data = await categoriesService.getCategoryImages(
      params.appId,
      params.categoryId,
      page,
      limit,
      classificationId,
    )
    return reply.status(200).send({ success: true, data, message: 'OK' })
  },
}
