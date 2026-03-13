import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function createAuditLog(
  actorId: string,
  action: string,
  resourceType: string,
  resourceId: string,
): Promise<void> {
  await prisma.auditLog.create({
    data: { actorId, action, resourceType, resourceId },
  })
}
