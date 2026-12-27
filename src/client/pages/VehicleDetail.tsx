import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { Plus, Search, Filter } from 'lucide-react'
import { getVehicles, getVehicle, createVehicle, updateVehicle, deleteVehicle, Vehicle } from '../api'
import { Button, Field, Card, Dialog, Badge, EmptyState, ErrorState } from '../components'

export function Vehicles() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)
  const [editForm, setEditForm] = useState({ plate: '', make: '', model: '', year: 2024, type: 'car', status: 'active', odometerKm: 0 })
  const [vehicleToDelete, setVehicleToDelete] = useState<string | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState(false)
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const vehicles = useQuery({ queryKey: ['vehicles', search, statusFilter, typeFilter], queryFn: () => getVehicles(search || undefined, statusFilter || undefined, typeFilter || undefined) })
  const add = useMutation({ mutationFn: ({ plate, make, model, year, type, status, odometerKm }) => createVehicle({ plate, make, model, year, type, status, odometerKm }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vehicles'] }) })

  const filtered = vehicles.data?.data.filter(v => {
    const q = search.toLowerCase()
    return v.plate.toLowerCase().includes(q) || v.make.toLowerCase().includes(q) || v.model.toLowerCase().includes(q)
  }) || []

  function openAdd() { setEditForm({ plate: '', make: '', model: '', year: 2024, type: 'car', status: 'active', odometerKm: 0 }); setIsAddOpen(true) }
  function openEdit(v: Vehicle) { setEditForm({ plate: v.plate, make: v.make, model: v.model, year: v.year, type: v.type, status: v.status, odometerKm: v.odometerKm }); setEditingVehicle(v); setIsAddOpen(true) }
  function confirmDelete(id: string) { setDeleteConfirm(true); setVehicleToDelete(id) }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (editingVehicle) {
      await update({ id: editingVehicle.id, ...editForm })
      setEditingVehicle(null)
    } else {
      await add(editForm)
    }
    setIsAddOpen(false)
  }

  async function handleDeleteConfirm() {
    if (vehicleToDelete) { await deleteMut(vehicleToDelete) }
  }

  const deletePlate = vehicleToDelete ? (vehicles.data?.data.find(v => v.id === vehicleToDelete)?.plate || '') : ''

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-4">
        <Field label="Search">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search vehicles..." />
        </Field>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="bg-gray-50 dark:bg-gray-800"><option value="">All status</option><option value="active">Active</option><option value="workshop">Workshop</option><option value="retired">Retired</option></select>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="bg-gray-50 dark:bg-gray-800"><option value="">All types</option><option value="van">Van</option><option value="truck">Truck</option><option value="car">Car</option><option value="bus">Bus</option></select>
        <Button onClick={openAdd}>Add vehicle</Button>
      </div>
      {vehicles.isPending && <EmptyState title="Loading" />}
      {vehicles.isError && <ErrorState message={vehicles.error.message} onRetry={() => vehicles.refetch()} />}
      {!vehicles.isPending && !vehicles.isError && filtered.length === 0 && <EmptyState title="No vehicles" description="Add your first vehicle." action={<Button onClick={openAdd}>Add vehicle</Button>} />}
      {!vehicles.isPending && !vehicles.isError && filtered.length > 0 && (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800"><tr><th className="px-4 py-2 text-left">Plate</th><th className="px-4 py-2 text-left">Make/Model</th><th className="px-4 py-2 text-left">Type</th><th className="px-4 py-2 text-left">Status</th><th className="px-4 py-2 text-left">Actions</th></tr></thead>
            <tbody>
              {filtered.map(v => (
                <tr key={v.id} className="border-b dark:border-gray-700">
                  <td className="px-4 py-2">{v.plate}</td>
                  <td className="px-4 py-2">{v.make} {v.model}</td>
                  <td className="px-4 py-2">{v.type}</td>
                  <td className="px-4 py-2"><Badge variant={v.status as any}>{v.status}</Badge></td>
                  <td className="px-4 py-2">
                    <button onClick={() => navigate(`/vehicles/${v.id}`)} className="text-brand hover:underline mr-2">View</button>
                    <button onClick={() => openEdit(v)} className="text-brand hover:underline mr-2">Edit</button>
                    <button onClick={() => setVehicleToDelete(v.id)} className="text-red-600 hover:underline">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Dialog onClose={() => setIsAddOpen(false)}>
        <form onSubmit={handleSubmit}>
          {editingVehicle ? (
            <>
              <h2 className="text-lg font-bold mb-4">Edit vehicle</h2>
              <Field label="Plate">
                <input value={editForm.plate} onChange={e => setEditForm({ ...editForm, plate: e.target.value.toUpperCase() })} required />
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
            </>
          ) : (
            <>
              <h2 className="text-lg font-bold mb-4">Add vehicle</h2>
              <Field label="Plate">
                <input value={editForm.plate} onChange={e => setEditForm({ ...editForm, plate: e.target.value.toUpperCase() })} required />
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
            </>
          )}
          <div className="flex justify-end gap-2 mt-4">
            <Button type="button" variant="secondary" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Dialog>
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
          <Card className="p-6 max-w-sm">
            <h2 className="text-lg font-bold mb-2">Delete vehicle {deletePlate}</h2>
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

  const update = useMutation({ mutationFn: ({ id, plate, make, model, year, type, status, odometerKm }) => updateVehicle(id, { plate, make, model, year, type, status, odometerKm }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vehicles'] }) })
  const deleteMut = useMutation({ mutationFn: deleteVehicle, onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['vehicles'] }); setDeleteConfirm(false) } })

