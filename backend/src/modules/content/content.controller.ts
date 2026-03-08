import type { FastifyReply, FastifyRequest } from 'fastify'
import * as contentService from './content.service.js'
import { AssignImageSchema } from './content.schema.js'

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
}
