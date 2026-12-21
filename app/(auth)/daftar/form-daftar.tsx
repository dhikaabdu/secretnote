"use client";

import { useActionState } from "react";

import { daftar, type StateAksiAuth } from "../actions";

const stateAwal: StateAksiAuth = { error: "" };

export default function FormDaftar() {
  const [state, formAction, pending] = useActionState(daftar, stateAwal);

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="name" className="block text-sm font-medium">Nama</label>
        <input id="name" name="name" required className="mt-1 w-full rounded border px-3 py-2" />
      </div>
      <div>
        <label htmlFor="email" className="block text-sm font-medium">Email</label>
        <input id="email" name="email" type="email" required className="mt-1 w-full rounded border px-3 py-2" />
      </div>
      <div>
        <label htmlFor="password" className="block text-sm font-medium">Kata sandi</label>
        <input id="password" name="password" type="password" required className="mt-1 w-full rounded border px-3 py-2" />
      </div>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button type="submit" disabled={pending} className="rounded bg-indigo-700 px-4 py-2 text-white">
        {pending ? "Mendaftar..." : "Daftar"}
      </button>
    </form>
  );
}
