# Dokumen Teknis Modul 9 — Konsumsi Layanan dan Pengujian API

- Nama/NIM : Andhika Abdu Raafi Wicaksono 105224023
- Repositori : [dhikaabdu/secretnote](https://github.com/dhikaabdu/secretnote)
- Branch : `praktikum/modul-09`
- Riwayat implementasi : `6f4daab` (Modul 9), setelah `814849b` (Modul 8)

## 1. Layanan Eksternal

- **Layanan:** Open-Meteo Forecast API
- **Dokumentasi:** [https://open-meteo.com/en/docs](https://open-meteo.com/en/docs)
- **Endpoint:** `https://api.open-meteo.com/v1/forecast`
- **Lokasi default:** latitude `-6.23`, longitude `106.78`, timezone `Asia/Jakarta`.

Integrasi mengambil `current.time` dan `current.temperature_2m`, lalu memetakannya
menjadi `{ suhuC, waktu }`. Permintaan menggunakan parameter
`current=temperature_2m`, tanpa menyimpan respons (`cache: "no-store"`).

### Ketentuan pemakaian

Menurut [Terms & Privacy Open-Meteo](https://open-meteo.com/en/terms) (diakses
11 Desember 2026), API gratis hanya untuk penggunaan non-komersial; penggunaan
untuk materi pendidikan disebut sebagai contoh penggunaan yang memenuhi syarat.
Ketentuannya mencantumkan batas kurang dari 10.000 panggilan per hari, 5.000 per
jam, dan 600 per menit, serta lisensi data CC BY 4.0. Data disajikan tanpa
jaminan akurasi atau ketersediaan. Atribusi sumber ditampilkan di katalog sebagai
"sumber Open-Meteo".

### Konfigurasi dan penanganan respons

Nama environment variable yang digunakan/disediakan:

```text
DATABASE_URL=
CUACA_API_URL=
CUACA_API_KEY=
```

Isi aktual [.env.example](../../.env.example) hanya nama variabel dengan nilai
kosong. Kode membaca `CUACA_API_URL`, dengan endpoint Forecast API di atas
sebagai fallback. `CUACA_API_KEY` disediakan sebagai nama variabel contoh, tetapi
tidak digunakan oleh integrasi Open-Meteo ini.

Implementasi di [cuaca.ts](../../lib/eksternal/cuaca.ts):

- Batas waktu fetch: 3.000 ms melalui `AbortSignal.timeout(3000)`.
- Respons divalidasi dengan Zod: `current.time` harus string dan
  `current.temperature_2m` harus number.
- Status non-2xx, format respons tidak sesuai, dan exception/timeout dicatat ke
  log lalu menghasilkan `null`; helper tidak melempar error ke pemanggil.
- Route `GET /api/v1/cuaca` membalas `200` dengan `Cache-Control: no-store`.
  Jika helper menghasilkan `null`, route membalas `503` dengan
  `application/problem+json`.
- Katalog tetap tersedia saat cuaca gagal; kartu cuaca menampilkan pesan status
  bahwa data suhu belum tersedia.

### Hasil cURL aktual

Bukti berikut disimpan di [modul-09-bukti.md](../../notes/modul-09-bukti.md).

Cuaca tersedia:

```http
HTTP/1.1 200 OK
cache-control: no-store
content-type: application/json

{"suhuC":26.3,"waktu":"2026-12-11T00:00"}
```

Host sementara `.invalid`:

```http
HTTP/1.1 503 Service Unavailable
cache-control: private, no-store
content-type: application/problem+json

{"type":"about:blank","title":"Service Unavailable","status":503,"detail":"Layanan cuaca belum dapat dihubungi. Coba lagi beberapa saat.","instance":"/api/v1/cuaca"}
```

Log aktual untuk skenario `.invalid`: `cuaca: gagal TypeError`. URL layanan resmi
dipulihkan setelah uji.

## 2. Strategi Cache

Konfigurasi di [next.config.ts](../../next.config.ts):

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
```

Strategi data:

| Jenis data | Profil cache | Tag | Pembatalan |
|---|---|---|---|
| Daftar Item publik untuk katalog, melalui `daftarItemPublik()` | `cacheLife("hours")`; hasil query diurutkan menurut `id` | `item` | Setelah PATCH/DELETE Item sukses, Route Handler memanggil `revalidateTag("item", "max")` |
| Catatan milik pengguna pada API Notes | Tidak memakai cache bersama; respons memakai `Cache-Control: private, no-store` | Tidak ada | Tidak ada; data tetap terikat ke sesi/pemilik |
| Data cuaca | Fetch dan route `no-store`; tidak memakai `cacheLife` atau tag | Tidak ada | Tidak ada cache cuaca yang perlu dibatalkan |

Fungsi cache publik berada di [item.ts](../../lib/layanan/item.ts). Detail API
Item dan API Notes menggunakan header privat/no-store; cache katalog server
merupakan jalur data bersama yang terpisah. Kontrak dan route koleksi
`/api/v1/item` GET/POST tidak tersedia, sehingga tidak ada invalidasi POST Item
yang didokumentasikan.

Profil `hours` sesuai untuk katalog yang dapat berubah beberapa kali sehari,
bukan data real-time atau data personal. `revalidateTag("item", "max")` memakai
stale-while-revalidate: pembacaan setelah invalidasi dapat menyajikan data cache
lama sambil refresh berjalan. Next.js merekomendasikan profil `max` untuk data
seperti katalog; `{ expire: 0 }` mencegah penyajian stale dan membuat request
berikutnya menunggu revalidasi/cache miss. Karena invalidasi terjadi di Route
Handler, dipakai `revalidateTag`; `updateTag` bukan API untuk konteks ini.

Referensi versi Next.js proyek: dokumentasi lokal untuk
[cacheLife](https://nextjs.org/docs/app/api-reference/functions/cacheLife) dan
[revalidateTag](https://nextjs.org/docs/app/api-reference/functions/revalidateTag).

### Empat waktu pengamatan

Repositori dan catatan bukti tidak menyimpan empat nilai aktual dari teks
"Data diambil pukul". Isi dari pengamatan browser sendiri, jangan menebak:

| Pengamatan | Nilai yang harus dicatat |
|---|---|
| 1 | [ISI: waktu "Data diambil pukul" pengamatan 1, HH.MM.SS WIB] |
| 2 | [ISI: waktu "Data diambil pukul" pengamatan 2, HH.MM.SS WIB] |
| 3 | [ISI: waktu "Data diambil pukul" pengamatan 3, HH.MM.SS WIB] |
| 4 | [ISI: waktu "Data diambil pukul" pengamatan 4, HH.MM.SS WIB] |

## 3. Kondisi Antarmuka

Halaman katalog berada di `/catalog`:

| Kondisi | Implementasi | Tangkapan layar |
|---|---|---|
| Memuat | [loading.tsx](../../app/catalog/loading.tsx): skeleton katalog dengan `aria-busy="true"` dan teks screen-reader | [ISI: tautan/nama berkas tangkapan layar kondisi memuat] |
| Sebagian | [KartuCuaca.tsx](../../components/KartuCuaca.tsx): katalog tetap berfungsi, sedangkan kartu cuaca menampilkan pesan status saat cuaca tidak tersedia | [ISI: tautan/nama berkas tangkapan layar kondisi sebagian] |
| Galat | [error.tsx](../../app/catalog/error.tsx): error boundary dengan pesan pemulihan dan tombol "Coba lagi" | [ISI: tautan/nama berkas tangkapan layar kondisi galat] |

Kartu cuaca memiliki `Suspense` tersendiri pada [page.tsx](../../app/catalog/page.tsx),
sehingga kegagalan cuaca tidak menggagalkan render katalog. Ketiga tangkapan
layar khusus kondisi Modul 9 tidak ditemukan di repositori; berkas gambar yang
ada di `docs/evidance/` membahas kondisi lain.

## 4. Pengujian API

Expected di bawah mengikuti [docs/openapi.yaml](../openapi.yaml). Hasil otomasi
berasal dari suite Vitest terbaru; cuaca pada tes route ditirukan, bukan
permintaan layanan eksternal.

| Endpoint | Skenario | Status harapan | Hasil aktual |
|---|---|---:|---|
| `GET /api/v1/item/{id}` | ID ditemukan | 200 | Lulus |
| `GET /api/v1/item/{id}` | ID bukan bilangan positif | 400 | Lulus |
| `GET /api/v1/item/{id}` | ID tidak ditemukan | 404 | Lulus |
| `PATCH /api/v1/item/{id}` | PATCH valid | 200 | Lulus; `revalidateTag("item", "max")` dipanggil |
| `PATCH /api/v1/item/{id}` | Kategori tidak termasuk enum | 422 | Lulus; Problem Details dan tidak ada invalidasi |
| `DELETE /api/v1/item/{id}` | Hapus tanpa ulasan | 204 | Lulus; body kosong, invalidasi dipanggil, GET berikutnya 404 |
| `DELETE /api/v1/item/{id}` | ID tidak ditemukan | 404 | Lulus |
| `DELETE /api/v1/item/{id}` | Item masih memiliki ulasan | 409 | Lulus; tidak ada invalidasi |
| `GET /api/v1/item/{id}/ulasan` | Item ada / tidak ada | 200 / 404 | Lulus |
| `GET /api/v1/cuaca` | Helper ditirukan mengembalikan cuaca | 200 | Lulus; body sesuai tiruan dan `Cache-Control: no-store` |
| `GET /api/v1/cuaca` | Helper ditirukan mengembalikan `null` | 503 | Lulus; `application/problem+json` |
| `POST /api/v1/notes` | Field `title` dan `content` kosong | 422 | Lulus pada uji handler dengan sesi/repository tiruan |

Uji POST Item tidak dibuat: `/api/v1/item` tidak tercantum di OpenAPI dan tidak
memiliki route koleksi. OpenAPI mencatat POST Notes sukses sebagai `201` dengan
header `Location`; kasus sukses tersebut tidak termasuk suite Vitest Modul 9
yang dijalankan di bawah.

### Layanan cuaca dan total uji

`tests/eksternal/cuaca.test.ts` menguji empat perilaku helper: payload valid
menjadi `{ suhuC: 31.2, waktu: "2026-10-16T15:30" }` dan URL memuat
`current=temperature_2m`; status 503, format yang berubah, dan `TimeoutError`
masing-masing menghasilkan `null`. `tests/api/cuaca.test.ts` menambahkan dua
kasus route. Bersama sembilan tes Item dan satu tes POST Notes, totalnya 16.

Keluaran terbaru `npm run test:run`:

```text
> npm run test:run
> vitest run

 RUN  v5.1.2

 Test Files  4 passed (4)
      Tests  16 passed (16)
   Start at  01:13:58
   Duration  1.85s (import 57%, tests 34%, transform 6%, worker 2%, environment 1%)
```

Vitest juga mengeluarkan peringatan informatif bahwa Vite kini mendukung
resolusi path tsconfig secara bawaan; plugin `vite-tsconfig-paths` tetap dipakai
sesuai konfigurasi praktikum.

Keluaran terbaru `npx @redocly/cli lint docs/openapi.yaml`: dokumen tervalidasi
dan **valid, 0 error, 3 warning**. Warning yang dilaporkan adalah `info.license`
belum ada, URL server localhost untuk lingkungan lokal, serta operasi cuaca
tidak memiliki respons 4XX. Respons cuaca aktual yang didefinisikan adalah 200
dan 503, sehingga kontrak tidak ditambah status yang tidak didukung implementasi.

### Bukti manual, Postman, dan uji mutasi

Hasil manual API Item bertanggal 27 November 2026 mencatat 16 cURL dengan actual
status yang sesuai expected. Hasil Bruno mencatat enam assertion status lulus.
Lihat [manual-test-results.md](../api/manual-test-results.md) dan
[berkas koleksi Bruno](../api/bruno/).

File koleksi Postman tidak ditemukan di repositori:
[ISI: tautan koleksi Postman]

Bukti uji mutasi validasi POST juga tersimpan di
[modul-09-bukti.md](../../notes/modul-09-bukti.md). Status validasi field wajib
POST Notes diubah sementara dari 422 menjadi 400; tes bernama "field wajib
kosong" gagal dengan `expected 400 to be 422` (1 gagal, 15 lulus). Setelah status
dikembalikan ke 422 sesuai OpenAPI, suite kembali lulus 16/16. Perbandingan Git
memastikan `lib/api/note-api.ts` tidak memiliki sisa mutasi.

## 5. Keputusan Teknis

- **`cacheLife("hours")`:** daftar Item publik bukan data real-time dan profil
  Next.js ini ditujukan untuk data yang dapat berubah beberapa kali sehari.
  Profil eksplisit membuat masa cache dapat ditinjau di lokasi fungsi.
- **`revalidateTag("item", "max")`:** mempertahankan stale-while-revalidate
  setelah PATCH/DELETE agar pembacaan tidak harus menunggu refresh. `{ expire: 0
  }` memaksa cache miss/revalidasi blocking; itu tidak dipilih untuk pengalaman
  katalog. `revalidateTag` memakai dua argumen seperti API Next.js yang berlaku.
- **Tiruan uji:** `vi.mock("server-only", () => ({}))` mengizinkan modul server
  dipanggil dari runner Node; `vi.stubGlobal("fetch", vi.fn(fn))` mengganti
  `fetch` global untuk menguji respons, format salah, dan timeout tanpa jaringan.
  Tes route menggunakan `vi.mock("@/lib/eksternal/cuaca", ...)` agar menguji
  status/header route secara terpisah dari integrasi eksternal.
- **Database:** tes integrasi Item memeriksa nama database `produk_test` sebelum
  cleanup; jumlah baris Item pada database pengembangan `secretnote` tercatat 3
  sebelum dan 3 sesudah tes.

## 6. Kendala dan Penyelesaian

- **Koleksi Item:** route dan kontrak OpenAPI GET/POST `/api/v1/item` tidak ada.
  Tes tidak mengarang operasi tersebut; pengujian POST menggunakan endpoint
  Notes yang memang memiliki kontrak OpenAPI.
- **Vitest dan tes lama:** tes pada root `tests/*.test.ts` memakai `node:test`.
  Konfigurasi Vitest mempertahankan pola `include` yang diminta dan mengecualikan
  tes root agar dijalankan melalui runner masing-masing, bukan salah diasumsikan
  sebagai tes Vitest.
- **`server-only` di Vitest:** paket tersebut sengaja menolak impor di luar
  konteks server Next.js. Modul penandanya dimock hanya dalam tes cuaca.
- **OpenAPI lint:** Redocly keluar dengan status sukses namun memberi tiga
  warning yang tercatat di atas. Tidak ditambahkan license yang belum
  ditentukan, URL deployment yang tidak ada, atau respons status yang tidak
  didukung handler.
- **PR:** commit telah dipush ke `praktikum/modul-09`. `gh` tidak tersedia dan
  remote hanya memiliki `master`, bukan `main`; PR belum dibuat.
- Kendala pribadi saat mengerjakan:
  menguji ulang kode yang memakan waktu lama

## 7. Catatan Pemanfaatan AI

**Nama agent:** AI assistant menggunakan Copilot SDK di VS Code.

Ringkasan prompt pengguna per bagian:

1. **Persiapan Modul 9:** inspeksi stack dan API aktual, gunakan branch
   praktikum, siapkan database uji terpisah dan hindari rahasia.
2. **Bagian 1:** integrasikan Open-Meteo di server, gunakan Zod dan Problem
   Details, dokumentasikan OpenAPI, lalu buktikan respons 200/503 dengan cURL.
3. **Bagian 2:** aktifkan Cache Components, cache katalog Item dengan tag,
   lakukan invalidasi setelah mutasi, dan siapkan pengamatan cache.
4. **Bagian 3:** buat komponen cuaca, fallback Suspense, skeleton dan error
   boundary; uji kondisi memuat/sebagian/galat lalu pulihkan perubahan sementara.
5. **Bagian 4:** siapkan Vitest, uji endpoint Item yang benar-benar terdokumentasi,
   pastikan database hanya `produk_test`, dan simpan bukti.
6. **Bagian 5:** uji helper/route cuaca dengan tiruan, buktikan tes menangkap
   perubahan status validasi POST, pulihkan implementasi, jalankan pemeriksaan
   akhir, dan buat commit/push setelah memastikan berkas env tidak ikut.
7. **Dokumen ini:** rangkum bukti repo, dokumentasikan kekosongan data dengan
   placeholder, jalankan ulang Vitest dan Redocly, dan jangan commit sebelum
   pengguna melengkapi isian.

Perintah verifikasi utama dan hasil yang tercatat:

| Perintah | Hasil |
|---|---|
| `npm run test:run` | Terakhir dijalankan untuk dokumen ini: 16/16 lulus |
| `npx tsc --noEmit` | Lulus pada verifikasi Bagian 5 |
| `npm run lint` | Lulus pada verifikasi Bagian 5 |
| `npx @redocly/cli lint docs/openapi.yaml` | Terakhir dijalankan untuk dokumen ini: valid, 0 error, 3 warning |
| `git diff --check` | Lulus sebelum commit implementasi Modul 9 |

Verifikasi mencakup pemeriksaan kode, kontrak OpenAPI, cURL yang tercatat,
assertion respons, bukti mutasi sebelum/sesudah, serta pengecekan hitungan baris
database pengembangan sebelum dan sesudah suite.
