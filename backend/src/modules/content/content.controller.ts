import type { FastifyReply, FastifyRequest } from 'fastify'
import * as contentService from './content.service.js'
import { AssignImageSchema, UpdateImageSchema, UploadImageSchema } from './content.schema.js'

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/bmp',
  'image/tiff',
  'image/webp',
  'image/avif',
  'image/heic',
  'image/svg+xml',
  'image/x-icon',
]

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

export const contentController = {
  async uploadImage(request: FastifyRequest, reply: FastifyReply) {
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
      return reply.status(400).send({ success: false, data: null, message: 'No file provided' })
    }

    if (!ALLOWED_MIME_TYPES.includes(fileMimeType)) {
      return reply.status(415).send({
        success: false,
        data: null,
        message: `Unsupported file type: ${fileMimeType}`,
      })
    }

    if (fileBuffer.byteLength > MAX_UPLOAD_BYTES) {
      return reply.status(413).send({
        success: false,
        data: null,
        message: 'File too large (max 10 MB)',
      })
    }

    const parsed = UploadImageSchema.safeParse(fields)
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
      return reply.status(422).send({ success: false, data: { errors: issues }, message: 'Validation failed' })
    }

    const userId = request.user.sub
    const record = await contentService.uploadImage(parsed.data, fileBuffer, fileMimeType, fileBuffer.byteLength, userId)

    request.log.info({ recordId: record.id }, 'Image uploaded successfully')

    return reply.status(201).send({
      success: true,
      data: {
        id: record.id,
        storageUrl: record.storageUrl,
        thumbUrl: record.thumbUrl,
        mimeType: record.mimeType,
        sizeBytes: record.sizeBytes,
        isTopRated: record.isTopRated,
        categoryId: record.categoryId,
        createdAt: record.createdAt,
      },
      message: 'Image uploaded successfully',
    })
  },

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
