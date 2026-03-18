import fs from 'fs'
import path from 'path'
import { randomUUID } from 'crypto'
import { PutObjectCommand } from '@aws-sdk/client-s3'
import { r2Client } from '../lib/r2.js'
import { env } from '../config/env.js'
import { AppError } from '../errors/AppError.js'
import { logger } from '../utils/logger.js'

export interface StorageResult {
  storageUrl: string
  thumbUrl: string
  publicId?: string
}

export const IMAGE_MIME_TYPES = [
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

export const VIDEO_MIME_TYPES = [
  'video/mp4',
  'video/quicktime',
  'video/x-msvideo',
  'video/x-matroska',
  'video/webm',
  'video/mpeg',
  'video/ogg',
  'video/3gpp',
]

export const IMAGE_MAX_SIZE = 20 * 1024 * 1024 // 20 MB
export const VIDEO_MAX_SIZE = 50 * 1024 * 1024 // 50 MB

export function validateMediaFile(
  mimeType: string,
  sizeBytes: number,
  mediaType: 'image' | 'video',
): void {
  if (mediaType === 'video') {
    if (!VIDEO_MIME_TYPES.includes(mimeType)) {
      throw AppError.badRequest(`Unsupported video type: ${mimeType}`, 'UNSUPPORTED_MEDIA_TYPE')
    }
    if (sizeBytes > VIDEO_MAX_SIZE) {
      throw AppError.badRequest('Video too large (max 50 MB)', 'FILE_TOO_LARGE')
    }
  } else {
    if (!IMAGE_MIME_TYPES.includes(mimeType)) {
      throw AppError.badRequest(`Unsupported image type: ${mimeType}`, 'UNSUPPORTED_MEDIA_TYPE')
    }
    if (sizeBytes > IMAGE_MAX_SIZE) {
      throw AppError.badRequest('Image too large (max 20 MB)', 'FILE_TOO_LARGE')
    }
  }
}

export async function storeFile(
  buffer: Buffer,
  mimeType: string,
  _originalName: string,
  resourceType: 'image' | 'video' | 'auto' = 'image',
  folder: string = 'uploads',
): Promise<StorageResult> {
  if (env.STORAGE_PROVIDER === 'local') {
    const ext = mimeType.split('/')[1]?.replace('svg+xml', 'svg') ?? 'bin'
    const filename = `${randomUUID()}.${ext}`
    const dir = path.resolve(env.UPLOAD_DIR)
    try {
      await fs.promises.mkdir(dir, { recursive: true })
      await fs.promises.writeFile(path.join(dir, filename), buffer)
      logger.info({ filename }, 'File stored locally')
      return { storageUrl: `/uploads/${filename}`, thumbUrl: `/uploads/${filename}` }
    } catch (err) {
      logger.error({ err }, 'Local file write failed')
      throw new AppError('Storage unavailable, please try again', 503, 'STORAGE_UNAVAILABLE')
    }
  }

  // R2 branch
  const ext = mimeType.split('/')[1]?.replace('svg+xml', 'svg') ?? 'bin'
  const key = `${folder}/${randomUUID()}.${ext}`
  try {
    await r2Client.send(
      new PutObjectCommand({
        Bucket: env.R2_BUCKET_NAME,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
      }),
    )
    const publicUrl = `${env.R2_PUBLIC_URL.replace(/\/$/, '')}/${key}`
    logger.info({ key, resourceType, folder }, 'File stored in R2')
    return {
      storageUrl: publicUrl,
      thumbUrl: publicUrl,
      publicId: key,
    }
  } catch (err) {
    logger.error({ err }, 'R2 upload failed')
    throw new AppError('Storage unavailable, please try again', 503, 'STORAGE_UNAVAILABLE')
  }
}
