import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = session.user as any;
  if (user.role === "CLIENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [totalBookings, confirmedBookings, pendingRfps, totalClients, recentBookings, upcomingCheckIns] =
    await Promise.all([
      db.booking.count(),
      db.booking.count({ where: { status: "CONFIRMED" } }),
      db.rFP.count({ where: { status: { in: ["DRAFT", "SENT", "RECEIVED", "NEGOTIATING"] } } }),
      db.client.count(),
      db.booking.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: { client: { select: { name: true, company: true } } },
      }),
      db.booking.findMany({
        where: { checkIn: { gte: new Date() }, status: "CONFIRMED" },
        take: 5,
        orderBy: { checkIn: "asc" },
        include: { client: { select: { name: true, company: true } } },
      }),
    ]);

  return NextResponse.json({
    totalBookings,
    confirmedBookings,
    pendingRfps,
    totalClients,
    recentBookings,
    upcomingCheckIns,
  });
}
