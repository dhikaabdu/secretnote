"use client";

import { useActionState } from "react";

import { hapusItem, type StateItem } from "./actions";

const stateAwal: StateItem = { error: "" };

export default function FormHapusItem({ id }: { id: number }) {
  const [state, formAction, pending] = useActionState(hapusItem, stateAwal);

  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="rounded border border-red-300 px-3 py-1 text-sm text-red-700"
      >
        Hapus
      </button>
      {state.error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
