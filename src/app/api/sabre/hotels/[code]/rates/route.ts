import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getHotelRates } from "@/lib/sabre";

export async function GET(req: NextRequest, { params }: { params: { code: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const checkIn = searchParams.get("checkIn")!;
  const checkOut = searchParams.get("checkOut")!;
  const rooms = parseInt(searchParams.get("rooms") ?? "1");
  const guests = parseInt(searchParams.get("guests") ?? "1");
  const destination = searchParams.get("destination") ?? "";

  try {
    const rates = await getHotelRates(params.code, { destination, checkIn, checkOut, rooms, guests });
    return NextResponse.json(rates);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
