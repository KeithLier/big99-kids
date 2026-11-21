import mysql from 'mysql2/promise'

let pool

export function getPool(env = process.env) {
  if (!pool) {
    if (!env.DB_USER || !env.DB_NAME) throw new Error('DB_USER and DB_NAME are required')
    pool = mysql.createPool({
      host: env.DB_HOST || '127.0.0.1',
      port: Number(env.DB_PORT || 3306),
      socketPath: env.DB_SOCKET || undefined,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
      charset: 'utf8mb4',
      timezone: 'Z',
      ssl: env.DB_SSL === 'true'
        ? { rejectUnauthorized: true, ca: env.DB_SSL_CA?.replaceAll('\\n', '\n') }
        : undefined,
      waitForConnections: true,
      connectionLimit: Number(env.DB_POOL_SIZE || 3),
      queueLimit: 24,
      connectTimeout: 5000
    })
  }
  return pool
}

export async function closePool() {
  const current = pool
  pool = undefined
  await current?.end()
}
