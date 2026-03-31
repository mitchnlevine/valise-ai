import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { createHotelBooking } from "@/lib/sabre";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = session.user as any;
  if (user.role === "CLIENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  try {
    // Call Sabre to create booking
    const sabreResult = await createHotelBooking(body.hotelCode, body.rateCode, {
      destination: body.destination,
      checkIn: body.checkIn,
      checkOut: body.checkOut,
      rooms: body.rooms ?? 1,
      guests: body.guests ?? 1,
      guestName: body.guestName,
      guestEmail: body.guestEmail,
    });

    // Persist booking in DB
    const booking = await db.booking.create({
      data: {
        clientId: body.clientId,
        agentId: user.id,
        source: "SABRE",
        status: "CONFIRMED",
        sabreBookingId: sabreResult.bookingId,
        sabrePnr: sabreResult.pnr,
        hotelName: body.hotelName,
        hotelAddress: body.hotelAddress,
        destination: body.destination,
        checkIn: new Date(body.checkIn),
        checkOut: new Date(body.checkOut),
        rooms: body.rooms ?? 1,
        guests: body.guests ?? 1,
        ratePerNight: body.ratePerNight,
        totalAmount: sabreResult.totalAmount,
        currency: sabreResult.currency,
        notes: body.notes,
      },
      include: { client: true },
    });
    return NextResponse.json({ booking, sabre: sabreResult }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
