import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = session.user as any;
  const { searchParams } = new URL(req.url);
  const clientId = searchParams.get("clientId");

  const where: any = {};
  if (user.role === "CLIENT") where.clientId = user.clientId;
  else if (clientId) where.clientId = clientId;

  const rfps = await db.rFP.findMany({
    where,
    include: {
      client: { select: { id: true, name: true, company: true } },
      agent: { select: { id: true, name: true } },
      proposals: true,
      _count: { select: { proposals: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(rfps);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = session.user as any;
  if (user.role === "CLIENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const rfp = await db.rFP.create({
    data: {
      clientId: body.clientId,
      agentId: user.id,
      status: "DRAFT",
      destination: body.destination,
      hotelName: body.hotelName,
      checkIn: new Date(body.checkIn),
      checkOut: new Date(body.checkOut),
      rooms: body.rooms ?? 1,
      guests: body.guests ?? 1,
      budget: body.budget,
      currency: body.currency ?? "USD",
      requirements: body.requirements,
      notes: body.notes,
    },
    include: { client: true, proposals: true },
  });
  return NextResponse.json(rfp, { status: 201 });
}
