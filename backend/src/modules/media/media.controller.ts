import type { FastifyReply, FastifyRequest } from 'fastify'
import { AppError } from '../../shared/errors/AppError.js'
import * as mediaService from './media.service.js'
import {
  BulkDeleteBodySchema,
  BulkUpdateBodySchema,
  ChildrenParamsSchema,
  ChildrenQuerySchema,
} from './media.schema.js'
import type { z } from 'zod'

function unprocessable(error: z.ZodError): never {
  throw AppError.unprocessable(error.issues[0]?.message ?? 'Validation error')
}

export const mediaController = {
  async getChildren(request: FastifyRequest, reply: FastifyReply) {
    const params = ChildrenParamsSchema.safeParse(request.params)
    if (!params.success) unprocessable(params.error)

    const query = ChildrenQuerySchema.safeParse(request.query)
    if (!query.success) unprocessable(query.error)

    const data = await mediaService.getChildren(
      {
        appId: params.data.appId,
        categoryId: params.data.categoryId,
        classificationId: query.data.classificationId ?? null,
      },
      query.data.cursor,
      query.data.limit,
    )

    return reply.status(200).send({ success: true, data, message: 'OK' })
  },

  async bulkDelete(request: FastifyRequest, reply: FastifyReply) {
    const body = BulkDeleteBodySchema.safeParse(request.body)
    if (!body.success) unprocessable(body.error)

    const data = await mediaService.bulkDelete(
      body.data.scope,
      body.data.selection,
      request.user.sub,
    )

    return reply.status(200).send({
      success: true,
      data,
      message: `Deleted ${data.affected} of ${data.attempted} items`,
    })
  },

  async bulkUpdate(request: FastifyRequest, reply: FastifyReply) {
    const body = BulkUpdateBodySchema.safeParse(request.body)
    if (!body.success) unprocessable(body.error)

    const data = await mediaService.bulkUpdate(
      body.data.scope,
      body.data.selection,
      body.data.changes,
      request.user.sub,
    )

    return reply.status(200).send({
      success: true,
      data,
      message: `Updated ${data.affected} of ${data.attempted} items`,
    })
  },
}
