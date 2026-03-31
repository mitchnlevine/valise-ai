// Sabre REST API service
// Docs: https://developer.sabre.com/docs/read/rest_apis
// Uses OAuth2 client credentials for token

const SABRE_BASE_URL = process.env.SABRE_BASE_URL ?? "https://api.sabre.com";
const SABRE_CLIENT_ID = process.env.SABRE_CLIENT_ID ?? "";
const SABRE_CLIENT_SECRET = process.env.SABRE_CLIENT_SECRET ?? "";

interface SabreToken {
  access_token: string;
  expires_at: number;
}

let cachedToken: SabreToken | null = null;

async function getSabreToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expires_at) {
    return cachedToken.access_token;
  }
  const credentials = Buffer.from(`${SABRE_CLIENT_ID}:${SABRE_CLIENT_SECRET}`).toString("base64");
  const res = await fetch(`${SABRE_BASE_URL}/v2/auth/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) throw new Error(`Sabre auth failed: ${res.statusText}`);
  const data = await res.json();
  cachedToken = {
    access_token: data.access_token,
    expires_at: Date.now() + (data.expires_in - 60) * 1000,
  };
  return cachedToken.access_token;
}

export interface HotelSearchParams {
  destination: string;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  rooms: number;
  guests: number;
}

export interface SabreHotel {
  hotelCode: string;
  name: string;
  address: string;
  city: string;
  country: string;
  starRating: number;
  lowestRate: number;
  currency: string;
  available: boolean;
  amenities: string[];
}

export interface SabreHotelRate {
  rateCode: string;
  roomType: string;
  description: string;
  ratePerNight: number;
  totalAmount: number;
  currency: string;
  cancellationPolicy: string;
  mealPlan: string;
}

export interface SabreBookingResult {
  bookingId: string;
  pnr: string;
  status: string;
  hotelName: string;
  checkIn: string;
  checkOut: string;
  totalAmount: number;
  currency: string;
}

// NOTE: In production these call real Sabre REST endpoints.
// Mock mode is used when SABRE_CLIENT_ID is not configured.

function isMockMode() {
  return !SABRE_CLIENT_ID;
}

export async function searchHotels(params: HotelSearchParams): Promise<SabreHotel[]> {
  if (isMockMode()) return mockHotels(params);

  const token = await getSabreToken();
  const res = await fetch(
    `${SABRE_BASE_URL}/v3/offers/hotels?` +
      new URLSearchParams({
        destination: params.destination,
        checkInDate: params.checkIn,
        checkOutDate: params.checkOut,
        numberOfRooms: String(params.rooms),
        numberOfAdults: String(params.guests),
      }),
    { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } }
  );
  if (!res.ok) throw new Error(`Hotel search failed: ${res.statusText}`);
  const data = await res.json();
  // Map Sabre response to our interface
  return (data.HotelAvailabilityResponse?.HotelAvailability ?? []).map((h: any) => ({
    hotelCode: h.HotelInfo?.HotelCode,
    name: h.HotelInfo?.HotelName,
    address: h.HotelInfo?.Address?.Street,
    city: h.HotelInfo?.Address?.CityName,
    country: h.HotelInfo?.Address?.CountryCode,
    starRating: h.HotelInfo?.StarRating,
    lowestRate: h.RateSummary?.LowestRate ?? 0,
    currency: h.RateSummary?.CurrencyCode ?? "USD",
    available: true,
    amenities: [],
  }));
}

export async function getHotelRates(
  hotelCode: string,
  params: HotelSearchParams
): Promise<SabreHotelRate[]> {
  if (isMockMode()) return mockRates(hotelCode, params);

  const token = await getSabreToken();
  const res = await fetch(
    `${SABRE_BASE_URL}/v3/offers/hotels/${hotelCode}/rates?` +
      new URLSearchParams({
        checkInDate: params.checkIn,
        checkOutDate: params.checkOut,
        numberOfRooms: String(params.rooms),
        numberOfAdults: String(params.guests),
      }),
    { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } }
  );
  if (!res.ok) throw new Error(`Hotel rates failed: ${res.statusText}`);
  const data = await res.json();
  return (data.RateDetailsResponse?.RateDetails ?? []).map((r: any) => ({
    rateCode: r.RateCode,
    roomType: r.RoomType,
    description: r.RoomDescription,
    ratePerNight: r.AmountBeforeTax,
    totalAmount: r.AmountAfterTax,
    currency: r.CurrencyCode ?? "USD",
    cancellationPolicy: r.CancelPolicy?.Description ?? "Non-refundable",
    mealPlan: r.MealPlan ?? "Room Only",
  }));
}

export async function createHotelBooking(
  hotelCode: string,
  rateCode: string,
  params: HotelSearchParams & {
    guestName: string;
    guestEmail: string;
    cardToken?: string;
  }
): Promise<SabreBookingResult> {
  if (isMockMode()) return mockBooking(hotelCode, params);

  const token = await getSabreToken();
  const body = {
    HotelBookingRequest: {
      HotelCode: hotelCode,
      RateCode: rateCode,
      CheckInDate: params.checkIn,
      CheckOutDate: params.checkOut,
      NumberOfRooms: params.rooms,
      GuestInfo: { Name: params.guestName, Email: params.guestEmail },
    },
  };
  const res = await fetch(`${SABRE_BASE_URL}/v2/hotel/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Booking failed: ${res.statusText}`);
  const data = await res.json();
  return {
    bookingId: data.BookingConfirmation?.BookingId,
    pnr: data.BookingConfirmation?.PNR,
    status: "CONFIRMED",
    hotelName: data.BookingConfirmation?.HotelName,
    checkIn: params.checkIn,
    checkOut: params.checkOut,
    totalAmount: data.BookingConfirmation?.TotalAmount,
    currency: data.BookingConfirmation?.CurrencyCode ?? "USD",
  };
}

// ─── Mock data (used when SABRE_CLIENT_ID is not set) ───────────────────────

function mockHotels(params: HotelSearchParams): SabreHotel[] {
  return [
    { hotelCode: "HTL001", name: "Grand Hyatt " + params.destination, address: "123 Main St", city: params.destination, country: "US", starRating: 5, lowestRate: 289, currency: "USD", available: true, amenities: ["Pool", "Spa", "Gym", "Restaurant"] },
    { hotelCode: "HTL002", name: "Marriott " + params.destination, address: "456 Park Ave", city: params.destination, country: "US", starRating: 4, lowestRate: 199, currency: "USD", available: true, amenities: ["Gym", "Restaurant", "Bar"] },
    { hotelCode: "HTL003", name: "Hilton " + params.destination, address: "789 Broadway", city: params.destination, country: "US", starRating: 4, lowestRate: 179, currency: "USD", available: true, amenities: ["Pool", "Gym", "Business Center"] },
    { hotelCode: "HTL004", name: "Westin " + params.destination, address: "321 Lake Shore Dr", city: params.destination, country: "US", starRating: 4, lowestRate: 219, currency: "USD", available: true, amenities: ["Spa", "Pool", "Restaurant"] },
    { hotelCode: "HTL005", name: "Sheraton " + params.destination, address: "654 River Rd", city: params.destination, country: "US", starRating: 3, lowestRate: 149, currency: "USD", available: true, amenities: ["Gym", "Bar"] },
  ];
}

function mockRates(hotelCode: string, params: HotelSearchParams): SabreHotelRate[] {
  const base = { HTL001: 289, HTL002: 199, HTL003: 179, HTL004: 219, HTL005: 149 }[hotelCode] ?? 199;
  const nights = Math.round((new Date(params.checkOut).getTime() - new Date(params.checkIn).getTime()) / 86400000);
  return [
    { rateCode: "BAR", roomType: "Standard Room", description: "Best Available Rate - Standard", ratePerNight: base, totalAmount: base * nights * params.rooms, currency: "USD", cancellationPolicy: "Free cancellation until 48h before check-in", mealPlan: "Room Only" },
    { rateCode: "BB", roomType: "Standard Room", description: "Bed & Breakfast", ratePerNight: base + 30, totalAmount: (base + 30) * nights * params.rooms, currency: "USD", cancellationPolicy: "Free cancellation until 72h before check-in", mealPlan: "Breakfast Included" },
    { rateCode: "CORP", roomType: "Deluxe Room", description: "Corporate Rate - Deluxe", ratePerNight: base * 1.15, totalAmount: base * 1.15 * nights * params.rooms, currency: "USD", cancellationPolicy: "Non-refundable", mealPlan: "Room Only" },
  ];
}

function mockBooking(hotelCode: string, params: any): SabreBookingResult {
  return {
    bookingId: `BK${Date.now()}`,
    pnr: `SAB${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
    status: "CONFIRMED",
    hotelName: `Hotel ${hotelCode}`,
    checkIn: params.checkIn,
    checkOut: params.checkOut,
    totalAmount: 999,
    currency: "USD",
  };
}
