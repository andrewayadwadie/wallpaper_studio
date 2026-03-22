import type { FastifyReply, FastifyRequest } from 'fastify'
import {
  ClassificationParamsSchema,
  ClassificationIdParamsSchema,
  CreateClassificationSchema,
  UpdateClassificationSchema,
} from './classifications.schema.js'
import * as classificationsService from './classifications.service.js'

const IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/avif',
  'image/svg+xml',
]

const MAX_THUMBNAIL_BYTES = 20 * 1024 * 1024 // 20 MB

export const classificationsController = {
  async listClassifications(request: FastifyRequest, reply: FastifyReply) {
    const paramsParsed = ClassificationParamsSchema.safeParse(request.params)
    if (!paramsParsed.success) {
      return reply.status(422).send({
        success: false,
        data: null,
        message: paramsParsed.error.issues[0]?.message ?? 'Validation error',
      })
    }
    const classifications = await classificationsService.listClassifications(paramsParsed.data.categoryId)
    return reply.status(200).send({ success: true, data: { classifications }, message: 'OK' })
  },

  async createClassification(request: FastifyRequest, reply: FastifyReply) {
    const paramsParsed = ClassificationParamsSchema.safeParse(request.params)
    if (!paramsParsed.success) {
      return reply.status(422).send({
        success: false,
        data: null,
        message: paramsParsed.error.issues[0]?.message ?? 'Validation error',
      })
    }

    let fileBuffer: Buffer | null = null
    let fileMimeType = ''
    const fields: Record<string, string> = {}

    for await (const part of request.parts()) {
      if (part.type === 'file') {
        const chunks: Buffer[] = []
        for await (const chunk of part.file) chunks.push(chunk)
        fileBuffer = Buffer.concat(chunks)
        fileMimeType = part.mimetype
      } else {
        fields[part.fieldname] = part.value as string
      }
    }

    if (!fileBuffer) {
      return reply.status(400).send({ success: false, data: null, message: 'Thumbnail file is required' })
    }

    if (!IMAGE_MIME_TYPES.includes(fileMimeType)) {
      return reply.status(415).send({
        success: false,
        data: null,
        message: `Unsupported file type: ${fileMimeType}`,
      })
    }

    if (fileBuffer.byteLength > MAX_THUMBNAIL_BYTES) {
      return reply.status(413).send({
        success: false,
        data: null,
        message: 'Thumbnail too large (max 20 MB)',
      })
    }

    const bodyParsed = CreateClassificationSchema.safeParse(fields)
    if (!bodyParsed.success) {
      return reply.status(422).send({
        success: false,
        data: null,
        message: bodyParsed.error.issues[0]?.message ?? 'Validation error',
      })
    }

    const classification = await classificationsService.createClassification(
      paramsParsed.data.appId,
      paramsParsed.data.categoryId,
      bodyParsed.data.name,
      fileBuffer,
      fileMimeType,
    )
    return reply.status(201).send({ success: true, data: { classification }, message: 'Classification created' })
  },

  async updateClassification(request: FastifyRequest, reply: FastifyReply) {
    const paramsParsed = ClassificationIdParamsSchema.safeParse(request.params)
    if (!paramsParsed.success) {
      return reply.status(422).send({
        success: false,
        data: null,
        message: paramsParsed.error.issues[0]?.message ?? 'Validation error',
      })
    }

    let fileBuffer: Buffer | undefined
    let fileMimeType: string | undefined
    const fields: Record<string, string> = {}

    for await (const part of request.parts()) {
      if (part.type === 'file') {
        const chunks: Buffer[] = []
        for await (const chunk of part.file) chunks.push(chunk)
        fileBuffer = Buffer.concat(chunks)
        fileMimeType = part.mimetype
      } else {
        fields[part.fieldname] = part.value as string
      }
    }

    if (fileBuffer && fileMimeType) {
      if (!IMAGE_MIME_TYPES.includes(fileMimeType)) {
        return reply.status(415).send({
          success: false,
          data: null,
          message: `Unsupported file type: ${fileMimeType}`,
        })
      }
      if (fileBuffer.byteLength > MAX_THUMBNAIL_BYTES) {
        return reply.status(413).send({
          success: false,
          data: null,
          message: 'Thumbnail too large (max 20 MB)',
        })
      }
    }

    // If there are fields to validate, parse them; name is optional for update
    const hasNameField = fields.name !== undefined
    if (!hasNameField && !fileBuffer) {
      return reply.status(422).send({
        success: false,
        data: null,
        message: 'At least one field (name or thumbnail) is required',
      })
    }

    let name: string | undefined
    if (hasNameField) {
      const bodyParsed = UpdateClassificationSchema.safeParse(fields)
      if (!bodyParsed.success) {
        return reply.status(422).send({
          success: false,
          data: null,
          message: bodyParsed.error.issues[0]?.message ?? 'Validation error',
        })
      }
      name = bodyParsed.data.name
    }

    const classification = await classificationsService.updateClassification(
      paramsParsed.data.appId,
      paramsParsed.data.categoryId,
      paramsParsed.data.classificationId,
      name,
      fileBuffer,
      fileMimeType,
    )
    return reply.status(200).send({ success: true, data: { classification }, message: 'Classification updated' })
  },

  async deleteClassification(request: FastifyRequest, reply: FastifyReply) {
    const paramsParsed = ClassificationIdParamsSchema.safeParse(request.params)
    if (!paramsParsed.success) {
      return reply.status(422).send({
        success: false,
        data: null,
        message: paramsParsed.error.issues[0]?.message ?? 'Validation error',
      })
    }

    const result = await classificationsService.deleteClassification(
      paramsParsed.data.appId,
      paramsParsed.data.categoryId,
      paramsParsed.data.classificationId,
      request.user.sub,
    )
    return reply.status(200).send({
      success: true,
      data: { deletedImageCount: result.deletedImageCount },
      message: 'Classification deleted',
    })
  },
}
