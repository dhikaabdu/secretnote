
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  encryptNote,
  decryptNote,
} from "../lib/crypto.ts";
import {
  saveKey,
  loadKey,
} from "../lib/key-manager.ts";
import {
  generateSigningKeyPair,
  signNotePayload,
  verifyNoteSignature,
  type NoteSignaturePayload,
} from "../lib/digital-signature.ts";

test("Integrasi Ed25519: private key terenkripsi dapat digunakan untuk signing dan verification", async () => {
  const directory = await mkdtemp(
    join(tmpdir(), "secretnote-signature-"),
  );

  const previousKeyPath = process.env.SECRETNOTE_KEY_PATH;

  process.env.SECRETNOTE_KEY_PATH = join(
    directory,
    "secret-note.key",
  );

  try {
    // 1. Membuat master key sementara untuk pengujian.
    await saveKey();
    const masterKey = await loadKey();

    // 2. Membuat pasangan kunci Ed25519.
    const keyPair = generateSigningKeyPair();

    // 3. Mengenkripsi private key menggunakan AES-256-GCM.
    const encryptedPrivateKey = encryptNote(
      keyPair.privateKey,
      masterKey,
    );

    const storedPrivateKey = JSON.stringify(encryptedPrivateKey);

    assert.ok(storedPrivateKey.length > 0);
    assert.equal(
      storedPrivateKey.includes("BEGIN PRIVATE KEY"),
      false,
    );

    // 4. Membuka kembali private key dari ciphertext.
    const restoredPrivateKey = decryptNote(
      JSON.parse(storedPrivateKey),
      masterKey,
    );

    assert.equal(restoredPrivateKey, keyPair.privateKey);

    // 5. Menyiapkan data catatan.
    const payload: NoteSignaturePayload = {
      noteId: "integration-note-001",
      userId: "integration-user-001",
      title: "Catatan Integrasi",
      category: "Personal",
      content: "Pengujian integrasi Ed25519 dan AES-256-GCM.",
    };

    // 6. Menandatangani catatan.
    const signature = signNotePayload(
      payload,
      restoredPrivateKey,
    );

    // 7. Memverifikasi tanda tangan dengan public key.
    assert.equal(
      verifyNoteSignature(
        payload,
        signature,
        keyPair.publicKey,
      ),
      true,
    );

    // 8. Pengujian negatif: perubahan isi catatan.
    const modifiedPayload = {
      ...payload,
      content: "Isi catatan telah dimodifikasi.",
    };

    assert.equal(
      verifyNoteSignature(
        modifiedPayload,
        signature,
        keyPair.publicKey,
      ),
      false,
    );
  } finally {
    await rm(directory, {
      recursive: true,
      force: true,
    });

    if (previousKeyPath === undefined) {
      delete process.env.SECRETNOTE_KEY_PATH;
    } else {
      process.env.SECRETNOTE_KEY_PATH = previousKeyPath;
    }
  }
});
