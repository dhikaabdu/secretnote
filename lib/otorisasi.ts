export type Peran = "PENGGUNA" | "ADMIN";

export type Pengguna = {
  id: string;
  peran: Peran;
};

export type Izin =
  | "item:buat"
  | "item:kelola-semua"
  | "pengguna:lihat"
  | "pengguna:ubah-peran";

export const IZIN: Record<Izin, readonly Peran[]> = {
  "item:buat": ["PENGGUNA", "ADMIN"],
  "item:kelola-semua": ["ADMIN"],
  "pengguna:lihat": ["ADMIN"],
  "pengguna:ubah-peran": ["ADMIN"],
};

export function boleh(pengguna: Pengguna, izin: Izin): boolean {
  return IZIN[izin]?.includes(pengguna.peran) ?? false;
}

export function cakupanItem(
  pengguna: Pengguna,
): Record<string, never> | { pemilikId: string } {
  return boleh(pengguna, "item:kelola-semua")
    ? {}
    : { pemilikId: pengguna.id };
}
