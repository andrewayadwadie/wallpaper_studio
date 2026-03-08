import type { FastifyReply, FastifyRequest } from 'fastify'
import * as appsService from './apps.service.js'

export const appsController = {
  async getApps(_request: FastifyRequest, reply: FastifyReply) {
    const apps = await appsService.getAppsWithCategories()
    return reply.status(200).send({ success: true, data: { apps }, message: 'OK' })
  },
}
