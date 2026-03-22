import crypto from 'crypto'
import type { FastifyRequest } from 'fastify'
import type { AppUser } from '@prisma/client'
import { prisma } from '../../shared/lib/prisma.js'

declare module 'fastify' {
  interface FastifyRequest {
    appUser: AppUser | null
  }
}

export async function resolveUserToken(request: FastifyRequest): Promise<void> {
  const token = request.headers['x-user-token']

  if (!token) {
    request.appUser = null
    return
  }

  const tokenHash = crypto.createHash('sha256').update(token as string).digest('hex')
  const user = await prisma.appUser.findUnique({
    where: { tokenHash },
  })

  request.appUser = user || null
}
