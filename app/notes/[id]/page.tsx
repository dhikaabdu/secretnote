import { notFound } from "next/navigation";
import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import DeleteNoteButton from "./delete-note-button";
import { requireUserSession } from "@/lib/auth/user-session";
import { appPrisma } from "@/lib/app-prisma";
import { verifyNoteSignature } from "@/lib/digital-signature";

export const instant = false;

type NoteDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function NoteDetailPage({
  params,
}: NoteDetailPageProps) {
  const session = await requireUserSession();
  const { id } = await params;

  const note = await appPrisma.note.findFirst({
    where: {
      id,
      userId: session.userId,
    },
    include: {
      signingKey: {
        select: {
          publicKey: true,
          algorithm: true,
          status: true,
          revokedAt: true,
        },
      },
    },
  });

  if (!note) {
    notFound();
  }

  let signatureValid = false;

  if (
    note.signature &&
    note.signatureAlgorithm === "Ed25519" &&
    note.signingKey &&
    note.signingKey.algorithm === "Ed25519"
  ) {
    signatureValid = verifyNoteSignature(
      {
        noteId: note.id,
        userId: note.userId,
        title: note.title,
        category: note.category,
        content: note.content,
      },
      note.signature,
      note.signingKey.publicKey,
    );
  }

  const keyRevoked = note.signingKey?.status === "REVOKED";

  return (
    <>
      <AppHeader showLogout />

      <main className="mx-auto max-w-3xl p-6">
        <Link
          href="/notes"
          className="mb-6 inline-block text-sm font-semibold text-indigo-600 hover:underline"
        >
          ← Kembali ke daftar catatan
        </Link>

        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-indigo-600">
            {note.category ?? "Lainnya"}
          </p>

          <h1 className="mt-3 text-2xl font-bold text-slate-900">
            {note.title}
          </h1>

          <p className="mt-2 text-xs text-slate-500">
            Terakhir diperbarui:{" "}
            {note.updatedAt.toLocaleString("id-ID")}
          </p>

          <div className="mt-6 whitespace-pre-wrap break-words text-slate-700">
            {note.content}
          </div>

          <div className="mt-8 flex flex-wrap gap-3 border-t border-slate-200 pt-5">
            <Link
              href={`/notes/${note.id}/edit`}
              className="rounded-xl bg-indigo-700 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-800"
            >
              Edit Catatan
            </Link>

            <DeleteNoteButton noteId={note.id} />
          </div>

          <div className="mt-8 border-t border-slate-200 pt-5">
            <h2 className="text-sm font-semibold text-slate-900">
              Verifikasi Digital Signature
            </h2>

            {!note.signature || !note.signingKey ? (
              <p className="mt-2 text-sm text-slate-500">
                Catatan ini belum memiliki tanda tangan digital.
              </p>
            ) : !signatureValid ? (
              <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700">
                Signature Invalid — integritas catatan tidak dapat
                diverifikasi.
              </p>
            ) : keyRevoked ? (
              <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm font-medium text-amber-800">
                Signature Valid secara kriptografis, tetapi kunci
                penandatangan telah dicabut. Status kepercayaan
                tanda tangan perlu ditinjau.
              </p>
            ) : (
              <p className="mt-2 rounded-lg bg-green-50 p-3 text-sm font-medium text-green-700">
                Signature Valid — integritas catatan berhasil
                diverifikasi menggunakan public key Ed25519.
              </p>
            )}

            {note.signatureAlgorithm && (
              <p className="mt-3 text-xs text-slate-500">
                Algoritma: {note.signatureAlgorithm}
              </p>
            )}

            {note.signingKey && (
              <p className="mt-1 text-xs text-slate-500">
                Status kunci: {note.signingKey.status}
              </p>
            )}
          </div>
        </article>
      </main>
    </>
  );
}
