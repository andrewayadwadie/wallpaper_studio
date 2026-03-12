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

export async function storeFile(
  buffer: Buffer,
  mimeType: string,
  _originalName: string,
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
      ...(env.CLOUDINARY_UPLOAD_PRESET ? { upload_preset: env.CLOUDINARY_UPLOAD_PRESET } : {}),
    })
    logger.info({ publicId: result.public_id }, 'File stored in Cloudinary')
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
