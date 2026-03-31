import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { searchHotels } from "@/lib/sabre";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = session.user as any;
  if (user.role === "CLIENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const destination = searchParams.get("destination");
  const checkIn = searchParams.get("checkIn");
  const checkOut = searchParams.get("checkOut");
  const rooms = parseInt(searchParams.get("rooms") ?? "1");
  const guests = parseInt(searchParams.get("guests") ?? "1");

  if (!destination || !checkIn || !checkOut) {
    return NextResponse.json({ error: "Missing required params: destination, checkIn, checkOut" }, { status: 400 });
  }

  try {
    const hotels = await searchHotels({ destination, checkIn, checkOut, rooms, guests });
    return NextResponse.json(hotels);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
