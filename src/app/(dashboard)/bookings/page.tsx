"use client";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDate, formatCurrency, formatNights, statusColor } from "@/lib/utils";
import { Search, Hotel, Calendar, Users } from "lucide-react";
import Link from "next/link";

const STATUS_OPTIONS = ["ALL", "CONFIRMED", "PENDING", "COMPLETED", "CANCELLED"];

export default function BookingsPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");

  useEffect(() => {
    const params = new URLSearchParams();
    if (status !== "ALL") params.set("status", status);
    fetch(`/api/bookings?${params}`)
      .then((r) => r.json())
      .then((d) => { setBookings(Array.isArray(d) ? d : []); setLoading(false); });
  }, [status]);

  const filtered = bookings.filter((b) =>
    search === "" ||
    b.hotelName.toLowerCase().includes(search.toLowerCase()) ||
    b.client?.name.toLowerCase().includes(search.toLowerCase()) ||
    b.destination.toLowerCase().includes(search.toLowerCase()) ||
    b.sabrePnr?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardShell title="Bookings">
      <div className="space-y-4">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Search hotel, client, destination, PNR..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s} value={s}>{s === "ALL" ? "All Statuses" : s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button asChild>
              <Link href="/hotels">+ New Booking</Link>
            </Button>
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          </div>
        ) : filtered.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-gray-400">
              No bookings found
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {filtered.map((b) => (
              <Link key={b.id} href={`/bookings/${b.id}`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="flex items-center gap-4 py-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
                      <Hotel className="h-5 w-5 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-gray-900 truncate">{b.hotelName}</p>
                        {b.sabrePnr && <span className="text-xs text-gray-400 font-mono">PNR: {b.sabrePnr}</span>}
                      </div>
                      <div className="flex items-center gap-3 text-sm text-gray-500 mt-0.5 flex-wrap">
                        <span className="flex items-center gap-1"><Users className="h-3 w-3" />{b.client?.name}</span>
                        <span>·</span>
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{formatDate(b.checkIn)} – {formatDate(b.checkOut)}</span>
                        <span>·</span>
                        <span>{formatNights(b.checkIn, b.checkOut)}</span>
                        <span>·</span>
                        <span>{b.rooms} room{b.rooms !== 1 ? "s" : ""}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      {b.totalAmount && <p className="font-semibold text-gray-900">{formatCurrency(b.totalAmount, b.currency)}</p>}
                      <Badge className={statusColor(b.status)}>{b.status}</Badge>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
