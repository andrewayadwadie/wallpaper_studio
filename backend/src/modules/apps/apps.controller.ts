import type { FastifyReply, FastifyRequest } from 'fastify'
import { CreateAppSchema, UpdateAppSchema, GetAppProfileParamsSchema } from './apps.schema.js'
import * as appsService from './apps.service.js'

export const appsController = {
  async listApps(_request: FastifyRequest, reply: FastifyReply) {
    const apps = await appsService.listApps()
    return reply.status(200).send({ success: true, data: { apps }, message: 'OK' })
  },

  async getApp(request: FastifyRequest, reply: FastifyReply) {
    const app = await appsService.getApp((request.params as { id: string }).id)
    return reply.status(200).send({ success: true, data: { app }, message: 'OK' })
  },

  async createApp(request: FastifyRequest, reply: FastifyReply) {
    const parsed = CreateAppSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(422).send({ success: false, data: null, message: parsed.error.issues[0]?.message ?? 'Validation error' })
    }
    const app = await appsService.createApp(parsed.data)
    return reply.status(201).send({ success: true, data: { app }, message: 'App created' })
  },

  async updateApp(request: FastifyRequest, reply: FastifyReply) {
    const parsed = UpdateAppSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(422).send({ success: false, data: null, message: parsed.error.issues[0]?.message ?? 'Validation error' })
    }
    const app = await appsService.updateApp((request.params as { id: string }).id, parsed.data)
    return reply.status(200).send({ success: true, data: { app }, message: 'App updated' })
  },

  async deleteApp(request: FastifyRequest, reply: FastifyReply) {
    await appsService.deleteApp((request.params as { id: string }).id, request.user.sub)
    return reply.status(200).send({ success: true, data: null, message: 'App deleted' })
  },

  async getAppProfile(request: FastifyRequest, reply: FastifyReply) {
    const parsed = GetAppProfileParamsSchema.safeParse(request.params)
    if (!parsed.success) {
      return reply.status(422).send({ success: false, data: null, message: parsed.error.issues[0]?.message ?? 'Validation error' })
    }
    const profile = await appsService.getAppProfile(parsed.data.id)
    return reply.status(200).send({ success: true, data: { profile }, message: 'OK' })
  },
}
