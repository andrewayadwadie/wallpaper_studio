export class AppError extends Error {
  public readonly statusCode: number
  public readonly code: string
  public readonly isOperational: boolean

  constructor(message: string, statusCode: number, code: string, isOperational = true) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.isOperational = isOperational
    Error.captureStackTrace(this, this.constructor)
  }

  static badRequest(message: string, code = 'BAD_REQUEST') {
    return new AppError(message, 400, code)
  }

  static unauthorized(message = 'Authentication required', code = 'UNAUTHORIZED') {
    return new AppError(message, 401, code)
  }

  static forbidden(message = 'Access denied', code = 'FORBIDDEN') {
    return new AppError(message, 403, code)
  }

  static notFound(message = 'Resource not found', code = 'NOT_FOUND') {
    return new AppError(message, 404, code)
  }

  static conflict(message: string, code = 'CONFLICT') {
    return new AppError(message, 409, code)
  }

  static locked(message: string, code = 'ACCOUNT_LOCKED') {
    return new AppError(message, 423, code)
  }

  static unprocessable(message: string, code = 'VALIDATION_ERROR') {
    return new AppError(message, 422, code)
  }

  static internal(message = 'Internal server error', code = 'INTERNAL_ERROR') {
    return new AppError(message, 500, code, false)
  }
}
