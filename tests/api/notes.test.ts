import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  authenticateApiRequest: vi.fn(),
  findMany: vi.fn(),
  create: vi.fn(),
  findFirst: vi.fn(),
  updateMany: vi.fn(),
  deleteMany: vi.fn(),
}));

vi.mock("@/lib/api/auth", () => ({
  authenticateApiRequest: mocks.authenticateApiRequest,
}));

vi.mock("@/lib/app-prisma", () => ({
  appPrisma: {
    note: {
      findMany: mocks.findMany,
      create: mocks.create,
      findFirst: mocks.findFirst,
      updateMany: mocks.updateMany,
      deleteMany: mocks.deleteMany,
    },
  },
}));

import { GET as getNotes, POST as createNote } from "@/app/api/v1/notes/route";
import {
  GET as getNote,
  PATCH as updateNote,
  DELETE as deleteNote,
} from "@/app/api/v1/notes/[id]/route";

const session = {
  userId: "user-test-001",
  username: "tester",
  email: "tester@example.test",
  role: "USER" as const,
  expiresAt: new Date("2027-01-01T00:00:00.000Z"),
};

const sampleNote = {
  id: "note-test-001",
  title: "Catatan Pengujian",
  category: "Akademik",
  content: "Konten untuk pengujian API.",
  userId: session.userId,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const context = {
  params: Promise.resolve({ id: sampleNote.id }),
};

const foreignContext = {
  params: Promise.resolve({ id: "note-milik-orang-lain" }),
};

describe("SecretNote API v1 - Notes", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.authenticateApiRequest.mockResolvedValue({
      session,
      response: null,
    });
  });

  it("GET /api/v1/notes - menampilkan daftar catatan pengguna", async () => {
    mocks.findMany.mockResolvedValue([sampleNote]);

    const response = await getNotes();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [{ ...sampleNote, createdAt: sampleNote.createdAt.toISOString(), updatedAt: sampleNote.updatedAt.toISOString() }],
      meta: { total: 1 },
    });
    expect(mocks.findMany).toHaveBeenCalledWith({
      where: { userId: session.userId },
      orderBy: { updatedAt: "desc" },
    });
  });

  it("POST /api/v1/notes - membuat catatan baru", async () => {
    mocks.create.mockResolvedValue(sampleNote);

    const request = new Request("http://localhost/api/v1/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: sampleNote.title,
        category: sampleNote.category,
        content: sampleNote.content,
      }),
    });

    const response = await createNote(request);

    expect(response.status).toBe(201);
    expect((await response.json()).data.id).toBe(sampleNote.id);
    expect(mocks.create).toHaveBeenCalledWith({
      data: {
        title: sampleNote.title,
        category: sampleNote.category,
        content: sampleNote.content,
        userId: session.userId,
      },
    });
  });

  it("GET /api/v1/notes/{id} - menampilkan detail catatan milik pengguna", async () => {
    mocks.findFirst.mockResolvedValue(sampleNote);

    const response = await getNote(
      new Request("http://localhost/api/v1/notes/note-test-001"),
      context,
    );

    expect(response.status).toBe(200);
    expect((await response.json()).data.id).toBe(sampleNote.id);
    expect(mocks.findFirst).toHaveBeenCalledWith({
      where: {
        id: sampleNote.id,
        userId: session.userId,
      },
    });
  });

  it("PATCH /api/v1/notes/{id} - memperbarui catatan milik pengguna", async () => {
    mocks.updateMany.mockResolvedValue({ count: 1 });
    mocks.findFirst.mockResolvedValue({
      ...sampleNote,
      title: "Catatan Diperbarui",
    });

    const request = new Request("http://localhost/api/v1/notes/note-test-001", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Catatan Diperbarui",
        category: sampleNote.category,
        content: sampleNote.content,
      }),
    });

    const response = await updateNote(request, context);

    expect(response.status).toBe(200);
    expect((await response.json()).data.title).toBe("Catatan Diperbarui");
    expect(mocks.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: sampleNote.id,
          userId: session.userId,
        },
      }),
    );
  });

  it("DELETE /api/v1/notes/{id} - menghapus catatan milik pengguna", async () => {
    mocks.deleteMany.mockResolvedValue({ count: 1 });

    const response = await deleteNote(
      new Request("http://localhost/api/v1/notes/note-test-001", {
        method: "DELETE",
      }),
      context,
    );

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    expect(mocks.deleteMany).toHaveBeenCalledWith({
      where: {
        id: sampleNote.id,
        userId: session.userId,
      },
    });
  });
});
describe("SecretNote API v1 - Security and Error Handling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authenticateApiRequest.mockResolvedValue({
      session,
      response: null,
    });
  });

  it("menolak request tanpa autentikasi dengan status 401", async () => {
    const { NextResponse } = await import("next/server");

    mocks.authenticateApiRequest.mockResolvedValue({
      session: null,
      response: NextResponse.json(
        {
          type: "about:blank",
          title: "Unauthorized",
          status: 401,
          detail: "Autentikasi diperlukan.",
        },
        {
          status: 401,
          headers: {
            "Content-Type": "application/problem+json",
          },
        },
      ),
    });

    const response = await getNotes();

    expect(response.status).toBe(401);
    expect(response.headers.get("Content-Type")).toContain(
      "application/problem+json",
    );
  });

  it("menolak akses ke catatan yang bukan milik pengguna dengan status 404", async () => {
    mocks.findFirst.mockResolvedValue(null);

    const response = await getNote(
      new Request("http://localhost/api/v1/notes/note-milik-orang-lain"),
      foreignContext,
    );

    expect(response.status).toBe(404);
    expect((await response.json()).title).toBe("Not Found");
    expect(mocks.findFirst).toHaveBeenCalledWith({
      where: {
        id: "note-milik-orang-lain",
        userId: session.userId,
      },
    });
  });


  it("menolak PATCH pada catatan milik pengguna lain dengan status 404", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });

    const request = new Request(
      "http://localhost/api/v1/notes/note-milik-orang-lain",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Percobaan perubahan",
          category: "Akademik",
          content: "Konten percobaan.",
        }),
      },
    );

    const response = await updateNote(request, foreignContext);

    expect(response.status).toBe(404);
    expect(mocks.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "note-milik-orang-lain",
          userId: session.userId,
        },
      }),
    );
  });

  it("menolak DELETE pada catatan milik pengguna lain dengan status 404", async () => {
    mocks.deleteMany.mockResolvedValue({ count: 0 });

    const response = await deleteNote(
      new Request(
        "http://localhost/api/v1/notes/note-milik-orang-lain",
        { method: "DELETE" },
      ),
      foreignContext,
    );

    expect(response.status).toBe(404);
    expect(mocks.deleteMany).toHaveBeenCalledWith({
      where: {
        id: "note-milik-orang-lain",
        userId: session.userId,
      },
    });
  });
  it("menolak payload tidak valid dengan status 422", async () => {
    const request = new Request("http://localhost/api/v1/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "",
        category: "Kategori Tidak Valid",
        content: "",
      }),
    });

    const response = await createNote(request);

    expect(response.status).toBe(422);
    expect(response.headers.get("Content-Type")).toContain(
      "application/problem+json",
    );
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
describe("SecretNote API v1 - Wikipedia References", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authenticateApiRequest.mockResolvedValue({
      session,
      response: null,
    });
  });

  it("mencari referensi melalui Wikipedia", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          pages: [
            {
              title: "Kriptografi",
              description: "Ilmu tentang teknik penyandian",
              excerpt: "Kriptografi digunakan untuk melindungi informasi.",
            },
          ],
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    vi.stubGlobal("fetch", fetchMock);

    const { GET } = await import("@/app/api/v1/references/route");

    const response = await GET(
      new Request("http://localhost/api/v1/references?query=kriptografi"),
    );

    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.meta.total).toBe(1);
    expect(body.data[0].title).toBe("Kriptografi");
    expect(body.data[0].source).toBe("Wikipedia");
    expect(fetchMock).toHaveBeenCalledOnce();

    vi.unstubAllGlobals();
  });

  it("menolak kata kunci kosong dengan status 422", async () => {
    const { GET } = await import("@/app/api/v1/references/route");

    const response = await GET(
      new Request("http://localhost/api/v1/references?query="),
    );

    expect(response.status).toBe(422);
  });

  it("mengembalikan status 503 ketika Wikipedia tidak tersedia", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Network unavailable")),
    );

    const { GET } = await import("@/app/api/v1/references/route");

    const response = await GET(
      new Request("http://localhost/api/v1/references?query=kriptografi"),
    );

    expect(response.status).toBe(503);
    expect(response.headers.get("Content-Type")).toContain(
      "application/problem+json",
    );

    vi.unstubAllGlobals();
  });
});