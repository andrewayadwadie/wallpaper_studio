import type { FastifyReply, FastifyRequest } from 'fastify'
import { AppIdParamSchema, UserIdParamSchema, CreateAppUserSchema, UpdateAppUserSchema, ListAppUsersQuerySchema } from './app-users.schema.js'
import * as appUsersService from './app-users.service.js'

export const appUsersController = {
  async listAppUsers(request: FastifyRequest, reply: FastifyReply) {
    const parsedParams = AppIdParamSchema.safeParse(request.params)
    if (!parsedParams.success) {
      return reply.status(422).send({ success: false, data: null, message: parsedParams.error.issues[0]?.message ?? 'Validation error' })
    }

    const parsedQuery = ListAppUsersQuerySchema.safeParse(request.query)
    if (!parsedQuery.success) {
      return reply.status(422).send({ success: false, data: null, message: parsedQuery.error.issues[0]?.message ?? 'Validation error' })
    }

    const result = await appUsersService.listAppUsers(parsedParams.data.appId, parsedQuery.data)
    return reply.send({ success: true, data: result, message: 'Users retrieved successfully' })
  },

  async getAppUser(request: FastifyRequest, reply: FastifyReply) {
    const parsedParams = UserIdParamSchema.safeParse(request.params)
    if (!parsedParams.success) {
      return reply.status(422).send({ success: false, data: null, message: parsedParams.error.issues[0]?.message ?? 'Validation error' })
    }

    const user = await appUsersService.getAppUser(parsedParams.data.appId, parsedParams.data.userId)
    return reply.send({ success: true, data: user, message: 'User retrieved successfully' })
  },

  async createAppUser(request: FastifyRequest, reply: FastifyReply) {
    const parsedParams = AppIdParamSchema.safeParse(request.params)
    if (!parsedParams.success) {
      return reply.status(422).send({ success: false, data: null, message: parsedParams.error.issues[0]?.message ?? 'Validation error' })
    }

    const parsedBody = CreateAppUserSchema.safeParse(request.body)
    if (!parsedBody.success) {
      return reply.status(422).send({ success: false, data: null, message: parsedBody.error.issues[0]?.message ?? 'Validation error' })
    }

    const user = await appUsersService.createAppUser(parsedParams.data.appId, parsedBody.data)
    return reply.status(201).send({ success: true, data: user, message: 'User created successfully' })
  },

  async updateAppUser(request: FastifyRequest, reply: FastifyReply) {
    const parsedParams = UserIdParamSchema.safeParse(request.params)
    if (!parsedParams.success) {
      return reply.status(422).send({ success: false, data: null, message: parsedParams.error.issues[0]?.message ?? 'Validation error' })
    }

    const parsedBody = UpdateAppUserSchema.safeParse(request.body)
    if (!parsedBody.success) {
      return reply.status(422).send({ success: false, data: null, message: parsedBody.error.issues[0]?.message ?? 'Validation error' })
    }

    const user = await appUsersService.updateAppUser(parsedParams.data.appId, parsedParams.data.userId, parsedBody.data)
    return reply.send({ success: true, data: user, message: 'User updated successfully' })
  },

  async deleteAppUser(request: FastifyRequest, reply: FastifyReply) {
    const parsedParams = UserIdParamSchema.safeParse(request.params)
    if (!parsedParams.success) {
      return reply.status(422).send({ success: false, data: null, message: parsedParams.error.issues[0]?.message ?? 'Validation error' })
    }

    await appUsersService.deleteAppUser(parsedParams.data.appId, parsedParams.data.userId)
    return reply.send({ success: true, data: null, message: 'User deleted successfully' })
  },
}
