import { PrismaClient, Provider } from '@prisma/client'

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
}
