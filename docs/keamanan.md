# Matriks Akses Modul 10

| Resource:Aksi | Tamu | PENGGUNA | ADMIN |
|---|---|---|---|
| `item:buat` | Tidak | Ya | Ya |
| `item:kelola-semua` | Tidak | Tidak | Ya |
| `pengguna:lihat` | Tidak | Tidak | Ya |
| `pengguna:ubah-peran` | Tidak | Tidak | Ya |

Aturan kepemilikan `Item.pemilikId`, penolakan 401/403/404, dan pembatasan
object-level menggunakan cakupan kepemilikan didokumentasikan pada
`docs/praktikum/modul-10.md`.
