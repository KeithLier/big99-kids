import { readdir, readFile } from 'node:fs/promises'
import { closePool, getPool } from '../src/db.js'

const directory = new URL('../migrations/', import.meta.url)
try {
  const pool = getPool()
  await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    filename VARCHAR(255) NOT NULL PRIMARY KEY,
    applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB`)
  const files = (await readdir(directory)).filter(file => /^\d+_.+\.sql$/.test(file)).sort()
  for (const file of files) {
    const [existing] = await pool.execute('SELECT filename FROM schema_migrations WHERE filename = ?', [file])
    if (existing.length) continue
    const code = await readFile(new URL(file, directory), 'utf8')
    for (const statement of code.split(';').filter(statement => statement.trim())) await pool.query(statement)
    await pool.execute('INSERT INTO schema_migrations (filename) VALUES (?)', [file])
    console.log(`Applied ${file}`)
  }
  console.log('Schema migrations complete')
} catch (error) {
  console.error(`Migration failed (${error.code || 'CONFIGURATION_ERROR'})`)
  process.exitCode = 1
} finally {
  await closePool()
}
