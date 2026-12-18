import { ambilSesi } from "@/lib/dal";
import { problemResponse } from "@/lib/api/problem-details";
import { boleh } from "@/lib/otorisasi";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const sesi = await ambilSesi();

  if (!sesi) {
    return problemResponse(request, 401, "Unauthorized", "Sesi diperlukan.");
  }

  if (!boleh(sesi.pengguna, "pengguna:lihat")) {
    return problemResponse(request, 403, "Forbidden", "Akses ditolak.");
  }

  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true },
    orderBy: { email: "asc" },
  });

  return Response.json(
    users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role === "ADMIN" ? "ADMIN" : "PENGGUNA",
    })),
  );
}
