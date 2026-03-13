import { PrismaClient, Provider, Prisma } from '@prisma/client'

const prisma = new PrismaClient()

export interface CreateGeneratedImageData {
  userId: string
  prompt: string
  style: string
  size: string
  provider: Provider
  cloudinaryUrl: string
  cloudinaryId: string
  aspectRatio: string
}

export const aiRepository = {
  async create(data: CreateGeneratedImageData) {
    return prisma.generatedImage.create({ data })
  },

  async findById(id: string, userId: string) {
    return prisma.generatedImage.findFirst({
      where: { id, userId },
    })
  },

  async findByUserId(userId: string, page: number, limit: number) {
    const skip = (page - 1) * limit
    const [items, total] = await Promise.all([
      prisma.generatedImage.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.generatedImage.count({ where: { userId } }),
    ])
    return { items, total }
  },

  async saveToApp(
    generatedImageId: string,
    userId: string,
    categoryId: string,
    isTopRated: boolean,
  ) {
    const image = await prisma.generatedImage.findFirst({
      where: { id: generatedImageId, userId },
    })
    if (!image) return null

    // Parse width/height from size string e.g. "1080x1920"
    const [w, h] = image.size.split('x').map(Number)
    const width = w ?? 1080
    const height = h ?? 1920

    // Use "ai-{id}" as synthetic unsplashId (max 50 chars, UUID is 36 + "ai-" = 39)
    const unsplashId = `ai-${image.id}`

    try {
      return await prisma.imageAssignment.create({
        data: {
          unsplashId,
          imageUrl: image.cloudinaryUrl,
          thumbUrl: image.cloudinaryUrl,
          photographerName: 'AI Generated',
          photographerUrl: 'https://cloudinary.com',
          description: image.prompt.slice(0, 1000),
          width,
          height,
          isTopRated,
          categoryId,
          assignedById: userId,
        },
      })
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        return 'DUPLICATE' as const
      }
      throw err
    }
  },
}
