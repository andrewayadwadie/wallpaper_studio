import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function getAppsWithCategories() {
  const apps = await prisma.app.findMany({
    include: {
      categories: {
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      },
    },
    orderBy: { name: 'asc' },
  })
  return apps
}
