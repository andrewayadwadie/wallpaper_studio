import crypto from 'crypto'
import bcrypt from 'bcrypt'
import type { FastifyInstance } from 'fastify'
import { AppError } from '../../shared/errors/AppError.js'
import { redis } from '../../shared/lib/redis.js'
import { logger } from '../../shared/utils/logger.js'
import {
  createRefreshToken,
  createUser,
  deleteUserById,
  findRefreshTokenByHash,
  findUserByEmail,
  findUserById,
  incrementFailedAttempts,
  lockUserAccount,
  resetLoginAttempts,
  revokeAllUserTokens,
  revokeTokenById,
  updateUserEmail,
  updateUserPassword,
} from './auth.repository.js'
import type { LoginRequest, RegisterAdminInput, UpdateCredentialsInput, RefreshResponse, TokenResponse } from './auth.schema.js'

const MAX_FAILED_ATTEMPTS = 5
const LOCKOUT_DURATION_MS = 15 * 60 * 1000 // 15 minutes
const LOCKOUT_TTL_SECONDS = 900
const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60 // 7 days

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex')
}

function generateRawToken(): string {
  return crypto.randomBytes(48).toString('hex')
}

export async function loginService(
  credentials: LoginRequest,
  app: FastifyInstance,
): Promise<{ response: TokenResponse; rawRefreshToken: string }> {
  const { email, password } = credentials

  const user = await findUserByEmail(email)

  if (!user) {
    logger.warn({ msg: 'Login failed: user not found', email })
    throw AppError.unauthorized('Invalid email or password')
  }

  // Check Redis lockout first (fast path)
  const lockoutKey = `lockout:${user.id}`
  const isLockedInRedis = await redis.get(lockoutKey)

  if (isLockedInRedis) {
    const ttl = await redis.ttl(lockoutKey)
    const lockedUntil = new Date(Date.now() + ttl * 1000)
    const minutes = Math.ceil(ttl / 60)
    logger.warn({ msg: 'Login blocked: account locked', userId: user.id, ttlSeconds: ttl })
    throw AppError.locked(
      `Account temporarily locked. Try again in ${minutes} minute${minutes !== 1 ? 's' : ''}.`,
    )
  }

  // Also check DB lockedUntil (in case Redis restarted)
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    const remainingMs = user.lockedUntil.getTime() - Date.now()
    const remainingSeconds = Math.ceil(remainingMs / 1000)
    const minutes = Math.ceil(remainingSeconds / 60)
    throw AppError.locked(
      `Account temporarily locked. Try again in ${minutes} minute${minutes !== 1 ? 's' : ''}.`,
    )
  }

  const passwordValid = await bcrypt.compare(password, user.passwordHash)

  if (!passwordValid) {
    const updated = await incrementFailedAttempts(user.id)
    logger.warn({
      msg: 'Login failed: wrong password',
      userId: user.id,
      failedAttempts: updated.failedLoginAttempts,
    })

    if (updated.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
      const lockUntil = new Date(Date.now() + LOCKOUT_DURATION_MS)
      await lockUserAccount(user.id, lockUntil)
      await redis.set(lockoutKey, '1', 'EX', LOCKOUT_TTL_SECONDS)
      logger.warn({ msg: 'Account locked due to too many failed attempts', userId: user.id })
      throw AppError.locked('Account temporarily locked. Try again in 15 minutes.')
    }

    throw AppError.unauthorized('Invalid email or password')
  }

  // Successful login — reset failed attempts
  await resetLoginAttempts(user.id)
  await redis.del(lockoutKey)

  // Issue tokens
  const accessToken = await app.jwt.sign({
    sub: user.id,
    email: user.email,
    role: user.role,
  })

  const rawRefreshToken = generateRawToken()
  const tokenHash = hashToken(rawRefreshToken)
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000)

  await createRefreshToken(user.id, tokenHash, expiresAt)

  logger.info({ msg: 'Login successful', userId: user.id, email: user.email })

  return {
    response: {
      accessToken,
      user: { id: user.id, email: user.email, role: user.role },
    },
    rawRefreshToken,
  }
}

export async function refreshService(
  rawRefreshToken: string | undefined,
  app: FastifyInstance,
): Promise<RefreshResponse & { newRawRefreshToken: string }> {
  if (!rawRefreshToken) {
    throw AppError.unauthorized('Session expired. Please log in again.')
  }

  const tokenHash = hashToken(rawRefreshToken)
  const storedToken = await findRefreshTokenByHash(tokenHash)

  if (!storedToken) {
    throw AppError.unauthorized('Session expired. Please log in again.')
  }

  // Reuse detection — token already revoked
  if (storedToken.revokedAt) {
    await revokeAllUserTokens(storedToken.userId)
    logger.warn({
      msg: 'Refresh token reuse detected — invalidating all user tokens',
      userId: storedToken.userId,
    })
    throw AppError.unauthorized('Session invalidated due to suspicious activity. Please log in again.')
  }

  // Check expiry
  if (storedToken.expiresAt < new Date()) {
    throw AppError.unauthorized('Session expired. Please log in again.')
  }

  // Rotate: revoke old, issue new
  await revokeTokenById(storedToken.id)

  const newAccessToken = await app.jwt.sign({
    sub: storedToken.userId,
    // We don't have full user here to avoid DB lookup — sub is sufficient
  })

  const newRawToken = generateRawToken()
  const newTokenHash = hashToken(newRawToken)
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000)

  await createRefreshToken(storedToken.userId, newTokenHash, expiresAt)

  logger.info({ msg: 'Token refreshed', userId: storedToken.userId })

  return { accessToken: newAccessToken, newRawRefreshToken: newRawToken }
}

export async function logoutService(
  rawRefreshToken: string | undefined,
  userId: string,
): Promise<void> {
  if (rawRefreshToken) {
    const tokenHash = hashToken(rawRefreshToken)
    const storedToken = await findRefreshTokenByHash(tokenHash)
    if (storedToken && !storedToken.revokedAt) {
      await revokeTokenById(storedToken.id)
    }
  }
  logger.info({ msg: 'Logout successful', userId })
}

export async function registerAdmin(
  input: RegisterAdminInput,
  app: FastifyInstance,
): Promise<{ id: string; name: string; email: string; role: string; createdAt: Date }> {
  const { name, email, password } = input

  const existingUser = await findUserByEmail(email)
  if (existingUser) {
    throw AppError.conflict('Email already in use')
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const user = await createUser(name, email, passwordHash)

  logger.info({ msg: 'Admin account created', userId: user.id, email })

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  }
}

export async function updateCredentials(
  userId: string,
  input: UpdateCredentialsInput,
): Promise<{ id: string; email: string; role: string; updatedAt: Date }> {
  const { email, password } = input

  if (email) {
    const existingUser = await findUserByEmail(email)
    if (existingUser && existingUser.id !== userId) {
      throw AppError.conflict('Email already in use')
    }
    await updateUserEmail(userId, email)
    logger.info({ msg: 'User email updated', userId, email })
  }

  if (password) {
    const passwordHash = await bcrypt.hash(password, 12)
    await updateUserPassword(userId, passwordHash)
    logger.info({ msg: 'User password updated', userId })
  }

  const user = (await findUserById(userId))!
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    updatedAt: user.updatedAt,
  }
}

export async function deleteUser(
  userId: string,
  requestingUserId: string,
): Promise<void> {
  if (userId === requestingUserId) {
    throw AppError.conflict('Cannot delete your own account')
  }

  await deleteUserById(userId)
  logger.info({ msg: 'User deleted', userId, deletedBy: requestingUserId })
}
