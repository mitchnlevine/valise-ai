"use client";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Users, FileText, TrendingUp, Calendar, Clock } from "lucide-react";
import { formatDate, formatCurrency, statusColor } from "@/lib/utils";
import Link from "next/link";

interface Stats {
  totalBookings: number;
  confirmedBookings: number;
  pendingRfps: number;
  totalClients: number;
  recentBookings: any[];
  upcomingCheckIns: any[];
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((r) => r.json())
      .then((d) => { setStats(d); setLoading(false); });
  }, []);

  const statCards = stats
    ? [
        { label: "Total Bookings", value: stats.totalBookings, icon: BookOpen, color: "text-blue-600", bg: "bg-blue-50" },
        { label: "Confirmed", value: stats.confirmedBookings, icon: TrendingUp, color: "text-green-600", bg: "bg-green-50" },
        { label: "Active RFPs", value: stats.pendingRfps, icon: FileText, color: "text-orange-600", bg: "bg-orange-50" },
        { label: "Total Clients", value: stats.totalClients, icon: Users, color: "text-purple-600", bg: "bg-purple-50" },
      ]
    : [];

  return (
    <DashboardShell title="Overview">
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Stat Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.label}>
                  <CardContent className="flex items-center gap-4 pt-6">
                    <div className={`rounded-lg p-3 ${s.bg}`}>
                      <Icon className={`h-6 w-6 ${s.color}`} />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-gray-900">{s.value}</p>
                      <p className="text-sm text-gray-500">{s.label}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Recent Bookings */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-4 w-4" /> Recent Bookings
                </CardTitle>
                <Link href="/bookings" className="text-sm text-blue-600 hover:underline">View all</Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {stats?.recentBookings.length === 0 && (
                  <p className="text-sm text-gray-400">No bookings yet</p>
                )}
                {stats?.recentBookings.map((b: any) => (
                  <Link key={b.id} href={`/bookings/${b.id}`} className="flex items-center justify-between rounded-lg p-3 hover:bg-gray-50 transition-colors">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{b.hotelName}</p>
                      <p className="text-xs text-gray-500">{b.client.name} · {formatDate(b.checkIn)}</p>
                    </div>
                    <Badge className={statusColor(b.status)}>{b.status}</Badge>
                  </Link>
                ))}
              </CardContent>
            </Card>

            {/* Upcoming Check-ins */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" /> Upcoming Check-ins
                </CardTitle>
                <Link href="/bookings" className="text-sm text-blue-600 hover:underline">View all</Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {stats?.upcomingCheckIns.length === 0 && (
                  <p className="text-sm text-gray-400">No upcoming check-ins</p>
                )}
                {stats?.upcomingCheckIns.map((b: any) => (
                  <Link key={b.id} href={`/bookings/${b.id}`} className="flex items-center justify-between rounded-lg p-3 hover:bg-gray-50 transition-colors">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{b.hotelName}</p>
                      <p className="text-xs text-gray-500">{b.client.name} · {b.destination}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">{formatDate(b.checkIn)}</p>
                      <p className="text-xs text-gray-500">{b.rooms} room{b.rooms !== 1 ? "s" : ""}</p>
                    </div>
                  </Link>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
