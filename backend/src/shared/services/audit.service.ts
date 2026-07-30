import type { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma.js'

/**
 * Writes a durable audit record. `metadata` is optional so every existing call
 * site keeps working; bulk media operations use it to record counts and the
 * affected item references, which a single `resourceId` cannot express
 * (spec FR-037). Never store credentials or full request payloads (FR-039).
 */
export async function createAuditLog(
  actorId: string,
  action: string,
  resourceType: string,
  resourceId: string,
  metadata?: Prisma.InputJsonValue,
): Promise<void> {
  await prisma.auditLog.create({
    data: {
      actorId,
      action,
      resourceType,
      resourceId,
      ...(metadata !== undefined ? { metadata } : {}),
    },
  })
}
