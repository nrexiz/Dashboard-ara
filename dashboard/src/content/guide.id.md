## Mengundang bot

1. Klik **Undang bot** di bagian atas halaman.
2. Pilih server. Kamu perlu izin **Manage Server** di server itu.
3. Setujui izin yang diminta. Bot memakai izin ini untuk moderasi, mengelola role, dan mengirim pesan, jadi jangan dikurangi kalau kamu ingin semua fitur jalan.
4. Pastikan role bot berada di atas role yang akan dikelolanya (mute, temprole, reward level). Discord tidak mengizinkan bot mengatur role yang posisinya lebih tinggi.

## Setup pertama

Jalankan `/setup` di channel mana saja. Panelnya memuat lima pengaturan dasar:

- **Prefix**: awalan command berbasis teks. Bawaannya `!`.
- **Bahasa**: Indonesia atau Inggris untuk semua teks bot di server ini.
- **Role moderator**: siapa yang boleh memakai command moderasi.
- **Role mute**: role yang dipakai command `mute`.
- **Ban purge**: berapa hari pesan anggota ikut dihapus saat di-ban, maksimal 7 hari (batas Discord).

Akses `/setup` mengikuti Setup Permission. Bawaannya Administrator, dan Server Owner selalu boleh.

## Memanggil command

Ada dua cara, dan hasilnya sama.

- **Slash command**: ketik `/`, pilih command, isi opsinya. Contoh: `/warn user:@Budi alasan:spam`.
- **Tag bot**: sebut bot di awal pesan lalu tulis command-nya. Contoh: `@{{botName}} warn @Budi spam`.

Tanda `<...>` berarti wajib diisi dan `[...]` berarti boleh dikosongkan. Halaman [Docs](#/docs) menunjukkan keduanya untuk tiap command. Kalau satu command hanya ada di satu cara, halaman itu menandainya.

Kalau sebuah command sedang cooldown, bot membalas sekali dengan waktu tunggunya. Pesan itu terhapus sendiri saat cooldown selesai.

## Menyiapkan moderasi

1. Atur Moderation Permission di `/setup` supaya hanya moderator yang bisa memakai command moderasi.
2. Pasang log lewat `/log setup` (tipe `action`) agar aksi moderasi tercatat di channel pilihanmu.
3. Atur hukuman otomatis dengan `warnpunish`. Contoh: saat total warn seorang anggota tepat 3, anggota itu di-mute 1 jam. Satu server bisa punya sampai 25 aturan.
4. Aktifkan Automod lewat `@{{botName}} automod setup`. Pilih modul yang kamu perlukan, misalnya Block Word atau Block Link Discord. Modul lain bisa ditambah nanti dengan `automod edit <modul>`.

## Menyambut anggota baru

- `/welcome setup` mengatur pesan sambutan, dan `/welcome test` menampilkan hasilnya sebelum dipakai.
- Join Gate memberi auto role dan bisa menahan akun yang terlalu baru: kick, karantina, atau hanya dicatat.
- `/verif setup` mengatur verifikasi dengan tombol dan captcha matematika, lalu `/verif send` mengirim panelnya ke channel.
- Pesan-pesan ini bisa memakai variabel seperti nama anggota dan jumlah anggota. Lihat daftarnya dengan `/variables`.

## Tiket

Atur panel lewat `/ticket setup`. Satu server bisa punya beberapa panel dengan formulir berbeda. Staf yang punya role Claim bisa mengambil tiket, menambah atau mengeluarkan anggota, mengganti nama, menutup, membuka ulang, dan menghapusnya.

## Leveling dan streak

- **Leveling** nonaktif sampai kamu menekan Save di panelnya untuk pertama kali. Setelah aktif, anggota mendapat XP dari chat dan voice. Kamu bisa mengatur reward role, multiplier, dan rumus level. Leaderboard menampilkan 10 besar.
- **Streak** adalah catatan hari berturut-turut antara dua anggota. Atur lewat `/streak setup`. Akses panel ini bawaannya Administrator.

## Fitur lain yang sering dipakai

- `/v2 add` membuat pesan dengan Components V2 lewat builder dengan pratinjau langsung.
- `/sticky` menjaga satu pesan tetap di bawah channel.
- `/ar` membuat autoresponder, dan `/rr` membuat panel reaction role.
- `/giveaway create` memulai giveaway. Tombol ikutnya tetap jalan setelah bot restart.
- Masuk ke channel hub voice sementara untuk mendapat room pribadi.

## Kalau ada masalah

- Slash command tidak muncul: cek scope `applications.commands` dan izin Integrations. Baca juga [FAQ](#/docs/faq).
- Bot tidak bisa mengatur role: naikkan posisi role bot di daftar role server.
- Command error: jalankan `@{{botName}} errors`, lalu tekan **Report This Error** agar developer menerima detailnya.
- Hal lain: buka halaman [Kontak](#/contact).
