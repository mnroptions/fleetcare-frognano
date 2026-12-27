export interface User { username: string; name: string; role: 'admin' | 'member' }
export interface Vehicle {
  id: string; plate: string; make: string; model: string; year: number;
  type: 'van' | 'truck' | 'car' | 'bus'; status: 'active' | 'workshop' | 'retired';
  odometerKm: number; createdAt: string;
  jobs: Job[];
}
export interface Job {
  id: string; vehicleId: string; title: string; description: string | null;
  priority: 'low' | 'medium' | 'high'; status: 'open' | 'in_progress' | 'done';
  dueDate: string | null; assignee: string | null; costCents: number;
  createdAt: string; completedAt: string | null; plate: string;
}
export interface Summary {
  vehicles: { active: number; workshop: number; retired: number };
  jobs: { open: number; in_progress: number; done: number };
  overdue: number;
  costByMonth: { month: string; costCents: number }[];
  topVehicles: { id: string; plate: string; costCents: number }[];
}
export interface Paginated<T> { data: T[]; total: number }

async function apiRequest(path: string, init?: RequestInit): Promise<Response> {
  const url = new URL(path, location.origin).toString();
  const res = await fetch(url, init);
  const json = await res.json().catch(() => null);
  if (!res.ok) throw json?.error || 'An error occurred';
  return res;
}

export async function login(username: string, password: string): Promise<User> {
  const res = await apiRequest('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
  return res.json() as Promise<User>;
}

export async function me(): Promise<User> {
  const res = await apiRequest('/api/me');
  return res.json() as Promise<User>;
}

export async function getUsers(): Promise<User[]> {
  const res = await apiRequest('/api/users');
  return res.json() as Promise<User[]>;
}

export async function getVehicles(q?: string, status?: string, type?: string): Promise<Paginated<Vehicle>> {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (status) params.set('status', status);
  if (type) params.set('type', type);
  const res = await apiRequest(`/api/vehicles?${params}`);
  return res.json() as Promise<Paginated<Vehicle>>;
}

export async function getVehicle(id: string): Promise<Vehicle> {
  const res = await apiRequest(`/api/vehicles/${id}`);
  return res.json() as Promise<Vehicle>;
}

export async function createVehicle(vehicle: { plate: string; make: string; model: string; year: number; type: 'van' | 'truck' | 'car' | 'bus'; status?: 'active' | 'workshop' | 'retired'; odometerKm?: number }): Promise<Vehicle> {
  const res = await apiRequest('/api/vehicles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(vehicle) });
  return res.json() as Promise<Vehicle>;
}

export async function updateVehicle(id: string, vehicle: { plate?: string; make?: string; model?: string; year?: number; type?: 'van' | 'truck' | 'car' | 'bus'; status?: 'active' | 'workshop' | 'retired'; odometerKm?: number }): Promise<Vehicle> {
  const res = await apiRequest(`/api/vehicles/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(vehicle) });
  return res.json() as Promise<Vehicle>;
}

export async function deleteVehicle(id: string): Promise<void> {
  await apiRequest(`/api/vehicles/${id}`, { method: 'DELETE' });
}

export async function getJobs(status?: string, vehicleId?: string, assignee?: string): Promise<Paginated<Job>> {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (vehicleId) params.set('vehicleId', vehicleId);
  if (assignee) params.set('assignee', assignee);
  const res = await apiRequest(`/api/jobs?${params}`);
  return res.json() as Promise<Paginated<Job>>;
}

export async function createJob(job: { vehicleId: string; title: string; description?: string | null; priority?: "low" | "medium" | "high"; dueDate?: string | null; assignee?: string | null; costCents?: number }): Promise<Job> {
  const res = await apiRequest('/api/jobs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(job) });
  return res.json() as Promise<Job>;
}

export async function updateJob(id: string, job: { title?: string; description?: string | null; priority?: "low" | "medium" | "high"; status?: "open" | "in_progress" | "done"; dueDate?: string | null; assignee?: string | null; costCents?: number }): Promise<Job> {
  const res = await apiRequest(`/api/jobs/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(job) });
  return res.json() as Promise<Job>;
}

export async function deleteJob(id: string): Promise<void> {
  await apiRequest(`/api/jobs/${id}`, { method: 'DELETE' });
}

export async function getSummary(): Promise<Summary> {
  const res = await apiRequest('/api/summary');
  return res.json() as Promise<Summary>;
}

export async function logout(): Promise<void> {
  await apiRequest('/api/logout');
}
