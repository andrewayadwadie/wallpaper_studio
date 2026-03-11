import type { FastifyReply, FastifyRequest } from 'fastify'
import * as contentService from './content.service.js'
import { AssignImageSchema, UpdateImageSchema } from './content.schema.js'

export const contentController = {
  async assignImage(request: FastifyRequest, reply: FastifyReply) {
    const parsed = AssignImageSchema.safeParse(request.body)
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
      return reply.status(422).send({ success: false, data: { errors: issues }, message: 'Validation failed' })
    }

    const userId = request.user.sub
    const assignment = await contentService.assignImage(parsed.data, userId)

    return reply.status(201).send({
      success: true,
      data: {
        id: assignment.id,
        unsplashId: assignment.unsplashId,
        categoryId: assignment.categoryId,
        isTopRated: assignment.isTopRated,
        assignedAt: assignment.assignedAt,
      },
      message: 'Image assigned successfully',
    })
  },

  async updateImage(request: FastifyRequest, reply: FastifyReply) {
    const parsed = UpdateImageSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ success: false, data: null, message: parsed.error.issues[0]?.message ?? 'Validation error' })
    }
    const image = await contentService.updateImage((request.params as { imageId: string }).imageId, parsed.data)
    return reply.status(200).send({ success: true, data: { image }, message: 'Image updated' })
  },

  async deleteImage(request: FastifyRequest, reply: FastifyReply) {
    await contentService.deleteImage((request.params as { imageId: string }).imageId, request.user.sub)
    return reply.status(200).send({ success: true, data: null, message: 'Image deleted' })
  },
}
