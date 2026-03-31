import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = session.user as any;
  if (user.role === "CLIENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const proposal = await db.rFPProposal.create({
    data: {
      rfpId: params.id,
      hotelName: body.hotelName,
      hotelAddress: body.hotelAddress,
      ratePerNight: body.ratePerNight,
      currency: body.currency ?? "USD",
      totalAmount: body.totalAmount,
      inclusions: body.inclusions,
      notes: body.notes,
      validUntil: body.validUntil ? new Date(body.validUntil) : undefined,
      status: "PENDING",
    },
  });
  // Update RFP status to RECEIVED if it was SENT
  await db.rFP.updateMany({
    where: { id: params.id, status: "SENT" },
    data: { status: "RECEIVED" },
  });
  return NextResponse.json(proposal, { status: 201 });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = session.user as any;
  if (user.role === "CLIENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const proposal = await db.rFPProposal.update({
    where: { id: body.proposalId },
    data: { status: body.status },
  });
  if (body.status === "ACCEPTED") {
    await db.rFP.update({ where: { id: params.id }, data: { status: "ACCEPTED" } });
  }
  return NextResponse.json(proposal);
}
