import { NextResponse } from "next/server";
import { appPrisma } from "@/lib/app-prisma";
import { authenticateApiRequest } from "@/lib/api/auth";
import { problemResponse } from "@/lib/api/problem";
import { noteSchema } from "@/lib/skema";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: Request,
  { params }: RouteContext,
) {
  const { id } = await params;
  const instance = `/api/v1/notes/${id}`;
  const auth = await authenticateApiRequest(instance);

  if (!auth.session) return auth.response;

  try {
    const note = await appPrisma.note.findFirst({
      where: { id, userId: auth.session.userId },
    });

    if (!note) {
      return problemResponse({
        title: "Not Found",
        status: 404,
        detail: "Catatan tidak ditemukan.",
        instance,
      });
    }

    return NextResponse.json(
      { data: note },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return problemResponse({
      title: "Internal Server Error",
      status: 500,
      detail: "Catatan gagal dimuat. Silakan coba kembali.",
      instance,
    });
  }
}

export async function PATCH(
  request: Request,
  { params }: RouteContext,
) {
  const { id } = await params;
  const instance = `/api/v1/notes/${id}`;
  const auth = await authenticateApiRequest(instance);

  if (!auth.session) return auth.response;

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
      detail: validation.error.issues.map((issue) => issue.message).join(" "),
      instance,
    });
  }

  try {
    const result = await appPrisma.note.updateMany({
      where: { id, userId: auth.session.userId },
      data: {
        title: validation.data.title,
        category: validation.data.category,
        content: validation.data.content,
      },
    });

    if (result.count === 0) {
      return problemResponse({
        title: "Not Found",
        status: 404,
        detail: "Catatan tidak ditemukan.",
        instance,
      });
    }

    const updatedNote = await appPrisma.note.findFirst({
      where: { id, userId: auth.session.userId },
    });

    return NextResponse.json(
      { data: updatedNote },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return problemResponse({
      title: "Internal Server Error",
      status: 500,
      detail: "Catatan gagal diperbarui. Silakan coba kembali.",
      instance,
    });
  }
}
export async function DELETE(
  _request: Request,
  { params }: RouteContext,
) {
  const { id } = await params;
  const instance = `/api/v1/notes/${id}`;
  const auth = await authenticateApiRequest(instance);

  if (!auth.session) return auth.response;

  try {
    const result = await appPrisma.note.deleteMany({
      where: { id, userId: auth.session.userId },
    });

    if (result.count === 0) {
      return problemResponse({
        title: "Not Found",
        status: 404,
        detail: "Catatan tidak ditemukan.",
        instance,
      });
    }

    return new NextResponse(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return problemResponse({
      title: "Internal Server Error",
      status: 500,
      detail: "Catatan gagal dihapus. Silakan coba kembali.",
      instance,
    });
  }
}