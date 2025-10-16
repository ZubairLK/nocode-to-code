import { supabase } from "@/lib/supabase";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import Link from "next/link";

type Listing = {
  id: string;
  name: string;
  description: string;
  owner: string;
  status_id: string;
};

export default async function Home() {
  // Fetch listings from Supabase
  const { data: listings } = await supabase.from("listings").select("*");

  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">My Listings</h1>
        <Link href="/login">
          <Button>Login</Button>
        </Link>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Description</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {listings?.map((listing: Listing) => (
            <TableRow key={listing.id}>
              <TableCell className="font-medium">{listing.name}</TableCell>
              <TableCell>{listing.description}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
