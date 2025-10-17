'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase-browser'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ListingDialog } from '@/components/listing-dialog'
import { Pencil, Trash2 } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'

type Listing = {
  id: string
  name: string
  description: string
  owner: string
  status_id: string | null
  listing_statuses: {
    name: string
  } | null
}

export default function Dashboard() {
  const [user, setUser] = useState<any>(null)
  const [session, setSession] = useState<any>(null)
  const [listings, setListings] = useState<Listing[]>([])
  const [filteredListings, setFilteredListings] = useState<Listing[]>([])
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [statuses, setStatuses] = useState<{ id: string; name: string }[]>([])
  const [loading, setLoading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create')
  const [editingListing, setEditingListing] = useState<Listing | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingListing, setDeletingListing] = useState<Listing | null>(null)

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 5 // Show 5 listings per page

  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    async function getUserAndListings() {
      // Get the current user
      const { data: { user } } = await supabase.auth.getUser()
      const { data: { session } } = await supabase.auth.getSession()
      setUser(user)
      setSession(session)

      // Fetch statuses
      const { data: statusData } = await supabase
        .from('listing_statuses')
        .select('id, name')
        .order('name')

      setStatuses(statusData || [])

      // Fetch listings for the current user
      if (user) {
        const { data: userListings } = await supabase
          .from('listings')
          .select(`
            *,
            listing_statuses (
              name
            )
          `)
          .eq('owner', user.id)

        setListings(userListings || [])
        setFilteredListings(userListings || [])
      }
    }
    getUserAndListings()
  }, [])

  // Filter listings when filter changes
  useEffect(() => {
    if (filterStatus === 'all') {
      setFilteredListings(listings)
    } else {
      const filtered = listings.filter(
        (listing) => listing.status_id === filterStatus
      )
      setFilteredListings(filtered)
    }
    // Reset to page 1 when filter changes
    setCurrentPage(1)
  }, [filterStatus, listings])

  async function handleLogout() {
    setLoading(true)
    await supabase.auth.signOut()
    router.push('/')
  }

  function handleAddListing() {
    setDialogMode('create')
    setEditingListing(null)
    setDialogOpen(true)
  }

  function handleEditListing(listing: Listing) {
    setDialogMode('edit')
    setEditingListing(listing)
    setDialogOpen(true)
  }

  function handleDeleteClick(listing: Listing) {
    setDeletingListing(listing)
    setDeleteDialogOpen(true)
  }

  async function handleDeleteConfirm() {
    if (!deletingListing) return

    const { error } = await supabase
      .from('listings')
      .delete()
      .eq('id', deletingListing.id)

    if (error) {
      console.error('Error deleting listing:', error)
      alert('Failed to delete listing')
    } else {
      setDeleteDialogOpen(false)
      setDeletingListing(null)
      refreshListings()
    }
  }

  async function refreshListings() {
    if (user) {
      const { data: userListings } = await supabase
        .from('listings')
        .select(`
          *,
          listing_statuses (
            name
          )
        `)
        .eq('owner', user.id)

      setListings(userListings || [])
      // filteredListings will be updated by the useEffect
    }
  }

  // Calculate pagination
  const totalPages = Math.ceil(filteredListings.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedListings = filteredListings.slice(startIndex, endIndex)

  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <Button onClick={handleLogout} disabled={loading} variant="outline">
          {loading ? 'Logging out...' : 'Logout'}
        </Button>
      </div>

      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-semibold">My Listings</h2>
          <div className="flex gap-2 items-center">
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {statuses.map((status) => (
                  <SelectItem key={status.id} value={status.id}>
                    {status.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={handleAddListing}>Add Listing</Button>
          </div>
        </div>

        {/* Total listings count */}
        <div className="mb-4 text-sm text-muted-foreground">
          Total listings: {filteredListings.length}
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedListings.map((listing) => (
              <TableRow key={listing.id}>
                <TableCell className="font-medium">{listing.name}</TableCell>
                <TableCell>{listing.description}</TableCell>
                <TableCell>{listing.listing_statuses?.name || 'No status'}</TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditListing(listing)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteClick(listing)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-4">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <PaginationItem key={page}>
                    <PaginationLink
                      onClick={() => setCurrentPage(page)}
                      isActive={currentPage === page}
                      className="cursor-pointer"
                    >
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                ))}

                <PaginationItem>
                  <PaginationNext
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>User Information</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-slate-100 p-4 rounded overflow-auto">
              {JSON.stringify(user, null, 2)}
            </pre>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Session Information</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-slate-100 p-4 rounded overflow-auto">
              {JSON.stringify(session, null, 2)}
            </pre>
          </CardContent>
        </Card>
      </div>

      {user && (
        <ListingDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          mode={dialogMode}
          listing={editingListing}
          userId={user.id}
          onSuccess={refreshListings}
        />
      )}

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the listing "{deletingListing?.name}".
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-red-500 hover:bg-red-600"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
