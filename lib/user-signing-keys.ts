
import { randomUUID } from "node:crypto";

import { appPrisma } from "@/lib/app-prisma";
import {
  decryptNote,
  encryptNote,
  type EncryptedNote,
} from "@/lib/crypto";
import {
  generateSigningKeyPair,
  signNotePayload,
  type NoteSignaturePayload,
} from "@/lib/digital-signature";
import { loadKey } from "@/lib/key-manager";

const SIGNATURE_ALGORITHM = "Ed25519";

function parseEncryptedPrivateKey(value: string): EncryptedNote {
  let parsed: unknown;

  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error("Data private key terenkripsi bukan JSON yang valid.");
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("version" in parsed) ||
    !("algorithm" in parsed) ||
    !("nonce" in parsed) ||
    !("ciphertext" in parsed) ||
    !("tag" in parsed) ||
    !("aad" in parsed)
  ) {
    throw new Error("Data private key terenkripsi tidak valid.");
  }

  const data = parsed as Record<string, unknown>;

  if (
    data.version !== 1 ||
    data.algorithm !== "aes-256-gcm" ||
    typeof data.nonce !== "string" ||
    typeof data.ciphertext !== "string" ||
    typeof data.tag !== "string" ||
    typeof data.aad !== "string"
  ) {
    throw new Error("Format private key terenkripsi tidak valid.");
  }

  return data as unknown as EncryptedNote;
}

/**
 * Lock khusus per user.
 * Digunakan bersama oleh proses pembuatan, signing,
 * rotasi, dan revokasi signing key.
 *
 * CTE MATERIALIZED memastikan advisory lock dieksekusi.
 * Hasil query berupa integer agar dapat dibaca Prisma.
 */
async function lockUserKeys(
  tx: Parameters<Parameters<typeof appPrisma.$transaction>[0]>[0],
  userId: string,
): Promise<void> {
  await tx.$queryRaw`
    WITH lock_result AS MATERIALIZED (
      SELECT pg_advisory_xact_lock(hashtext(${userId}))
    )
    SELECT 1 AS locked
    FROM lock_result
  `;
}

/**
 * Membuat pasangan kunci Ed25519 baru.
 * Private key disimpan dalam bentuk terenkripsi AES-256-GCM.
 */
async function createSigningKey(
  tx: Parameters<Parameters<typeof appPrisma.$transaction>[0]>[0],
  userId: string,
  version: number,
) {
  const keyPair = generateSigningKeyPair();
  const masterKey = await loadKey();

  const encryptedPrivateKey = encryptNote(
    keyPair.privateKey,
    masterKey,
  );

  return tx.userKey.create({
    data: {
      userId,
      version,
      algorithm: SIGNATURE_ALGORITHM,
      publicKey: keyPair.publicKey,
      encryptedPrivateKey: JSON.stringify(encryptedPrivateKey),
      status: "ACTIVE",
    },
  });
}

/**
 * Mengambil active signing key.
 * Jika belum tersedia, sistem membuat kunci baru.
 */
export async function getOrCreateActiveSigningKey(userId: string) {
  if (!userId) {
    throw new Error("User ID tidak valid.");
  }

  return appPrisma.$transaction(async (tx) => {
    await lockUserKeys(tx, userId);

    const existingKey = await tx.userKey.findFirst({
      where: {
        userId,
        status: "ACTIVE",
        algorithm: SIGNATURE_ALGORITHM,
      },
      orderBy: {
        version: "desc",
      },
    });

    if (existingKey) {
      return existingKey;
    }

    const latestKey = await tx.userKey.findFirst({
      where: { userId },
      orderBy: { version: "desc" },
      select: { version: true },
    });

    return createSigningKey(
      tx,
      userId,
      (latestKey?.version ?? 0) + 1,
    );
  });
}

/**
 * Rotasi signing key:
 * - Seluruh Ed25519 key berstatus ACTIVE menjadi RETIRED.
 * - Sistem membuat pasangan kunci Ed25519 baru.
 * - Public key lama tetap disimpan untuk verifikasi historis.
 */
export async function rotateSigningKey(userId: string) {
  if (!userId) {
    throw new Error("User ID tidak valid.");
  }

  return appPrisma.$transaction(async (tx) => {
    await lockUserKeys(tx, userId);

    const latestKey = await tx.userKey.findFirst({
      where: { userId },
      orderBy: { version: "desc" },
      select: { version: true },
    });

    await tx.userKey.updateMany({
      where: {
        userId,
        status: "ACTIVE",
        algorithm: SIGNATURE_ALGORITHM,
      },
      data: {
        status: "RETIRED",
      },
    });

    return createSigningKey(
      tx,
      userId,
      (latestKey?.version ?? 0) + 1,
    );
  });
}

/**
 * Revokasi signing key milik pengguna.
 * Kunci yang dicabut tidak dapat digunakan untuk signing baru.
 * Public key tetap disimpan untuk pemeriksaan riwayat.
 */
