import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { LoginRequestSchema, RegisterAdminSchema, UpdateCredentialsSchema } from './auth.schema.js'
import { loginService, logoutService, refreshService, registerAdmin, updateCredentials, deleteUser } from './auth.service.js'

const REFRESH_COOKIE_NAME = 'refreshToken'
const REFRESH_COOKIE_TTL = 7 * 24 * 60 * 60 // 7 days in seconds

function setRefreshCookie(reply: FastifyReply, token: string) {
  void reply.setCookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env['NODE_ENV'] === 'production',
    sameSite: 'strict',
    path: '/api/v1/auth',
    maxAge: REFRESH_COOKIE_TTL,
  })
}

function clearRefreshCookie(reply: FastifyReply) {
  void reply.setCookie(REFRESH_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env['NODE_ENV'] === 'production',
    sameSite: 'strict',
    path: '/api/v1/auth',
    maxAge: 0,
  })
}

export function createAuthController(app: FastifyInstance) {
  return {
    async login(request: FastifyRequest, reply: FastifyReply) {
      const parsed = LoginRequestSchema.safeParse(request.body)
      if (!parsed.success) {
        return reply.status(422).send({
          success: false,
          data: {
            errors: parsed.error.issues.map((i) => ({
              field: i.path.join('.'),
              message: i.message,
            })),
          },
          message: 'Validation failed',
        })
      }

      const { response, rawRefreshToken } = await loginService(parsed.data, app)
      setRefreshCookie(reply, rawRefreshToken)

      return reply.status(200).send({
        success: true,
        data: response,
        message: 'Login successful',
      })
    },

    async refresh(request: FastifyRequest, reply: FastifyReply) {
      const rawToken = request.cookies[REFRESH_COOKIE_NAME]
      const { newRawRefreshToken, ...result } = await refreshService(rawToken, app)
      setRefreshCookie(reply, newRawRefreshToken)
      return reply.status(200).send({
        success: true,
        data: result,
        message: 'Token refreshed',
      })
    },

    async logout(request: FastifyRequest, reply: FastifyReply) {
      const rawToken = request.cookies[REFRESH_COOKIE_NAME]
      await logoutService(rawToken, request.user.sub)
      clearRefreshCookie(reply)

      return reply.status(200).send({
        success: true,
        data: null,
        message: 'Logged out successfully',
      })
    },

    async register(request: FastifyRequest, reply: FastifyReply) {
      const parsed = RegisterAdminSchema.safeParse(request.body)
      if (!parsed.success) {
        return reply.status(422).send({
          success: false,
          data: {
            errors: parsed.error.issues.map((i) => ({
              field: i.path.join('.'),
              message: i.message,
            })),
          },
          message: 'Validation failed',
        })
      }

      const user = await registerAdmin(parsed.data, app)

      return reply.status(201).send({
        success: true,
        data: user,
        message: 'Admin account created successfully',
      })
    },

    async updateCredentials(request: FastifyRequest, reply: FastifyReply) {
      const parsed = UpdateCredentialsSchema.safeParse(request.body)
      if (!parsed.success) {
        return reply.status(422).send({
          success: false,
          data: {
            errors: parsed.error.issues.map((i) => ({
              field: i.path.join('.'),
              message: i.message,
            })),
          },
          message: 'Validation failed',
        })
      }

      const user = await updateCredentials(request.user.sub, parsed.data)

      return reply.status(200).send({
        success: true,
        data: user,
        message: 'Credentials updated successfully',
      })
    },

    async deleteUser(request: FastifyRequest, reply: FastifyReply) {
      const { userId } = (request.params as { userId: string })
      await deleteUser(userId, request.user.sub)

      return reply.status(204).send()
    },
  }
}
