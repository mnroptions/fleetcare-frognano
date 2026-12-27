import { Database } from 'bun:sqlite'
import { drizzle } from 'drizzle-orm/bun-sqlite'
import { existsSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { users, vehicles, jobs, sessions } from './schema'

const dbPath = process.env.DATABASE_PATH || './data/fleet.sqlite'; const DATABASE_PATH = dbPath.startsWith('/') ? dbPath : join(process.cwd(), dbPath)

// Ensure parent directory exists for DATABASE_PATH
const dbDir = dirname(DATABASE_PATH)
if (!existsSync(dbDir) && dbDir !== '.') {
  mkdirSync(dbDir, { recursive: true })
}

if (!existsSync(join(process.cwd(), 'data'))) {
  mkdirSync(join(process.cwd(), 'data'), { recursive: true })
}

const sqlite = new Database(DATABASE_PATH, { create: true })
sqlite.exec(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE, name TEXT NOT NULL, role TEXT NOT NULL, password_hash TEXT NOT NULL)`)
sqlite.exec(`CREATE TABLE IF NOT EXISTS vehicles (id INTEGER PRIMARY KEY AUTOINCREMENT, plate TEXT NOT NULL UNIQUE, make TEXT NOT NULL, model TEXT NOT NULL, year INTEGER NOT NULL, type TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', odometer_km INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`)
sqlite.exec(`CREATE TABLE IF NOT EXISTS jobs (id INTEGER PRIMARY KEY AUTOINCREMENT, vehicle_id INTEGER NOT NULL, title TEXT NOT NULL, description TEXT, priority TEXT NOT NULL, status TEXT NOT NULL, due_date TEXT, assignee TEXT, cost_cents INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, completed_at TEXT)`)
sqlite.exec(`CREATE TABLE IF NOT EXISTS sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT NOT NULL UNIQUE, username TEXT NOT NULL, expires_at TEXT NOT NULL)`)

export const db = drizzle(sqlite)
export { sqlite, users, vehicles, jobs, sessions }

export default sqlite
