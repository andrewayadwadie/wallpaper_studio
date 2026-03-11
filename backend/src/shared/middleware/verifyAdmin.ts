import type { FastifyReply, FastifyRequest } from 'fastify'
import { AppError } from '../errors/AppError.js'

export async function verifyAdmin(request: FastifyRequest, _reply: FastifyReply): Promise<void> {
  if (request.user.role !== 'ADMIN') {
    throw AppError.forbidden('Admin access required')
  }
}
