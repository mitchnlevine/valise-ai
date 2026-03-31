import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const clientId = searchParams.get("clientId");
  const status = searchParams.get("status");
  const user = session.user as any;

  const where: any = {};
  if (user.role === "CLIENT") where.clientId = user.clientId;
  else if (clientId) where.clientId = clientId;
  if (status) where.status = status;

  const bookings = await db.booking.findMany({
    where,
    include: { client: { select: { id: true, name: true, company: true } }, agent: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(bookings);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = session.user as any;
  if (user.role === "CLIENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const booking = await db.booking.create({
    data: {
      clientId: body.clientId,
      agentId: user.id,
      source: body.source ?? "SABRE",
      status: body.status ?? "CONFIRMED",
      sabreBookingId: body.sabreBookingId,
      sabrePnr: body.sabrePnr,
      rfpId: body.rfpId,
      hotelName: body.hotelName,
      hotelAddress: body.hotelAddress,
      destination: body.destination,
      checkIn: new Date(body.checkIn),
      checkOut: new Date(body.checkOut),
      rooms: body.rooms ?? 1,
      guests: body.guests ?? 1,
      ratePerNight: body.ratePerNight,
      totalAmount: body.totalAmount,
      currency: body.currency ?? "USD",
      notes: body.notes,
    },
    include: { client: true, agent: { select: { id: true, name: true } } },
  });
  return NextResponse.json(booking, { status: 201 });
}
