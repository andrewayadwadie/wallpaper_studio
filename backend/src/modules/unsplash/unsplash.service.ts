import { createApi } from 'unsplash-js'
import { env } from '../../shared/config/env.js'
import { redis } from '../../shared/lib/redis.js'
import { AppError } from '../../shared/errors/AppError.js'
import { logger } from '../../shared/utils/logger.js'
import type { UnsplashTopic, UnsplashPhoto } from './unsplash.types.js'

const unsplash = createApi({
  accessKey: env.UNSPLASH_ACCESS_KEY,
  fetch: fetch,
})

const TOPICS_CACHE_KEY = 'unsplash:topics'
const TOPICS_TTL = 60 * 60 // 1 hour
const PHOTOS_TTL = 5 * 60 // 5 min
const SEARCH_TTL = 3 * 60 // 3 min
const PHOTO_TTL = 5 * 60 // 5 min

function mapPhoto(photo: {
  id: string
  description?: string | null
  alt_description?: string | null
  width: number
  height: number
  downloads?: number | null
  urls: { full: string; regular: string; thumb: string }
  links: { download_location: string }
  user: { name: string; links: { html: string } }
}): UnsplashPhoto {
  return {
    id: photo.id,
    description: photo.description ?? photo.alt_description ?? null,
    width: photo.width,
    height: photo.height,
    downloads: photo.downloads ?? 0,
    urls: {
      full: photo.urls.full,
      regular: photo.urls.regular,
      thumb: photo.urls.thumb,
    },
    downloadLocation: photo.links.download_location,
    photographer: {
      name: photo.user.name,
      profileUrl: photo.user.links.html,
    },
  }
}

function throwIfError(result: { type: string; errors?: string[] | null }, context: string): void {
  if (result.type === 'error') {
    if (result.errors?.some((e) => e.includes('Rate Limit') || e.includes('403'))) {
      throw new AppError('Unsplash rate limit reached', 429, 'UNSPLASH_RATE_LIMITED')
    }
    logger.error({ msg: `Unsplash ${context} error`, errors: result.errors })
    throw new AppError('Unsplash service unavailable', 502, 'UNSPLASH_UNAVAILABLE')
  }
}

export async function getTopics(): Promise<UnsplashTopic[]> {
  const cached = await redis.get(TOPICS_CACHE_KEY)
  if (cached) return JSON.parse(cached) as UnsplashTopic[]

  const result = await unsplash.topics.list({ perPage: 30, orderBy: 'featured' })
  throwIfError(result, 'topics')

  const topics: UnsplashTopic[] = (result.response?.results ?? []).map((t) => ({
    id: t.id,
    slug: t.slug,
    title: t.title,
    totalPhotos: t.total_photos,
    coverPhoto: t.cover_photo
      ? { urls: { thumb: t.cover_photo.urls.thumb, regular: t.cover_photo.urls.regular } }
      : null,
  }))

  await redis.setex(TOPICS_CACHE_KEY, TOPICS_TTL, JSON.stringify(topics))
  return topics
}

export async function getPhotosByTopic(
  topicIdOrSlug: string,
  page: number,
  perPage: number,
): Promise<{ photos: UnsplashPhoto[]; page: number; perPage: number }> {
  const cacheKey = `unsplash:topic:${topicIdOrSlug}:page:${page}`
  const cached = await redis.get(cacheKey)
  if (cached) return JSON.parse(cached)

  const result = await unsplash.topics.getPhotos({ topicIdOrSlug, page, perPage })
  throwIfError(result, 'photos')

  const photos = (result.response?.results ?? []).map(mapPhoto)
  const data = { photos, page, perPage }
  await redis.setex(cacheKey, PHOTOS_TTL, JSON.stringify(data))
  return data
}

export async function searchPhotos(
  query: string,
  page: number,
  perPage: number,
): Promise<{ photos: UnsplashPhoto[]; total: number; totalPages: number; page: number; perPage: number }> {
  const safeQuery = query.toLowerCase().trim()
  const cacheKey = `unsplash:search:${safeQuery}:page:${page}`
  const cached = await redis.get(cacheKey)
  if (cached) return JSON.parse(cached)

  const result = await unsplash.search.getPhotos({ query, page, perPage })
  throwIfError(result, 'search')

  const photos = (result.response?.results ?? []).map(mapPhoto)
  const data = {
    photos,
    total: result.response?.total ?? 0,
    totalPages: result.response?.total_pages ?? 0,
    page,
    perPage,
  }
  await redis.setex(cacheKey, SEARCH_TTL, JSON.stringify(data))
  return data
}

export async function getPhoto(photoId: string): Promise<UnsplashPhoto> {
  const cacheKey = `unsplash:photo:${photoId}`
  const cached = await redis.get(cacheKey)
  if (cached) return JSON.parse(cached) as UnsplashPhoto

  const result = await unsplash.photos.get({ photoId })

  if (result.type === 'error') {
    const errors = result.errors ?? []
    if (errors.some((e) => e.includes('not found') || e.includes('404'))) {
      throw new AppError('Photo not found', 404, 'PHOTO_NOT_FOUND')
    }
    if (errors.some((e) => e.includes('Rate Limit') || e.includes('403'))) {
      throw new AppError('Unsplash rate limit reached', 429, 'UNSPLASH_RATE_LIMITED')
    }
    throw new AppError('Photo not found', 404, 'PHOTO_NOT_FOUND')
  }
  if (!result.response) {
    throw new AppError('Photo not found', 404, 'PHOTO_NOT_FOUND')
  }

  const photo = mapPhoto(result.response as Parameters<typeof mapPhoto>[0])
  await redis.setex(cacheKey, PHOTO_TTL, JSON.stringify(photo))
  return photo
}

export async function triggerDownload(downloadLocation: string): Promise<string> {
  try {
    const result = await unsplash.photos.trackDownload({ downloadLocation })
    if (result.type === 'success' && result.response && 'url' in result.response) {
      return (result.response as { url: string }).url
    }
  } catch (err) {
    logger.warn({ msg: 'Unsplash download registration failed', error: (err as Error).message })
  }
  // Return the download location as fallback (non-blocking per FR-012)
  return downloadLocation
}