export async function revokeSigningKey(
  userId: string,
  keyId: string,
) {
  if (!userId || !keyId) {
    throw new Error("User ID atau Key ID tidak valid.");
  }

  return appPrisma.$transaction(async (tx) => {
    await lockUserKeys(tx, userId);

    const key = await tx.userKey.findFirst({
      where: {
        id: keyId,
        userId,
      },
    });

    if (!key) {
      throw new Error("Signing key tidak ditemukan.");
    }

    if (key.status === "REVOKED") {
      throw new Error("Signing key sudah dicabut.");
    }

    return tx.userKey.update({
      where: { id: key.id },
      data: {
        status: "REVOKED",
        revokedAt: new Date(),
      },
    });
  });
}

/**
 * Membuka private key untuk proses penandatanganan.
 * Private key didekripsi hanya ketika dibutuhkan.
 */
export async function getSigningPrivateKey(
  encryptedPrivateKey: string,
): Promise<string> {
  const masterKey = await loadKey();
  const encryptedData = parseEncryptedPrivateKey(encryptedPrivateKey);

  return decryptNote(encryptedData, masterKey);
}

/**
 * Membuat dan menandatangani catatan dalam satu transaksi.
 *
 * Pengambilan active key, signing, dan penyimpanan catatan
 * dilindungi advisory lock yang sama dengan rotasi dan revokasi.
 */
export async function createSignedNote(
  userId: string,
  noteData: Omit<NoteSignaturePayload, "noteId" | "userId">,
) {
  if (!userId) {
    throw new Error("User ID tidak valid.");
  }

  return appPrisma.$transaction(async (tx) => {
    await lockUserKeys(tx, userId);

    let signingKey = await tx.userKey.findFirst({
      where: {
        userId,
        status: "ACTIVE",
        algorithm: SIGNATURE_ALGORITHM,
      },
      orderBy: {
        version: "desc",
      },
    });

    if (!signingKey) {
      const latestKey = await tx.userKey.findFirst({
        where: { userId },
        orderBy: { version: "desc" },
        select: { version: true },
      });

      signingKey = await createSigningKey(
        tx,
        userId,
        (latestKey?.version ?? 0) + 1,
      );
    }

    const privateKey = await getSigningPrivateKey(
      signingKey.encryptedPrivateKey,
    );

    const noteId = randomUUID();

    const payload: NoteSignaturePayload = {
      noteId,
      userId,
      title: noteData.title,
      category: noteData.category,
      content: noteData.content,
    };

    const signature = signNotePayload(payload, privateKey);

    return tx.note.create({
      data: {
        id: noteId,
        title: payload.title,
        category: payload.category,
        content: payload.content,
        userId,
        signature,
        signatureAlgorithm: SIGNATURE_ALGORITHM,
        signingKeyId: signingKey.id,
      },
    });
  });
}


/**
 * Memperbarui catatan sekaligus membuat digital signature baru.
 *
 * Update data, signing key, dan signature dilakukan dalam satu
 * transaksi agar tidak ada catatan yang tersimpan dengan signature lama.
 */
export async function updateSignedNote(
  userId: string,
  noteId: string,
  noteData: Omit<NoteSignaturePayload, "noteId" | "userId">,
) {
  if (!userId || !noteId) {
    throw new Error("User ID atau Note ID tidak valid.");
  }

  return appPrisma.$transaction(async (tx) => {
    await lockUserKeys(tx, userId);

    // Pastikan catatan dimiliki oleh pengguna yang sedang login.
    const existingNote = await tx.note.findFirst({
      where: {
        id: noteId,
        userId,
      },
      select: {
        id: true,
      },
    });

    if (!existingNote) {
      throw new Error("Catatan tidak ditemukan atau tidak dapat diakses.");
    }

    // Ambil signing key aktif.
    let signingKey = await tx.userKey.findFirst({
      where: {
        userId,
        status: "ACTIVE",
        algorithm: SIGNATURE_ALGORITHM,
      },
      orderBy: {
        version: "desc",
      },
    });

    // Buat key baru jika belum tersedia.
    if (!signingKey) {
      const latestKey = await tx.userKey.findFirst({
        where: { userId },
        orderBy: { version: "desc" },
        select: { version: true },
      });

      signingKey = await createSigningKey(
        tx,
        userId,
        (latestKey?.version ?? 0) + 1,
      );
    }

    // Dekripsi private key hanya ketika diperlukan.
    const privateKey = await getSigningPrivateKey(
      signingKey.encryptedPrivateKey,
    );

    // Bentuk payload terbaru menggunakan ID catatan yang sama.
    const payload: NoteSignaturePayload = {
      noteId,
      userId,
      title: noteData.title,
      category: noteData.category,
      content: noteData.content,
    };

    // Buat signature baru.
    const signature = signNotePayload(payload, privateKey);

    // Simpan perubahan dan signature secara atomik.
    const result = await tx.note.updateMany({
      where: {
        id: noteId,
        userId,
      },
      data: {
        title: payload.title,
        category: payload.category,
        content: payload.content,
        signature,
        signatureAlgorithm: SIGNATURE_ALGORITHM,
        signingKeyId: signingKey.id,
      },
    });

    if (result.count === 0) {
      throw new Error("Catatan gagal diperbarui.");
    }

    return result;
  });
}
