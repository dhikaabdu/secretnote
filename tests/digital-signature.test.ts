
import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";

import {
  generateSigningKeyPair,
  signNotePayload,
  verifyNoteSignature,
  type NoteSignaturePayload,
} from "../lib/digital-signature.ts";

function createPayload(): NoteSignaturePayload {
  return {
    noteId: "note-test-001",
    userId: "user-test-001",
    title: "Catatan Rahasia",
    category: "Personal",
    content: "Ini adalah isi catatan untuk pengujian digital signature.",
  };
}

test("Ed25519: berhasil membuat pasangan public key dan private key", () => {
  const keyPair = generateSigningKeyPair();

  assert.match(keyPair.publicKey, /BEGIN PUBLIC KEY/);
  assert.match(keyPair.privateKey, /BEGIN PRIVATE KEY/);
});

test("Ed25519: tanda tangan valid berhasil diverifikasi", () => {
  const keyPair = generateSigningKeyPair();
  const payload = createPayload();

  const signature = signNotePayload(payload, keyPair.privateKey);

  assert.equal(
    verifyNoteSignature(payload, signature, keyPair.publicKey),
    true,
  );
});

test("Ed25519: perubahan isi catatan membuat verifikasi gagal", () => {
  const keyPair = generateSigningKeyPair();
  const payload = createPayload();

  const signature = signNotePayload(payload, keyPair.privateKey);

  const modifiedPayload = {
    ...payload,
    content: "Isi catatan telah diubah.",
  };

  assert.equal(
    verifyNoteSignature(modifiedPayload, signature, keyPair.publicKey),
    false,
  );
});

test("Ed25519: tanda tangan dari pasangan kunci berbeda ditolak", () => {
  const firstKeyPair = generateSigningKeyPair();
  const secondKeyPair = generateSigningKeyPair();
  const payload = createPayload();

  const signature = signNotePayload(payload, firstKeyPair.privateKey);

  assert.equal(
    verifyNoteSignature(payload, signature, secondKeyPair.publicKey),
    false,
  );
});

test("Ed25519: tanda tangan dengan format tidak valid ditolak", () => {
  const keyPair = generateSigningKeyPair();
  const payload = createPayload();

  assert.equal(
    verifyNoteSignature(payload, "signature-tidak-valid", keyPair.publicKey),
    false,
  );
});

test("Ed25519: perubahan judul catatan membuat verifikasi gagal", () => {
  const keyPair = generateSigningKeyPair();
  const payload = createPayload();

  const signature = signNotePayload(payload, keyPair.privateKey);

  const modifiedPayload = {
    ...payload,
    title: "Judul telah diubah",
  };

  assert.equal(
    verifyNoteSignature(modifiedPayload, signature, keyPair.publicKey),
    false,
  );
});

test("Ed25519: private key dengan algoritma berbeda ditolak", () => {
  const rsaKeyPair = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });

  const rsaPrivateKey = rsaKeyPair.privateKey
    .export({ type: "pkcs8", format: "pem" })
    .toString();

  assert.throws(
    () => signNotePayload(createPayload(), rsaPrivateKey),
    /Algoritma private key harus Ed25519/,
  );
});


test("Ed25519: tanda tangan lama tetap valid setelah key rotation", () => {
  const oldKeyPair = generateSigningKeyPair();
  const newKeyPair = generateSigningKeyPair();
  const payload = createPayload();

  const oldSignature = signNotePayload(
    payload,
    oldKeyPair.privateKey,
  );

  // Setelah rotasi, kunci baru digunakan untuk signing berikutnya.
  const newSignature = signNotePayload(
    { ...payload, noteId: "note-test-002" },
    newKeyPair.privateKey,
  );

  // Public key lama tetap dapat memverifikasi catatan terdahulu.
  assert.equal(
    verifyNoteSignature(
      payload,
      oldSignature,
      oldKeyPair.publicKey,
    ),
    true,
  );

  // Kunci baru dapat memverifikasi tanda tangan baru.
  assert.equal(
    verifyNoteSignature(
      { ...payload, noteId: "note-test-002" },
      newSignature,
      newKeyPair.publicKey,
    ),
    true,
  );
});

test("Ed25519: tanda tangan dari kunci revoked tetap dapat diverifikasi secara kriptografis", () => {
  const revokedKeyPair = generateSigningKeyPair();
  const payload = createPayload();

  const signature = signNotePayload(
    payload,
    revokedKeyPair.privateKey,
  );

  // Verifikasi matematis tetap valid menggunakan public key historis.
  assert.equal(
    verifyNoteSignature(
      payload,
      signature,
      revokedKeyPair.publicKey,
    ),
    true,
  );

  // Kunci revoked tidak boleh digunakan sebagai kunci aktif.
  // Pemeriksaan status ini nantinya dilakukan oleh key management.
});
