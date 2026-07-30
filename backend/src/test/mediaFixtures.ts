import { testPrisma } from './setup.js'

export const MEDIA_TEST_APP = 'Media Test App'
export const MEDIA_TEST_APP_OTHER = 'Media Test App Other'

export interface MediaWorld {
  appId: string
  otherAppId: string
  imagesCategoryId: string
  destinationCategoryId: string
  otherAppCategoryId: string
  classificationCategoryId: string
  classificationId: string
  userId: string
}

/**
 * Builds a self-contained world for the media suites:
 *
 *   Media Test App
 *     ├── Images Category        (IMAGES)             — uploads + assignments
 *     ├── Destination Category   (IMAGES)             — bulk-move target
 *     └── Classification Category(IMAGE_CLASSIFICATION)
 *           └── Sub A            — uploads with a classification
 *           (plus uploads with classificationId = null → the "unassigned" bucket)
 *
 *   Media Test App Other
 *     └── Foreign Category       (IMAGES)             — ownership boundary tests
 */
export async function seedMediaWorld(userId: string): Promise<MediaWorld> {
  await cleanupMediaWorld()

  const app = await testPrisma.app.create({
    data: { name: MEDIA_TEST_APP, platform: 'ANDROID' },
  })
  const otherApp = await testPrisma.app.create({
    data: { name: MEDIA_TEST_APP_OTHER, platform: 'ANDROID' },
  })

  const imagesCategory = await testPrisma.category.create({
    data: { name: 'Images Category', appId: app.id, type: 'IMAGES' },
  })
  const destinationCategory = await testPrisma.category.create({
    data: { name: 'Destination Category', appId: app.id, type: 'IMAGES' },
  })
  const classificationCategory = await testPrisma.category.create({
    data: { name: 'Classification Category', appId: app.id, type: 'IMAGE_CLASSIFICATION' },
  })
  const otherAppCategory = await testPrisma.category.create({
    data: { name: 'Foreign Category', appId: otherApp.id, type: 'IMAGES' },
  })

  const classification = await testPrisma.classification.create({
    data: {
      name: 'Sub A',
      thumbnailUrl: 'https://cdn.test/sub-a.jpg',
      categoryId: classificationCategory.id,
    },
  })

  return {
    appId: app.id,
    otherAppId: otherApp.id,
    imagesCategoryId: imagesCategory.id,
    destinationCategoryId: destinationCategory.id,
    otherAppCategoryId: otherAppCategory.id,
    classificationCategoryId: classificationCategory.id,
    classificationId: classification.id,
    userId,
  }
}

export async function createUpload(opts: {
  userId: string
  categoryId: string
  classificationId?: string | null
  createdAt?: Date
  storageUrl?: string
  isTopRated?: boolean
}) {
  return testPrisma.uploadedImage.create({
    data: {
      userId: opts.userId,
      categoryId: opts.categoryId,
      classificationId: opts.classificationId ?? null,
      storageUrl: opts.storageUrl ?? `https://cdn.test/uploads/${Math.random().toString(36).slice(2)}.jpg`,
      thumbUrl: 'https://cdn.test/thumb.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 1024,
      isTopRated: opts.isTopRated ?? false,
      ...(opts.createdAt ? { createdAt: opts.createdAt } : {}),
    },
  })
}

export async function createAssignment(opts: {
  userId: string
  categoryId: string
  unsplashId?: string
  assignedAt?: Date
  isTopRated?: boolean
}) {
  return testPrisma.imageAssignment.create({
    data: {
      unsplashId: opts.unsplashId ?? `unsplash-${Math.random().toString(36).slice(2)}`,
      imageUrl: 'https://images.unsplash.test/full.jpg',
      thumbUrl: 'https://images.unsplash.test/thumb.jpg',
      photographerName: 'Test Photographer',
      photographerUrl: 'https://unsplash.test/@test',
      width: 1080,
      height: 1920,
      categoryId: opts.categoryId,
      assignedById: opts.userId,
      isTopRated: opts.isTopRated ?? false,
      ...(opts.assignedAt ? { assignedAt: opts.assignedAt } : {}),
    },
  })
}

export async function cleanupMediaWorld(): Promise<void> {
  const apps = await testPrisma.app.findMany({
    where: { name: { in: [MEDIA_TEST_APP, MEDIA_TEST_APP_OTHER] } },
    select: { id: true },
  })
  if (apps.length === 0) return

  // Categories cascade to images, assignments, and classifications.
  await testPrisma.app.deleteMany({ where: { id: { in: apps.map((a) => a.id) } } })
  await testPrisma.pendingFileDeletion.deleteMany({})
}
