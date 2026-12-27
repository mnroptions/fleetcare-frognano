import { z } from 'zod'

export const UserSchema = z.object({
  username: z.string().min(1),
  name: z.string().min(1),
  role: z.enum(['admin', 'member']),
  passwordHash: z.string()
})

export type User = z.infer<typeof UserSchema>

export const VehicleSchema = z.object({
  id: z.string(),
  plate: z.string().min(2).max(12).trim().toUpperCase(),
  make: z.string().min(1).max(40),
  model: z.string().min(1).max(40),
  year: z.number().int().min(1980).max(2030),
  type: z.enum(['van', 'truck', 'car', 'bus']),
  status: z.enum(['active', 'workshop', 'retired']).default('active'),
  odometerKm: z.number().int().min(0).default(0),
  createdAt: z.string()
})

export type Vehicle = z.infer<typeof VehicleSchema>

export const JobSchema = z.object({
  id: z.string(),
  vehicleId: z.string(),
  title: z.string().min(1).max(120).trim(),
  description: z.string().nullable().default(null),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  status: z.enum(['open', 'in_progress', 'done']).default('open'),
  dueDate: z.string().nullable(),
  assignee: z.string().nullable(),
  costCents: z.number().int().min(0).default(0),
  createdAt: z.string(),
  completedAt: z.string().nullable()
})

export type Job = z.infer<typeof JobSchema>

export const SessionSchema = z.object({
  token: z.string(),
  username: z.string(),
  expiresAt: z.string()
})

export type Session = z.infer<typeof SessionSchema>

export const LoginInputSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1)
})

export const CreateVehicleInputSchema = z.object({
  plate: z.string().min(2).max(12).trim().toUpperCase(),
  make: z.string().min(1).max(40),
  model: z.string().min(1).max(40),
  year: z.number().int().min(1980).max(2030),
  type: z.enum(['van', 'truck', 'car', 'bus']),
  status: z.enum(['active', 'workshop', 'retired']).optional().default('active'),
  odometerKm: z.number().int().min(0).default(0)
})

export const UpdateVehicleInputSchema = z.object({
  plate: z.string().min(2).max(12).trim().toUpperCase().optional(),
  make: z.string().min(1).max(40).optional(),
  model: z.string().min(1).max(40).optional(),
  year: z.number().int().min(1980).max(2030).optional(),
  type: z.enum(['van', 'truck', 'car', 'bus']).optional(),
  status: z.enum(['active', 'workshop', 'retired']).optional(),
  odometerKm: z.number().int().min(0).optional()
})

export const CreateJobInputSchema = z.object({
  vehicleId: z.string(),
  title: z.string().min(1).max(120).trim(),
  description: z.string().nullable().optional().default(null),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
  dueDate: z.string().nullable().optional(),
  assignee: z.string().nullable().optional(),
  costCents: z.number().int().min(0).optional().default(0)
})

export const UpdateJobInputSchema = z.object({
  title: z.string().min(1).max(120).trim().optional(),
  description: z.string().nullable().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  status: z.enum(['open', 'in_progress', 'done']).optional(),
  dueDate: z.string().nullable().optional(),
  assignee: z.string().nullable().optional(),
  costCents: z.number().int().min(0).optional()
})
