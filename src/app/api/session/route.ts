import { NextResponse, type NextRequest } from "next/server";
import { getOptionalUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" };

export async function GET(request: NextRequest) {
  const hasCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-morplan-auth"));
  if (!hasCookie) {
    return NextResponse.json({ user: null }, { status: 200, headers: NO_STORE });
  }
  const user = await getOptionalUser();
  return NextResponse.json(
    {
      user: user
        ? { id: user.id, email: user.email, name: user.name ?? "" }
        : null,
    },
    { status: 200, headers: NO_STORE },
  );
}
