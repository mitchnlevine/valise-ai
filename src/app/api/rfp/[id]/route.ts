import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rfp = await db.rFP.findUnique({
    where: { id: params.id },
    include: {
      client: true,
      agent: { select: { id: true, name: true, email: true } },
      proposals: { orderBy: { createdAt: "desc" } },
      bookings: true,
    },
  });
  if (!rfp) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const user = session.user as any;
  if (user.role === "CLIENT" && rfp.clientId !== user.clientId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return NextResponse.json(rfp);
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = session.user as any;
  if (user.role === "CLIENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const rfp = await db.rFP.update({
    where: { id: params.id },
    data: {
      status: body.status,
      notes: body.notes,
      hotelName: body.hotelName,
      destination: body.destination,
      checkIn: body.checkIn ? new Date(body.checkIn) : undefined,
      checkOut: body.checkOut ? new Date(body.checkOut) : undefined,
      rooms: body.rooms,
      guests: body.guests,
      budget: body.budget,
      requirements: body.requirements,
    },
    include: { client: true, proposals: true },
  });
  return NextResponse.json(rfp);
}
