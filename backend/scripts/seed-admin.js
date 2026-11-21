import { closePool, getPool } from '../src/db.js'
import { hashPassword, normalizePhone, validPassword } from '../src/security.js'

try {
  const phone = normalizePhone(process.env.ADMIN_PHONE)
  const password = process.env.ADMIN_PASSWORD
  if (!phone || !validPassword(password) || Array.from(password).length < 12) {
    throw new Error('Set ADMIN_PHONE to a valid mainland mobile number and ADMIN_PASSWORD to 12–128 characters')
  }
  const pool = getPool()
  const [rows] = await pool.execute('SELECT role FROM users WHERE phone = ?', [phone])
  if (rows[0]?.role === 'admin') {
    console.log('Admin already exists. Existing credentials were preserved.')
  } else if (rows.length) {
    throw new Error('An existing student account cannot be promoted by this script')
  } else {
    await pool.execute(`INSERT INTO users (phone, password_hash, role, status)
      VALUES (?, ?, 'admin', 'approved')`, [phone, await hashPassword(password)])
    console.log('Admin account created')
  }
} catch (error) {
  console.error(error.code ? `Admin setup failed (${error.code})` : error.message)
  process.exitCode = 1
} finally {
  await closePool()
}
