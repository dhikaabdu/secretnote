# Bukti Uji Modul 9 — Bagian 1

Perintah untuk kedua skenario: `curl.exe -i http://localhost:3000/api/v1/cuaca`

## Cuaca tersedia

```http
HTTP/1.1 200 OK
cache-control: no-store
content-type: application/json

{"suhuC":26.3,"waktu":"2026-12-11T00:00"}
```

## Host layanan tidak valid

Konfigurasi sementara: `CUACA_API_URL=https://api.open-meteo.invalid/v1/forecast`

```http
HTTP/1.1 503 Service Unavailable
cache-control: private, no-store
content-type: application/problem+json

{"type":"about:blank","title":"Service Unavailable","status":503,"detail":"Layanan cuaca belum dapat dihubungi. Coba lagi beberapa saat.","instance":"/api/v1/cuaca"}
```

Log server aktual: `cuaca: gagal TypeError`

URL cuaca resmi dipulihkan setelah uji dan respons `200 OK` diverifikasi kembali.

## Bukti Uji Vitest — Bagian 4 (11 Desember 2026)

Cakupan tes mencakup endpoint Item yang terdokumentasi. Koleksi `/api/v1/item`
tidak diuji karena route dan kontraknya tidak ada di `docs/openapi.yaml`.

Perintah: `npm run test:run`

Keluaran aktual:

```text
> secretnote@0.1.0 test:run
> vitest run

The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.

 RUN  v5.1.2 D:/KULIAH SEMESTER 5/SECRETNOTE/secretnote

 Test Files  1 passed (1)
      Tests  9 passed (9)
   Start at  01:01:25
   Duration  990ms (tests 54%, import 34%, transform 11%, worker 1%)
```

Pemisahan database diverifikasi: jumlah baris Item di database pengembangan
`secretnote` adalah 3 sebelum dan 3 sesudah tes. Guard pada tes juga memastikan
operasi cleanup hanya berjalan jika `DATABASE_URL` menunjuk ke `produk_test`.

## Bukti Uji Mutasi POST — Bagian 5 (11 Desember 2026)

Status handler POST `/api/v1/notes` diubah sementara dari 422 menjadi 400.
Keluaran aktual yang membuktikan tes mendeteksi mutasi:

```text
> npm run test:run
> vitest run

❯ tests/api/note-post.test.ts (1 test | 1 failed)
  × field wajib kosong menghasilkan 422 sesuai OpenAPI

AssertionError: expected 400 to be 422 // Object.is equality

 Test Files  1 failed | 3 passed (4)
      Tests  1 failed | 15 passed (16)
```

Setelah bukti diambil, status handler dikembalikan ke 422 sesuai OpenAPI.

## Verifikasi Akhir Bagian 5

Keluaran aktual setelah status 422 dipulihkan:

```text
> npm run test:run
> vitest run

The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.

 RUN  v5.1.2 D:/KULIAH SEMESTER 5/SECRETNOTE/secretnote

 Test Files  4 passed (4)
      Tests  16 passed (16)
   Start at  01:06:04
   Duration  2.25s (import 60%, tests 31%, transform 6%, worker 2%, environment 1%)
```

`npx tsc --noEmit`, `npm run lint`, dan `npx @redocly/cli lint docs/openapi.yaml`
berhasil. Redocly melaporkan tiga warning informatif (license, server localhost,
dan respons 4XX pada endpoint cuaca); kontrak valid dan tidak ada error.
