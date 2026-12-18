"use client";

import { useActionState } from "react";

import { buatItem, type StateItem } from "./actions";

const stateAwal: StateItem = { error: "" };

export default function FormTambahItem() {
  const [state, formAction, pending] = useActionState(buatItem, stateAwal);

  return (
    <form action={formAction} className="space-y-3 rounded border p-4">
      <input name="judul" required placeholder="Judul" className="w-full rounded border px-3 py-2" />
      <select name="kategori" required className="w-full rounded border px-3 py-2">
        <option value="energi">Energi</option>
        <option value="lingkungan">Lingkungan</option>
        <option value="kampus">Kampus</option>
      </select>
      <textarea name="deskripsi" required placeholder="Deskripsi" className="w-full rounded border px-3 py-2" />
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button type="submit" disabled={pending} className="rounded bg-indigo-700 px-4 py-2 text-white">
        Tambah item
      </button>
    </form>
  );
}
