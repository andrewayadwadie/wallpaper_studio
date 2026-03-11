import type { FastifyReply, FastifyRequest } from 'fastify'
import { AppError } from '../errors/AppError.js'

export interface JwtPayload {
  sub: string
  email?: string
  role?: 'ADMIN'
  iat?: number
  exp?: number
}

// Augment @fastify/jwt so request.user resolves to JwtPayload
declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JwtPayload
    user: JwtPayload
  }
}

export async function verifyToken(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  try {
    await request.jwtVerify()
  } catch {
    throw AppError.unauthorized('Authentication required')
  }
}
