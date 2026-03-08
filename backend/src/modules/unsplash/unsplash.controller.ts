import type { FastifyReply, FastifyRequest } from 'fastify'
import { AppError } from '../../shared/errors/AppError.js'
import * as unsplashService from './unsplash.service.js'
import {
  PhotosByTopicSchema,
  SearchPhotosSchema,
  TriggerDownloadSchema,
} from './unsplash.schema.js'

export const unsplashController = {
  async getCategories(_request: FastifyRequest, reply: FastifyReply) {
    const topics = await unsplashService.getTopics()
    return reply.status(200).send({ success: true, data: { topics }, message: 'OK' })
  },

  async getPhotosByTopic(request: FastifyRequest, reply: FastifyReply) {
    const parsed = PhotosByTopicSchema.safeParse(request.query)
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
      return reply.status(422).send({ success: false, data: { errors: issues }, message: 'Validation failed' })
    }
    const { category, page, perPage } = parsed.data
    const result = await unsplashService.getPhotosByTopic(category, page, perPage)
    return reply.status(200).send({ success: true, data: result, message: 'OK' })
  },

  async searchPhotos(request: FastifyRequest, reply: FastifyReply) {
    const parsed = SearchPhotosSchema.safeParse(request.query)
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
      return reply.status(422).send({ success: false, data: { errors: issues }, message: 'Validation failed' })
    }
    const { query, page, perPage } = parsed.data
    const result = await unsplashService.searchPhotos(query, page, perPage)
    return reply.status(200).send({ success: true, data: result, message: 'OK' })
  },

  async getPhoto(request: FastifyRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string }
    if (!id) throw AppError.badRequest('Photo ID required')
    const photo = await unsplashService.getPhoto(id)
    return reply.status(200).send({ success: true, data: { photo }, message: 'OK' })
  },

  async triggerDownload(request: FastifyRequest, reply: FastifyReply) {
    const parsed = TriggerDownloadSchema.safeParse(request.body)
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
      return reply.status(422).send({ success: false, data: { errors: issues }, message: 'Validation failed' })
    }
    const downloadUrl = await unsplashService.triggerDownload(parsed.data.downloadLocation)
    return reply.status(200).send({ success: true, data: { downloadUrl }, message: 'Download registered' })
  },
}
