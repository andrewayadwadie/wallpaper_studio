import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify'
import { AppError } from '../errors/AppError.js'
import { logger } from '../utils/logger.js'

export function errorHandler(
  error: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const requestId = request.id as string

  if (error instanceof AppError) {
    if (!error.isOperational) {
      logger.error({
        msg: 'Non-operational error',
        requestId,
        code: error.code,
        stack: error.stack,
      })
    }
    return reply.status(error.statusCode).send({
      success: false,
      data: null,
      message: error.message,
    })
  }

  // Fastify validation errors (statusCode 400)
  const fastifyError = error as FastifyError
  if (fastifyError.statusCode === 400 && fastifyError.validation) {
    return reply.status(422).send({
      success: false,
      data: {
        errors: fastifyError.validation.map((v) => ({
          field: v.instancePath?.replace('/', '') ?? v.params?.['missingProperty'] ?? 'unknown',
          message: v.message ?? 'Invalid value',
        })),
      },
      message: 'Validation failed',
    })
  }

  // Rate limit errors
  if (fastifyError.statusCode === 429) {
    return reply.status(429).send({
      success: false,
      data: null,
      message: 'Too many requests. Please try again later.',
    })
  }

  // Unknown errors — don't leak internals
  logger.error({
    msg: 'Unhandled error',
    requestId,
    error: error.message,
    stack: error.stack,
  })

  return reply.status(500).send({
    success: false,
    data: null,
    message: 'An unexpected error occurred.',
  })
}
