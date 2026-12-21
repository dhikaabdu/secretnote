
"use server";

import { requireUserSession } from "@/lib/auth/user-session";
import { validateNoteFormData } from "@/lib/note-validation";
import { createSignedNote } from "@/lib/user-signing-keys";
import type { NoteFormState } from "@/lib/skema";

export async function validateNewNote(
  _previousState: NoteFormState,
  formData: FormData,
): Promise<NoteFormState> {
  const session = await requireUserSession();

  const validation = validateNoteFormData(formData);

  if (validation.status === "error") {
    return validation;
  }

  try {
    await createSignedNote(session.userId, {
      title: validation.values.title,
      category: validation.values.category,
      content: validation.values.content,
    });

    return {
      status: "validated",
      message: "Catatan berhasil disimpan dan ditandatangani secara digital.",
      errors: {},
      values: {
        title: "",
        category: "Personal",
        content: "",
      },
    };
  } catch (error) {
    console.error("Gagal menyimpan catatan:", error);

    return {
      status: "error",
      message: "Catatan gagal disimpan. Silakan coba kembali.",
      errors: {},
      values: validation.values,
    };
  }
}
