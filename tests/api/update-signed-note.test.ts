import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  lock: vi.fn(),
  findActiveKey: vi.fn(),
  findNote: vi.fn(),
  updateNote: vi.fn(),
  loadKey: vi.fn(),
  decryptNote: vi.fn(),
}));

vi.mock("@/lib/app-prisma", () => ({
  appPrisma: {
    $transaction: mocks.transaction,
  },
}));

vi.mock("@/lib/key-manager", () => ({
  loadKey: mocks.loadKey,
}));

vi.mock("@/lib/crypto", () => ({
  decryptNote: mocks.decryptNote,
  encryptNote: vi.fn(),
}));

import {
  generateSigningKeyPair,
  signNotePayload,
  verifyNoteSignature,
} from "@/lib/digital-signature";

import { updateSignedNote } from "@/lib/user-signing-keys";

describe("updateSignedNote - digital signature", () => {
  const userId = "test-user-001";
  const noteId = "test-note-001";

  const keyPair = generateSigningKeyPair();

  const signingKey = {
    id: "test-key-001",
    userId,
    version: 1,
    algorithm: "Ed25519",
    publicKey: keyPair.publicKey,
    encryptedPrivateKey: JSON.stringify({
      version: 1,
      algorithm: "aes-256-gcm",
      nonce: "AA==",
      ciphertext: "AA==",
      tag: "AA==",
      aad: "",
    }),
    status: "ACTIVE",
  };

  const tx = {
    $queryRaw: mocks.lock,
    userKey: {
      findFirst: mocks.findActiveKey,
    },
    note: {
      findFirst: mocks.findNote,
      updateMany: mocks.updateNote,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();

    mocks.transaction.mockImplementation(
      async (callback: (transaction: typeof tx) => unknown) =>
        callback(tx),
    );

    mocks.lock.mockResolvedValue([]);
    mocks.findActiveKey.mockResolvedValue(signingKey);
    mocks.findNote.mockResolvedValue({ id: noteId });
    mocks.updateNote.mockResolvedValue({ count: 1 });

    mocks.loadKey.mockResolvedValue(Buffer.alloc(32));
    mocks.decryptNote.mockResolvedValue(keyPair.privateKey);
  });

  it("berhasil memperbarui catatan dan membuat signature baru yang valid", async () => {
    const oldPayload = {
      noteId,
      userId,
      title: "Judul Lama",
      category: "Personal",
      content: "Isi lama.",
    };

    const oldSignature = signNotePayload(
      oldPayload,
      keyPair.privateKey,
    );

    const newNote = {
      title: "Judul Baru",
      category: "Akademik",
      content: "Isi catatan setelah diperbarui.",
    };

    await updateSignedNote(userId, noteId, newNote);

    expect(mocks.lock).toHaveBeenCalled();
    expect(mocks.findActiveKey).toHaveBeenCalled();

    expect(mocks.findNote).toHaveBeenCalledWith({
      where: { id: noteId, userId },
      select: { id: true },
    });

    expect(mocks.updateNote).toHaveBeenCalledTimes(1);

    const savedData = mocks.updateNote.mock.calls[0][0].data;

    expect(savedData.title).toBe(newNote.title);
    expect(savedData.category).toBe(newNote.category);
    expect(savedData.content).toBe(newNote.content);
    expect(savedData.signingKeyId).toBe(signingKey.id);
    expect(savedData.signatureAlgorithm).toBe("Ed25519");

    const newPayload = {
      noteId,
      userId,
      ...newNote,
    };

    expect(savedData.signature).not.toBe(oldSignature);

    expect(
      verifyNoteSignature(
        newPayload,
        savedData.signature,
        keyPair.publicKey,
      ),
    ).toBe(true);

    expect(
      verifyNoteSignature(
        newPayload,
        oldSignature,
        keyPair.publicKey,
      ),
    ).toBe(false);
  });

  it("menolak update jika catatan bukan milik pengguna atau tidak ditemukan", async () => {
    mocks.findNote.mockResolvedValue(null);

    await expect(
      updateSignedNote(userId, noteId, {
        title: "Judul Baru",
        category: "Personal",
        content: "Isi baru.",
      }),
    ).rejects.toThrow(
      "Catatan tidak ditemukan atau tidak dapat diakses.",
    );

    expect(mocks.updateNote).not.toHaveBeenCalled();
  });

  it("menolak penyimpanan jika update database tidak menemukan catatan", async () => {
    mocks.updateNote.mockResolvedValue({ count: 0 });

    await expect(
      updateSignedNote(userId, noteId, {
        title: "Judul Baru",
        category: "Personal",
        content: "Isi baru.",
      }),
    ).rejects.toThrow("Catatan gagal diperbarui.");
  });
});
