
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  readCurrentUserSession: vi.fn(),
  authenticateApiRequest: vi.fn(),
  findMany: vi.fn(),
  count: vi.fn(),
  create: vi.fn(),
  findFirst: vi.fn(),
  updateMany: vi.fn(),
  deleteMany: vi.fn(),
}));

vi.mock("@/lib/auth/user-session", () => ({
  readCurrentUserSession: mocks.readCurrentUserSession,
}));

vi.mock("@/lib/api/auth", () => ({
  authenticateApiRequest: mocks.authenticateApiRequest,
}));

vi.mock("@/lib/app-prisma", () => ({
  appPrisma: {
    $transaction: vi.fn(
      async (
        callback: (transaction: {
          note: {
            findMany: typeof mocks.findMany;
            count: typeof mocks.count;
            updateMany: typeof mocks.updateMany;
            findFirst: typeof mocks.findFirst;
          };
        }) => unknown,
      ) =>
        callback({
          note: {
            findMany: mocks.findMany,
            count: mocks.count,
            updateMany: mocks.updateMany,
            findFirst: mocks.findFirst,
          },
        }),
    ),
    note: {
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

// CUID valid untuk pengujian API.
const noteId = "c123456789012345678901234";
const foreignNoteId = "c123456789012345678901235";

const sampleNote = {
  id: noteId,
  title: "Catatan Pengujian",
  category: "Akademik",
  content: "Konten untuk pengujian API.",
  userId: session.userId,
  createdAt: new Date("2026-12-21T10:00:00.000Z"),
  updatedAt: new Date("2026-12-21T10:00:00.000Z"),
};

const context = {
  params: Promise.resolve({ id: noteId }),
};

const foreignContext = {
  params: Promise.resolve({ id: foreignNoteId }),
};

describe("SecretNote API v1 - Notes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.readCurrentUserSession.mockResolvedValue(session);
  });

  it("GET /api/v1/notes - menampilkan daftar catatan pengguna", async () => {
    mocks.findMany.mockResolvedValue([sampleNote]);
    mocks.count.mockResolvedValue(1);

    const response = await getNotes(
      new Request("http://localhost/api/v1/notes"),
    );

    expect(response.status).toBe(200);

    expect(await response.json()).toEqual({
      data: [
        {
          ...sampleNote,
          createdAt: sampleNote.createdAt.toISOString(),
          updatedAt: sampleNote.updatedAt.toISOString(),
        },
      ],
      pagination: {
        page: 1,
        batas: 20,
        total: 1,
        totalPages: 1,
      },
    });

    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: session.userId },
        orderBy: { updatedAt: "desc" },
        skip: 0,
        take: 20,
      }),
    );

    expect(mocks.count).toHaveBeenCalledWith({
      where: { userId: session.userId },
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
    expect((await response.json()).data.id).toBe(noteId);

    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          title: sampleNote.title,
          category: sampleNote.category,
          content: sampleNote.content,
          userId: session.userId,
        },
      }),
    );
  });

  it("GET /api/v1/notes/{id} - menampilkan detail catatan milik pengguna", async () => {
    mocks.findFirst.mockResolvedValue(sampleNote);

    const response = await getNote(
      new Request(`http://localhost/api/v1/notes/${noteId}`),
      context,
    );

    expect(response.status).toBe(200);
    expect((await response.json()).data.id).toBe(noteId);

    expect(mocks.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: noteId,
          userId: session.userId,
        },
      }),
    );
  });

  it("PATCH /api/v1/notes/{id} - memperbarui catatan milik pengguna", async () => {
    mocks.updateMany.mockResolvedValue({ count: 1 });
    mocks.findFirst.mockResolvedValue({
      ...sampleNote,
      title: "Catatan Diperbarui",
    });

    const request = new Request(
      `http://localhost/api/v1/notes/${noteId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Catatan Diperbarui",
          category: sampleNote.category,
          content: sampleNote.content,
        }),
      },
    );

    const response = await updateNote(request, context);

    expect(response.status).toBe(200);
    expect((await response.json()).data.title).toBe(
      "Catatan Diperbarui",
    );

    expect(mocks.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: noteId,
          userId: session.userId,
        },
        data: expect.objectContaining({
          signature: null,
          signatureAlgorithm: null,
          signingKeyId: null,
        }),
      }),
    );
  });

  it("DELETE /api/v1/notes/{id} - menghapus catatan milik pengguna", async () => {
    mocks.deleteMany.mockResolvedValue({ count: 1 });

    const response = await deleteNote(
      new Request(`http://localhost/api/v1/notes/${noteId}`, {
        method: "DELETE",
      }),
      context,
    );

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");

    expect(mocks.deleteMany).toHaveBeenCalledWith({
      where: {
        id: noteId,
        userId: session.userId,
      },
    });
  });
});

