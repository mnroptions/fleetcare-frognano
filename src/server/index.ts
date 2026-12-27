import { existsSync, mkdirSync } from 'fs'
import { join } from 'path'
import { sqlite } from './db/index'

const PORT = parseInt(process.env.PORT || '8080', 10)
const dbPath = process.env.DATABASE_PATH || './data/fleet.sqlite'; const DATABASE_PATH = dbPath.startsWith('/') ? dbPath : join(process.cwd(), dbPath)

if (!existsSync(join(process.cwd(), 'data'))) {
  mkdirSync(join(process.cwd(), 'data'), { recursive: true })
}

sqlite.exec(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE, name TEXT NOT NULL, role TEXT NOT NULL, password_hash TEXT NOT NULL)`)
sqlite.exec(`CREATE TABLE IF NOT EXISTS vehicles (id INTEGER PRIMARY KEY AUTOINCREMENT, plate TEXT NOT NULL UNIQUE, make TEXT NOT NULL, model TEXT NOT NULL, year INTEGER NOT NULL, type TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', odometer_km INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`)
sqlite.exec(`CREATE TABLE IF NOT EXISTS jobs (id INTEGER PRIMARY KEY AUTOINCREMENT, vehicle_id INTEGER NOT NULL, title TEXT NOT NULL, description TEXT, priority TEXT NOT NULL, status TEXT NOT NULL, due_date TEXT, assignee TEXT, cost_cents INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, completed_at TEXT)`)
sqlite.exec(`CREATE TABLE IF NOT EXISTS sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT NOT NULL UNIQUE, username TEXT NOT NULL, expires_at TEXT NOT NULL)`)

import { seed } from './db/seed'

async function init() {
  await seed()
}

init()

const app = await import('./app').then(m => m.app)

const server = Bun.serve({ port: PORT, hostname: '0.0.0.0', fetch: app.fetch })
console.log(`Server running on http://0.0.0.0:${PORT}`)

process.on('SIGTERM', () => server.stop())
process.on('SIGINT', () => server.stop())
