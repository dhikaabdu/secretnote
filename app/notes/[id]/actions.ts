
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { appPrisma } from "@/lib/app-prisma";
import { requireUserSession } from "@/lib/auth/user-session";
import { validateNoteFormData } from "@/lib/note-validation";
import { updateSignedNote } from "@/lib/user-signing-keys";
import type { NoteFormState } from "@/lib/skema";

export async function updateNote(
  noteId: string,
  _previousState: NoteFormState,
  formData: FormData,
): Promise<NoteFormState> {
  const session = await requireUserSession();

  const validation = validateNoteFormData(formData);

  if (validation.status === "error") {
    return validation;
  }

  try {
    await updateSignedNote(session.userId, noteId, {
      title: validation.values.title,
      category: validation.values.category,
      content: validation.values.content,
    });

    revalidatePath("/notes");
    revalidatePath(`/notes/${noteId}`);
    revalidatePath(`/notes/${noteId}/edit`);

    return {
      status: "validated",
      message:
        "Catatan berhasil diperbarui dan digital signature telah diperbarui.",
      errors: {},
      values: validation.values,
    };
  } catch (error) {
    console.error("Gagal memperbarui catatan:", error);

    return {
      status: "error",
      message: "Catatan gagal diperbarui. Silakan coba kembali.",
      errors: {},
      values: validation.values,
    };
  }
}

export async function deleteNote(noteId: string): Promise<void> {
  const session = await requireUserSession();

  const result = await appPrisma.note.deleteMany({
    where: {
      id: noteId,
      userId: session.userId,
    },
  });

  if (result.count === 0) {
    throw new Error("Catatan tidak ditemukan atau tidak dapat diakses.");
  }

  revalidatePath("/notes");
  redirect("/notes");
}
