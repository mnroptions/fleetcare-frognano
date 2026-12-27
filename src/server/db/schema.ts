import { integer, text, sqliteTable } from 'drizzle-orm/sqlite-core'
import sqlite from 'bun:sqlite'

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  username: text('username').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').notNull(),
  passwordHash: text('password_hash').notNull()
})

export const vehicles = sqliteTable('vehicles', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  plate: text('plate').notNull().unique(),
  make: text('make').notNull(),
  model: text('model').notNull(),
  year: integer('year').notNull(),
  type: text('type').notNull(),
  status: text('status').notNull().default('active'),
  odometerKm: integer('odometer_km').notNull().default(0),
  createdAt: text('created_at').notNull()
})

export const jobs = sqliteTable('jobs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  vehicleId: integer('vehicle_id').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  priority: text('priority').notNull(),
  status: text('status').notNull(),
  dueDate: text('due_date'),
  assignee: text('assignee'),
  costCents: integer('cost_cents').notNull().default(0),
  createdAt: text('created_at').notNull(),
  completedAt: text('completed_at')
})

export const sessions = sqliteTable('sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  token: text('token').notNull().unique(),
  username: text('username').notNull(),
  expiresAt: text('expires_at').notNull()
})

export { sqlite }
