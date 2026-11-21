import app from '../index.js'
import { closePool } from './db.js'

const port = Number(process.env.PORT || 3000)
const host = process.env.HOST || '127.0.0.1'
const server = app.listen(port, host, () => {
  console.log(`Kids Study API · http://${host}:${port}`)
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(async () => closePool()))
}
