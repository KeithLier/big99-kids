import { getPool } from './db.js'

const userFields = 'id, phone, role, status, created_at AS createdAt, updated_at AS updatedAt, reviewed_at AS reviewedAt'
const json = value => typeof value === 'string' ? JSON.parse(value) : value

export function createMysqlStore(poolProvider = getPool) {
  async function execute(statement, values) {
    return (await poolProvider().execute(statement, values))[0]
  }

  async function transaction(work) {
    const connection = await poolProvider().getConnection()
    try {
      await connection.beginTransaction()
      const result = await work(async (statement, values) => (await connection.execute(statement, values))[0])
      await connection.commit()
      return result
    } catch (error) {
      await connection.rollback()
      throw error
    } finally {
      connection.release()
    }
  }

  return {
    async health() {
      await execute('SELECT 1')
    },
    async takeAttempt(bucket, limit) {
      return transaction(async run => {
        await run(`INSERT INTO auth_attempts (bucket, attempts, expires_at)
          VALUES (?, 1, DATE_ADD(UTC_TIMESTAMP(3), INTERVAL 15 MINUTE))
          ON DUPLICATE KEY UPDATE
            attempts = IF(expires_at <= UTC_TIMESTAMP(3), 1, LEAST(attempts + 1, 10001)),
            expires_at = IF(expires_at <= UTC_TIMESTAMP(3), DATE_ADD(UTC_TIMESTAMP(3), INTERVAL 15 MINUTE), expires_at)`, [bucket])
        const [row] = await run('SELECT attempts FROM auth_attempts WHERE bucket = ?', [bucket])
        return row.attempts <= limit
      })
    },
    async findUserByPhone(phone) {
      const [row] = await execute(`SELECT ${userFields}, password_hash AS passwordHash FROM users WHERE phone = ?`, [phone])
      return row || null
    },
    async register(phone, passwordHash) {
      try {
        const result = await execute('INSERT INTO users (phone, password_hash) VALUES (?, ?)', [phone, passwordHash])
        return { id: result.insertId, phone, role: 'student', status: 'pending' }
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') return null
        throw error
      }
    },
    async createSession(digest, userId, expiresAt) {
      return transaction(async run => {
        const [user] = await run(`SELECT ${userFields} FROM users WHERE id = ? FOR UPDATE`, [userId])
        if (!user || user.status !== 'approved') return null
        await run('INSERT INTO sessions (digest, user_id, expires_at) VALUES (?, ?, ?)', [digest, userId, expiresAt])
        return user
      })
    },
    async findSession(digest) {
      const [row] = await execute(`SELECT u.id, u.phone, u.role, u.status
        FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.digest = ? AND s.expires_at > UTC_TIMESTAMP(3) AND u.status = 'approved'`, [digest])
      return row || null
    },
    async deleteSession(digest) {
      await execute('DELETE FROM sessions WHERE digest = ?', [digest])
    },
    async listStudents({ status, query, limit, offset }) {
      const clauses = ["role = 'student'"]
      const values = []
      if (status) {
        clauses.push('status = ?')
        values.push(status)
      }
      if (query) {
        clauses.push('phone LIKE ?')
        values.push(`%${query}%`)
      }
      const [rows] = await poolProvider().query(`SELECT ${userFields} FROM users WHERE ${clauses.join(' AND ')} ORDER BY id DESC LIMIT ? OFFSET ?`, [...values, limit, offset])
      return rows
    },
    async reviewStudent(id, status, reviewerId) {
      return transaction(async run => {
        const [existing] = await run("SELECT status FROM users WHERE id = ? AND role = 'student' FOR UPDATE", [id])
        if (!existing) return null
        if (existing.status !== status) {
          await run('UPDATE users SET status = ?, reviewed_by = ?, reviewed_at = UTC_TIMESTAMP(3) WHERE id = ?', [status, reviewerId, id])
          await run('DELETE FROM sessions WHERE user_id = ?', [id])
        }
        const [user] = await run(`SELECT ${userFields} FROM users WHERE id = ?`, [id])
        return user
      })
    },
    async getProgress(userId, requireStudent = false) {
      if (requireStudent) {
        const [student] = await execute(`SELECT p.records, p.revision
          FROM users u LEFT JOIN user_progress p ON p.user_id = u.id
          WHERE u.id = ? AND u.role = 'student'`, [userId])
        if (!student) return null
        return student.revision === null ? { records: {}, revision: 0 } : { ...student, records: json(student.records) }
      }
      const [row] = await execute('SELECT records, revision FROM user_progress WHERE user_id = ?', [userId])
      return row ? { ...row, records: json(row.records) } : { records: {}, revision: 0 }
    },
    async setProgress(userId, records, revision) {
      return transaction(async run => {
        await run(`INSERT INTO user_progress (user_id, records)
          VALUES (?, JSON_OBJECT()) ON DUPLICATE KEY UPDATE user_id = user_id`, [userId])
        const result = await run(`UPDATE user_progress SET records = ?, revision = revision + 1
          WHERE user_id = ? AND revision = ?`, [JSON.stringify(records), userId, revision])
        return result.affectedRows === 1 ? { records, revision: revision + 1 } : null
      })
    },
    async listContent() {
      const rows = await execute('SELECT collection, value, revision FROM content_collections ORDER BY collection')
      return Object.fromEntries(rows.map(row => [row.collection, { value: json(row.value), revision: row.revision }]))
    },
    async getContentBaseline(collection) {
      const [row] = await execute('SELECT baseline FROM content_collections WHERE collection = ?', [collection])
      return row ? json(row.baseline) : null
    },
    async updateContent(collection, value, revision) {
      const result = await execute(`UPDATE content_collections SET value = ?, revision = revision + 1
        WHERE collection = ? AND revision = ?`, [JSON.stringify(value), collection, revision])
      return result.affectedRows === 1 ? { value, revision: revision + 1 } : null
    }
  }
}
