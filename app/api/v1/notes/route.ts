import { NextResponse } from "next/server";
import { appPrisma } from "@/lib/app-prisma";
import { authenticateApiRequest } from "@/lib/api/auth";
import { problemResponse } from "@/lib/api/problem";
import { noteSchema } from "@/lib/skema";


export async function GET() {
  const instance = "/api/v1/notes";
  const auth = await authenticateApiRequest(instance);

  if (!auth.session) {
    return auth.response;
  }

  try {
    const notes = await appPrisma.note.findMany({
      where: {
        userId: auth.session.userId,
      },
      orderBy: {
        updatedAt: "desc",
      },
    });

    return NextResponse.json(
      {
        data: notes,
        meta: {
          total: notes.length,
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
      detail: "Daftar catatan gagal dimuat. Silakan coba kembali.",
      instance,
    });
  }
}

export async function POST(request: Request) {
  const instance = "/api/v1/notes";
  const auth = await authenticateApiRequest(instance);

  if (!auth.session) {
    return auth.response;
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return problemResponse({
      title: "Bad Request",
      status: 400,
      detail: "Request body harus menggunakan format JSON yang valid.",
      instance,
    });
  }

  const validation = noteSchema.safeParse(body);

  if (!validation.success) {
    return problemResponse({
      type: "https://secretnote.local/problems/validation-error",
      title: "Validation Error",
      status: 422,
      detail: validation.error.issues
        .map((issue) => issue.message)
        .join(" "),
      instance,
    });
  }

  try {
    const note = await appPrisma.note.create({
      data: {
        title: validation.data.title,
        category: validation.data.category,
        content: validation.data.content,
        userId: auth.session.userId,
      },
    });

    return NextResponse.json(
      {
        data: note,
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
          Location: `${instance}/${note.id}`,
        },
      },
    );
  } catch {
    return problemResponse({
      title: "Internal Server Error",
      status: 500,
      detail: "Catatan gagal disimpan. Silakan coba kembali.",
      instance,
    });
  }
}
