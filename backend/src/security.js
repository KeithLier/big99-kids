import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const deriveKey = promisify(scrypt)
const scryptOptions = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
export const dummyPasswordHash = `scrypt$${'0'.repeat(32)}$${'0'.repeat(128)}`

export function normalizePhone(value) {
  if (typeof value !== 'string') return null
  const phone = value.trim().replace(/^\+86/, '')
  return /^1[3-9]\d{9}$/.test(phone) ? phone : null
}

export function validPassword(password) {
  if (typeof password !== 'string' || password.length > 256) return false
  const characters = Array.from(password).length
  return characters >= 8 && characters <= 128
}

export async function hashPassword(password) {
  const salt = randomBytes(16)
  const key = await deriveKey(password, salt, 64, scryptOptions)
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`
}

export async function verifyPassword(password, stored) {
  const match = /^scrypt\$([0-9a-f]{32})\$([0-9a-f]{128})$/.exec(stored)
  if (!match) return false
  const [, salt, hash] = match
  const key = await deriveKey(password, Buffer.from(salt, 'hex'), 64, scryptOptions)
  return timingSafeEqual(key, Buffer.from(hash, 'hex'))
}

export function issueToken() {
  return randomBytes(32).toString('base64url')
}

export function tokenDigest(token) {
  return createHash('sha256').update(token).digest('hex')
}

export function bearerToken(header) {
  return typeof header === 'string' ? /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(header)?.[1] : undefined
}
