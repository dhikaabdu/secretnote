import "server-only";

export type NamaKejadian =
  | "akses_ditolak"
  | (string & {});

export function catatKejadian(
  nama: NamaKejadian,
  metadata: Record<string, unknown>,
) {
  console.info("[kejadian]", JSON.stringify({ nama, ...metadata }));
}
