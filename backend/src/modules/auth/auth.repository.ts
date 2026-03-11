import type { User, RefreshToken } from '@prisma/client'
import { prisma } from '../../shared/lib/prisma.js'

export async function findUserByEmail(email: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { email } })
}

export async function incrementFailedAttempts(userId: string): Promise<User> {
  return prisma.user.update({
    where: { id: userId },
    data: { failedLoginAttempts: { increment: 1 } },
  })
}

export async function lockUserAccount(userId: string, lockUntil: Date): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { lockedUntil: lockUntil, failedLoginAttempts: 5 },
  })
}

export async function resetLoginAttempts(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { failedLoginAttempts: 0, lockedUntil: null },
  })
}

export async function createRefreshToken(
  userId: string,
  tokenHash: string,
  expiresAt: Date,
): Promise<RefreshToken> {
  return prisma.refreshToken.create({
    data: { userId, tokenHash, expiresAt },
  })
}

export async function findRefreshTokenByHash(tokenHash: string): Promise<RefreshToken | null> {
  return prisma.refreshToken.findUnique({ where: { tokenHash } })
}

export async function revokeTokenById(id: string): Promise<void> {
  await prisma.refreshToken.update({
    where: { id },
    data: { revokedAt: new Date() },
  })
}

export async function revokeAllUserTokens(userId: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

export async function createUser(name: string, email: string, passwordHash: string): Promise<User> {
  return prisma.user.create({
    data: { name, email, passwordHash },
  })
}

export async function updateUserEmail(userId: string, email: string): Promise<User> {
  return prisma.user.update({
    where: { id: userId },
    data: { email },
  })
}

export async function updateUserPassword(userId: string, passwordHash: string): Promise<User> {
  return prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  })
}

export async function deleteUserById(userId: string): Promise<User> {
  return prisma.user.delete({
    where: { id: userId },
  })
}

export async function findUserById(userId: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { id: userId } })
}
