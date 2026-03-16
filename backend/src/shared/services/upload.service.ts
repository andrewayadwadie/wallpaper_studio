import fs from 'fs'
import path from 'path'
import { randomUUID } from 'crypto'
import { cloudinary } from '../lib/cloudinary.js'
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

export const IMAGE_MAX_SIZE = 10 * 1024 * 1024 // 10 MB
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
      throw AppError.badRequest('Image too large (max 10 MB)', 'FILE_TOO_LARGE')
    }
  }
}

export async function storeFile(
  buffer: Buffer,
  mimeType: string,
  _originalName: string,
  resourceType: 'image' | 'video' | 'auto' = 'image',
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

  // Cloudinary branch
  try {
    const dataUri = `data:${mimeType};base64,${buffer.toString('base64')}`
    const result = await cloudinary.uploader.upload(dataUri, {
      folder: 'uploads',
      resource_type: resourceType,
      ...(env.CLOUDINARY_UPLOAD_PRESET ? { upload_preset: env.CLOUDINARY_UPLOAD_PRESET } : {}),
    })
    logger.info({ publicId: result.public_id, resourceType }, 'File stored in Cloudinary')
    return {
      storageUrl: result.secure_url,
      thumbUrl: result.secure_url,
      publicId: result.public_id,
    }
  } catch (err) {
    logger.error({ err }, 'Cloudinary upload failed')
    throw new AppError('Storage unavailable, please try again', 503, 'STORAGE_UNAVAILABLE')
  }
}
