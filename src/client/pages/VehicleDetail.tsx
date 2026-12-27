import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useNavigate } from 'react-router'
import { ArrowLeft, Edit2, Trash2 } from 'lucide-react'
import { getVehicle, updateVehicle, deleteVehicle } from '../api'
import { Button, Field, Card, Dialog, Badge, EmptyState, ErrorState } from '../components'

export function VehicleDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const vehicle = useQuery({ queryKey: ['vehicle', id], queryFn: () => getVehicle(id!) })
  const queryClient = useQueryClient()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [editForm, setEditForm] = useState({ plate: '', make: '', model: '', year: 0, type: 'car', status: 'active', odometerKm: 0 })
  const [deleteConfirm, setDeleteConfirm] = useState(false)

  useEffect(() => {
    if (vehicle.data) {
      setEditForm({ plate: vehicle.data.plate, make: vehicle.data.make, model: vehicle.data.model, year: vehicle.data.year, type: vehicle.data.type, status: vehicle.data.status, odometerKm: vehicle.data.odometerKm })
    }
  }, [vehicle.data])

  type UpdateContext = { id: string; plate?: string; make?: string; model?: string; year?: number; type?: 'van' | 'truck' | 'car' | 'bus'; status?: 'active' | 'workshop' | 'retired'; odometerKm?: number }
  const update = useMutation({ 
    mutationFn: async (ctx: UpdateContext) => updateVehicle(ctx.id, { plate: ctx.plate, make: ctx.make, model: ctx.model, year: ctx.year, type: ctx.type, status: ctx.status, odometerKm: ctx.odometerKm }), 
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['vehicle', id] }); queryClient.invalidateQueries({ queryKey: ['vehicles'] }) } 
  })
  const deleteMut = useMutation({ 
    mutationFn: async (id: string) => deleteVehicle(id), 
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['vehicle', id] }); queryClient.invalidateQueries({ queryKey: ['vehicles'] }); navigate('/') } 
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    await update({ id: id!, plate: editForm.plate, make: editForm.make, model: editForm.model, year: editForm.year, type: editForm.type, status: editForm.status, odometerKm: editForm.odometerKm })
    setIsEditOpen(false)
  }

  async function handleDeleteConfirm() {
    await deleteMut(id!)
    setDeleteConfirm(false)
  }

  if (vehicle.isPending) return <EmptyState title="Loading" />
  if (vehicle.isError) return <ErrorState message={vehicle.error.message} onRetry={() => vehicle.refetch()} />
  if (!vehicle.data) return <EmptyState title="Not found" />

  return (
    <div className="space-y-6">
      <Button variant="secondary" onClick={() => navigate('/vehicles')} className="mb-4"><ArrowLeft size={16} /> Back</Button>
      <Card className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h1 className="text-2xl font-bold">{vehicle.data.plate}</h1>
            <p className="text-gray-500 dark:text-gray-400">{vehicle.data.make} {vehicle.data.model} ({vehicle.data.year})</p>
          </div>
          <Badge variant={vehicle.data.status as any}>{vehicle.data.status}</Badge>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div><p className="text-sm text-gray-500">Type</p><p className="font-medium">{vehicle.data.type}</p></div>
          <div><p className="text-sm text-gray-500">Odometer</p><p className="font-medium">{vehicle.data.odometerKm} km</p></div>
          <div><p className="text-sm text-gray-500">Created</p><p className="font-medium">{new Date(vehicle.data.createdAt).toLocaleDateString()}</p></div>
          <div><p className="text-sm text-gray-500">Jobs</p><p className="font-medium">{vehicle.data.jobs.length}</p></div>
        </div>
        <h2 className="text-lg font-bold mt-6 mb-2">Jobs</h2>
        <div className="space-y-2">
          {vehicle.data.jobs.map(j => (
            <div key={j.id} className="card p-3 flex justify-between items-center">
              <div>
                <p className="font-medium">{j.title}</p>
                <p className="text-sm text-gray-500">{j.priority} • {j.dueDate || 'No due date'}</p>
              </div>
              <Badge variant={j.status as any}>{j.status}</Badge>
            </div>
          ))}
        </div>
      </Card>
      <div className="flex gap-2">
        <Button onClick={() => setIsEditOpen(true)}>Edit</Button>
        <Button variant="danger" onClick={() => setDeleteConfirm(true)}>Delete</Button>
      </div>
      <Dialog onClose={() => setIsEditOpen(false)}>
        <form onSubmit={handleSubmit}>
          <h2 className="text-lg font-bold mb-4">Edit vehicle</h2>
          <Field label="Plate">
            <input value={editForm.plate} onChange={e => setEditForm({ ...editForm, plate: e.target.value.toUpperCase() })} required disabled />
          </Field>
          <Field label="Make">
            <input value={editForm.make} onChange={e => setEditForm({ ...editForm, make: e.target.value })} required />
          </Field>
          <Field label="Model">
            <input value={editForm.model} onChange={e => setEditForm({ ...editForm, model: e.target.value })} required />
          </Field>
          <Field label="Year">
            <input type="number" value={editForm.year} onChange={e => setEditForm({ ...editForm, year: Number(e.target.value) })} required />
          </Field>
          <Field label="Type">
            <select value={editForm.type} onChange={e => setEditForm({ ...editForm, type: e.target.value as any })} required>
              <option value="car">Car</option><option value="truck">Truck</option><option value="van">Van</option><option value="bus">Bus</option>
            </select>
          </Field>
          <Field label="Status">
            <select value={editForm.status} onChange={e => setEditForm({ ...editForm, status: e.target.value as any })} required>
              <option value="active">Active</option><option value="workshop">Workshop</option><option value="retired">Retired</option>
            </select>
          </Field>
          <Field label="Odometer (km)">
            <input type="number" value={editForm.odometerKm} onChange={e => setEditForm({ ...editForm, odometerKm: Number(e.target.value) })} />
          </Field>
          <div className="flex justify-end gap-2 mt-4">
            <Button type="button" variant="secondary" onClick={() => setIsEditOpen(false)}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Dialog>
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
          <Card className="p-6 max-w-sm">
            <h2 className="text-lg font-bold mb-2">Delete {vehicle.data.plate}</h2>
            <p className="text-gray-500 mb-4">Are you sure? This cannot be undone.</p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDeleteConfirm(false)}>Cancel</Button>
              <Button variant="danger" onClick={handleDeleteConfirm}>Delete</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
