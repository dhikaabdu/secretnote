
import {
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  sign,
  verify,
} from "node:crypto";

export interface SigningKeyPair {
  publicKey: string;
  privateKey: string;
}

export interface NoteSignaturePayload {
  noteId: string;
  userId: string;
  title: string;
  category: string | null;
  content: string;
}

const SIGNATURE_ALGORITHM = "Ed25519";
const PAYLOAD_VERSION = "SecretNote:Ed25519:v1";

function validatePayload(payload: NoteSignaturePayload): void {
  if (
    !payload ||
    typeof payload.noteId !== "string" ||
    typeof payload.userId !== "string" ||
    typeof payload.title !== "string" ||
    (payload.category !== null &&
      typeof payload.category !== "string") ||
    typeof payload.content !== "string"
  ) {
    throw new Error("Data catatan untuk tanda tangan tidak valid.");
  }
}

/**
 * Membuat pasangan kunci Ed25519.
 * Public key menggunakan format SPKI PEM.
 * Private key menggunakan format PKCS8 PEM.
 */
export function generateSigningKeyPair(): SigningKeyPair {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");

  return {
    publicKey: publicKey.export({
      type: "spki",
      format: "pem",
    }).toString(),

    privateKey: privateKey.export({
      type: "pkcs8",
      format: "pem",
    }).toString(),
  };
}

/**
 * Membentuk representasi data yang konsisten untuk ditandatangani.
 * Urutan field dibuat tetap agar proses verifikasi menghasilkan data identik.
 */
function canonicalizePayload(payload: NoteSignaturePayload): Buffer {
  validatePayload(payload);

  const canonicalData = JSON.stringify([
    PAYLOAD_VERSION,
    payload.noteId,
    payload.userId,
    payload.title,
    payload.category,
    payload.content,
  ]);

  return Buffer.from(canonicalData, "utf8");
}

/**
 * Menandatangani data catatan menggunakan private key Ed25519.
 */
export function signNotePayload(
  payload: NoteSignaturePayload,
  privateKeyPem: string,
): string {
  if (
    typeof privateKeyPem !== "string" ||
    !privateKeyPem.includes("BEGIN PRIVATE KEY")
  ) {
    throw new Error("Format private key tidak valid.");
  }

  const data = canonicalizePayload(payload);
  const privateKey = createPrivateKey(privateKeyPem);

  if (privateKey.asymmetricKeyType !== "ed25519") {
    throw new Error("Algoritma private key harus Ed25519.");
  }

  const signature = sign(null, data, privateKey);

  return signature.toString("base64");
}

/**
 * Memverifikasi tanda tangan menggunakan public key Ed25519.
 * Mengembalikan false jika signature atau public key tidak valid.
 */
export function verifyNoteSignature(
  payload: NoteSignaturePayload,
  signatureBase64: string,
  publicKeyPem: string,
): boolean {
  try {
    if (
      typeof signatureBase64 !== "string" ||
      !/^[A-Za-z0-9+/]{86}==$/.test(signatureBase64) ||
      typeof publicKeyPem !== "string" ||
      !publicKeyPem.includes("BEGIN PUBLIC KEY")
    ) {
      return false;
    }

    const signature = Buffer.from(signatureBase64, "base64");

    if (
      signature.length !== 64 ||
      signature.toString("base64") !== signatureBase64
    ) {
      return false;
    }

    const publicKey = createPublicKey(publicKeyPem);

    if (publicKey.asymmetricKeyType !== "ed25519") {
      return false;
    }

    const data = canonicalizePayload(payload);

    return verify(null, data, publicKey, signature);
  } catch {
    return false;
  }
}

export const digitalSignatureAlgorithm = SIGNATURE_ALGORITHM;
