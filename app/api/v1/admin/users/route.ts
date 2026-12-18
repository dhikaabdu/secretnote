import { NextResponse } from "next/server";
import { appPrisma } from "@/lib/app-prisma";
import {
  authenticateApiRequest,
  authorizeApiRole,
} from "@/lib/api/auth";
import { problemResponse } from "@/lib/api/problem";

export async function GET() {
  const instance = "/api/v1/admin/users";
  const auth = await authenticateApiRequest(instance);

  if (!auth.session) {
    return auth.response;
  }

  const forbidden = authorizeApiRole(
    auth.session,
    ["ADMIN"],
    instance,
  );

  if (forbidden) {
    return forbidden;
  }

  try {
    const users = await appPrisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(
      {
        data: users,
        meta: {
          total: users.length,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    return problemResponse({
      title: "Internal Server Error",
      status: 500,
      detail: "Daftar pengguna gagal dimuat. Silakan coba kembali.",
      instance,
    });
  }
}