'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase-browser'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type Status = {
  id: string
  name: string
}

type ListingDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'create' | 'edit'
  listing?: {
    id: string
    name: string
    description: string
    status_id: string | null
  } | null
  userId: string
  onSuccess: () => void
}

export function ListingDialog({
  open,
  onOpenChange,
  mode,
  listing,
  userId,
  onSuccess,
}: ListingDialogProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [statusId, setStatusId] = useState('')
  const [statuses, setStatuses] = useState<Status[]>([])
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  // Fetch statuses from Supabase
  useEffect(() => {
    async function fetchStatuses() {
      const { data } = await supabase
        .from('listing_statuses')
        .select('id, name')
        .order('name')

      if (data) {
        setStatuses(data)

        // Set default to "active" for create mode
        if (mode === 'create') {
          const activeStatus = data.find(s => s.name === 'active')
          if (activeStatus) {
            setStatusId(activeStatus.id)
          }
        }
      }
    }

    if (open) {
      fetchStatuses()
    }
  }, [open, mode])

  // Pre-fill form when editing
  useEffect(() => {
    if (mode === 'edit' && listing) {
      setName(listing.name)
      setDescription(listing.description)
      setStatusId(listing.status_id || '')
    } else if (mode === 'create') {
      setName('')
      setDescription('')
      // statusId will be set by fetchStatuses effect
    }
  }, [mode, listing, open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    if (mode === 'create') {
      // Create new listing
      const { error } = await supabase
        .from('listings')
        .insert({
          name,
          description,
          status_id: statusId,
          owner: userId,
        })

      if (error) {
        console.error('Error creating listing:', error)
        alert('Failed to create listing')
      } else {
        onSuccess()
        onOpenChange(false)
      }
    } else {
      // Update existing listing
      const { error } = await supabase
        .from('listings')
        .update({
          name,
          description,
          status_id: statusId,
        })
        .eq('id', listing?.id)

      if (error) {
        console.error('Error updating listing:', error)
        alert('Failed to update listing')
      } else {
        onSuccess()
        onOpenChange(false)
      }
    }

    setLoading(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === 'create' ? 'Add New Listing' : 'Edit Listing'}
          </DialogTitle>
          <DialogDescription>
            {mode === 'create'
              ? 'Fill in the details to create a new listing.'
              : 'Update the details of your listing.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter listing name"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter listing description"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={statusId} onValueChange={setStatusId} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select a status" />
                </SelectTrigger>
                <SelectContent>
                  {statuses.map((status) => (
                    <SelectItem key={status.id} value={status.id}>
                      {status.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading
                ? 'Saving...'
                : mode === 'create'
                ? 'Create Listing'
                : 'Update Listing'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
