import { ambilCuaca } from "@/lib/eksternal/cuaca";
import { problemResponse } from "@/lib/api/problem-details";

export async function GET(request: Request) {
  const cuaca = await ambilCuaca();

  if (!cuaca) {
    return problemResponse(
      request,
      503,
      "Service Unavailable",
      "Layanan cuaca belum dapat dihubungi. Coba lagi beberapa saat.",
    );
  }

  return Response.json(cuaca, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