describe("SecretNote API v1 - Security and Error Handling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.readCurrentUserSession.mockResolvedValue(session);
  });

  it("menolak request tanpa autentikasi dengan status 401", async () => {
    mocks.readCurrentUserSession.mockResolvedValue(null);

    const response = await getNotes(
      new Request("http://localhost/api/v1/notes"),
    );

    expect(response.status).toBe(401);
    expect(response.headers.get("Content-Type")).toContain(
      "application/problem+json",
    );
  });

  it("menolak akses ke catatan yang bukan milik pengguna dengan status 404", async () => {
    mocks.findFirst.mockResolvedValue(null);

    const response = await getNote(
      new Request(
        `http://localhost/api/v1/notes/${foreignNoteId}`,
      ),
      foreignContext,
    );

    expect(response.status).toBe(404);
    expect((await response.json()).title).toBe("Not Found");

    expect(mocks.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: foreignNoteId,
          userId: session.userId,
        },
      }),
    );
  });

  it("menolak PATCH pada catatan milik pengguna lain dengan status 404", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });

    const request = new Request(
      `http://localhost/api/v1/notes/${foreignNoteId}`,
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
          id: foreignNoteId,
          userId: session.userId,
        },
      }),
    );
  });

  it("menolak DELETE pada catatan milik pengguna lain dengan status 404", async () => {
    mocks.deleteMany.mockResolvedValue({ count: 0 });

    const response = await deleteNote(
      new Request(
        `http://localhost/api/v1/notes/${foreignNoteId}`,
        { method: "DELETE" },
      ),
      foreignContext,
    );

    expect(response.status).toBe(404);

    expect(mocks.deleteMany).toHaveBeenCalledWith({
      where: {
        id: foreignNoteId,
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

    try {
      const { GET } = await import(
        "@/app/api/v1/references/route"
      );

      const response = await GET(
        new Request(
          "http://localhost/api/v1/references?query=kriptografi",
        ),
      );

      const body = await response.json();

      expect(response.status).toBe(200);
      expect(body.meta.total).toBe(1);
      expect(body.data[0].title).toBe("Kriptografi");
      expect(body.data[0].source).toBe("Wikipedia");
      expect(fetchMock).toHaveBeenCalledOnce();

      expect(mocks.authenticateApiRequest).toHaveBeenCalledWith(
        "/api/v1/references",
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("menolak kata kunci kosong dengan status 422", async () => {
    const { GET } = await import(
      "@/app/api/v1/references/route"
    );

    const response = await GET(
      new Request(
        "http://localhost/api/v1/references?query=",
      ),
    );

    expect(response.status).toBe(422);
  });

  it("mengembalikan status 503 ketika Wikipedia tidak tersedia", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(
        new Error("Network unavailable"),
      ),
    );

    try {
      const { GET } = await import(
        "@/app/api/v1/references/route"
      );

      const response = await GET(
        new Request(
          "http://localhost/api/v1/references?query=kriptografi",
        ),
      );

      expect(response.status).toBe(503);

      expect(response.headers.get("Content-Type")).toContain(
        "application/problem+json",
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
