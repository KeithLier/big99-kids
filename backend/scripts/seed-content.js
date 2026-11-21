import { catalogBaseline } from '../../front/src/services/catalog.js'
import { closePool, getPool } from '../src/db.js'

try {
  const connection = await getPool().getConnection()
  try {
    await connection.beginTransaction()
    const baseline = catalogBaseline()
    for (const [collection, value] of Object.entries(baseline)) {
      const json = JSON.stringify(value)
      await connection.execute(`
        INSERT INTO content_collections (collection, value, baseline, revision)
        VALUES (?, ?, ?, 1)
        ON DUPLICATE KEY UPDATE collection = collection
      `, [collection, json, json])
    }
    await connection.commit()
    console.log(`已确认 ${Object.keys(baseline).length} 套课程存在。已有内容与版本已保留。`)
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
} finally {
  await closePool()
}
