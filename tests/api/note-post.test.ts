import { describe, expect, it } from "vitest";
import {
  createNoteApiHandlers,
  type NoteApiRecord,
  type NoteApiRepository,
} from "@/lib/api/note-api";

const note: NoteApiRecord = {
  id: "c123456789012345678901236",
  title: "Catatan sintetis",
  content: "Isi sintetis.",
  category: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

const repository: NoteApiRepository = {
  async listForUser() {
    return { notes: [], total: 0 };
  },
  async createForUser() {
    return note;
  },
  async findOwned() {
    return note;
  },
  async updateOwned() {
    return note;
  },
  async deleteOwned() {
    return true;
  },
};

const api = createNoteApiHandlers({
  repository,
  async readSession() {
    return { userId: "c123456789012345678901234" };
  },
});

describe("POST /api/v1/notes", () => {
  it("field wajib kosong menghasilkan 422 sesuai OpenAPI", async () => {
    const response = await api.create(
      new Request("http://localhost/api/v1/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "", content: "" }),
      }),
    );

    expect(response.status).toBe(422);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
  });
});
