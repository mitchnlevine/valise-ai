"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, formatCurrency, formatNights, statusColor } from "@/lib/utils";
import { ArrowLeft, Hotel, Calendar, Users, DollarSign, FileText } from "lucide-react";
import Link from "next/link";

const STATUSES = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"];

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/bookings/${id}`)
      .then((r) => r.json())
      .then((d) => {
        setBooking(d);
        setStatus(d.status);
        setNotes(d.notes ?? "");
        setLoading(false);
      });
  }, [id]);

  async function handleSave() {
    setSaving(true);
    const res = await fetch(`/api/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, notes }),
    });
    if (res.ok) {
      const updated = await res.json();
      setBooking((b: any) => ({ ...b, ...updated }));
      setEditing(false);
    }
    setSaving(false);
  }

  if (loading) return (
    <DashboardShell title="Booking">
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    </DashboardShell>
  );

  if (!booking) return (
    <DashboardShell title="Booking">
      <p className="text-gray-500">Booking not found.</p>
    </DashboardShell>
  );

  return (
    <DashboardShell title="Booking Details">
      <div className="space-y-6 max-w-3xl">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-gray-900">{booking.hotelName}</h2>
            <p className="text-sm text-gray-500">{booking.destination}</p>
          </div>
          <Badge className={statusColor(booking.status)}>{booking.status}</Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Calendar className="h-4 w-4" />Dates</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Check-in</span>
                <span className="font-medium">{formatDate(booking.checkIn)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Check-out</span>
                <span className="font-medium">{formatDate(booking.checkOut)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Duration</span>
                <span className="font-medium">{formatNights(booking.checkIn, booking.checkOut)}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Users className="h-4 w-4" />Client</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Name</span>
                <Link href={`/clients/${booking.clientId}`} className="font-medium text-blue-600 hover:underline">{booking.client?.name}</Link>
              </div>
              {booking.client?.company && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Company</span>
                  <span className="font-medium">{booking.client.company}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-500">Rooms</span>
                <span className="font-medium">{booking.rooms} · {booking.guests} guest{booking.guests !== 1 ? "s" : ""}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><DollarSign className="h-4 w-4" />Financials</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {booking.ratePerNight && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Rate/night</span>
                  <span className="font-medium">{formatCurrency(booking.ratePerNight, booking.currency)}</span>
                </div>
              )}
              {booking.totalAmount && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Total</span>
                  <span className="font-semibold text-gray-900">{formatCurrency(booking.totalAmount, booking.currency)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-500">Source</span>
                <Badge className="bg-gray-100 text-gray-700">{booking.source}</Badge>
              </div>
              {booking.sabrePnr && (
                <div className="flex justify-between">
                  <span className="text-gray-500">PNR</span>
                  <span className="font-mono font-medium">{booking.sabrePnr}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base"><FileText className="h-4 w-4" />Notes & Status</CardTitle>
              {!editing && <Button variant="outline" size="sm" onClick={() => setEditing(true)}>Edit</Button>}
            </CardHeader>
            <CardContent className="space-y-3">
              {editing ? (
                <>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes..." rows={3} />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-gray-600">{booking.notes || <span className="text-gray-400">No notes</span>}</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
