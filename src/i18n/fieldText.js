// Teks label, bantuan, pilihan, grup, dan bagian untuk setiap field modul.
// Satu sumber untuk id dan en supaya kunci selalu cocok (dicek scripts/check-i18n.mjs).
// Bentuk: [label id, label en, bantuan id, bantuan en] dan v: { nilai: [id, en] }.

const ACTION = {
  report: ['Laporkan ke staf', 'Report to staff'], message: ['Kirim pesan peringatan', 'Send warning message'],
  warn: ['Beri warn', 'Warn'], mute: ['Mute', 'Mute'], timeout: ['Timeout', 'Timeout'], kick: ['Kick', 'Kick'],
  ban: ['Ban', 'Ban'], tempban: ['Ban sementara', 'Temporary ban'], temprole: ['Role sementara', 'Temporary role'], role: ['Beri role', 'Give role'],
};
const pick = (...ks) => Object.fromEntries(ks.map((k) => [k, ACTION[k]]));
const RULE_ACTIONS = pick('report', 'warn', 'mute', 'timeout', 'kick', 'ban', 'temprole', 'role', 'message');

const F = {
  warnpunish: {
    warn_count: { l: ['Jumlah warn', 'Warn count'], h: ['Hukuman jalan saat total warn member sama dengan angka ini (1 sampai 99).', 'The punishment runs when the member total warns equals this number (1 to 99).'] },
    action: {
      l: ['Hukuman', 'Punishment'],
      h: ['Beberapa hukuman boleh dipasang di angka warn yang sama.', 'Several punishments can share the same warn count.'],
      v: pick('mute', 'kick', 'ban', 'tempban', 'temprole', 'role'),
    },
    duration_s: { l: ['Durasi (detik)', 'Duration (seconds)'], h: ['Wajib untuk mute, ban sementara, dan role sementara. Mute lewat timeout maksimal 28 hari (2419200 detik).', 'Required for mute, temporary ban and temporary role. A timeout mute is limited to 28 days (2419200 seconds).'] },
    role_id: { l: ['Role', 'Role'], h: ['Wajib untuk role sementara dan beri role.', 'Required for temporary role and give role.'] },
  },
  rrpanels: {
    channel_id: { l: ['Channel', 'Channel'], h: ['Channel tempat panel terkirim. Tidak bisa dipindah.', 'The channel the panel was sent to. It cannot be moved.'] },
    panel_type: { l: ['Jenis panel', 'Panel type'], h: ['Tidak bisa diganti setelah panel terkirim.', 'It cannot be changed after the panel is sent.'], v: { button: ['Tombol', 'Buttons'], select: ['Menu pilihan', 'Select menu'], reaction: ['Reaction', 'Reactions'] } },
    logic: {
      l: ['Perilaku role', 'Role behavior'],
      h: ['Normal: tambah atau lepas. Bind: role hanya bisa ditambah. Reversed: pakai reaction untuk melepas. Single: satu role dari panel. Random: bot memilih satu. Tidak semua perilaku cocok untuk semua jenis panel.', 'Normal: add or remove. Bind: roles can only be added. Reversed: a reaction removes the role. Single: one role from the panel. Random: the bot picks one. Not every behavior fits every panel type.'],
      v: { normal: ['Normal', 'Normal'], bind: ['Bind', 'Bind'], reversed: ['Reversed', 'Reversed'], single: ['Single', 'Single'], random: ['Random', 'Random'] },
    },
    items: { l: ['Item panel', 'Panel items'], h: ['Tombol maksimal 5, menu pilihan 25, reaction 20. Pesan di Discord ikut di-render ulang saat disimpan.', 'Up to 5 buttons, 25 menu options, 20 reactions. The Discord message is re-rendered when you save.'] },
    'items.emoji': { l: ['Emoji', 'Emoji'], h: ['Wajib untuk reaction. Emoji biasa atau custom, misalnya <:nama:id>.', 'Required for reactions. A standard or custom emoji such as <:name:id>.'] },
    'items.role_id': { l: ['Role', 'Role'] },
  },
  rrentries: {
    message_id: { l: ['ID pesan', 'Message ID'], h: ['Tidak bisa diubah. Buat entri baru lewat /rr add bila perlu.', 'It cannot be changed. Create a new entry with /rr add if needed.'] },
    channel_id: { l: ['ID channel', 'Channel ID'] },
    emoji: { l: ['Emoji', 'Emoji'], h: ['Tidak bisa diubah setelah dibuat.', 'It cannot be changed after creation.'] },
    role_id: { l: ['Role', 'Role'] },
    entry_type: { l: ['Perilaku', 'Behavior'], v: { normal: ['Normal', 'Normal'], bind: ['Bind', 'Bind'], reversed: ['Reversed', 'Reversed'] } },
  },
  temproles: {
    user_id: { l: ['ID user', 'User ID'], h: ['Tidak bisa diubah.', 'It cannot be changed.'] },
    role_id: { l: ['Role', 'Role'] },
    expires_in_s: { l: ['Sisa waktu (detik dari sekarang)', 'Time left (seconds from now)'], h: ['Mengatur ulang kapan role dicabut. Minimal 60 detik. Contoh: 86400 untuk 1 hari.', 'Resets when the role is removed. At least 60 seconds. Example: 86400 for 1 day.'] },
  },
  reasons: {
    key: { l: ['Key', 'Key'], h: ['Kata yang diketik saat memberi hukuman. Maksimal 50 karakter, tidak membedakan huruf besar atau kecil.', 'The word typed when giving a punishment. Up to 50 characters, case insensitive.'] },
    text: { l: ['Teks alasan', 'Reason text'], h: ['Teks ini masuk ke pesan hukuman dan audit log. Maksimal 512 karakter.', 'This text goes into the punishment message and the audit log. Up to 512 characters.'] },
  },
  v2: {
    channel_id: { l: ['Channel tujuan', 'Target channel'], h: ['Pesan dikirim ke channel ini. Tidak bisa dipindah setelah terkirim.', 'The message is sent to this channel. It cannot be moved after sending.'] },
    label: { l: ['Label', 'Label'], h: ['Nama untuk mengenali pesan ini di daftar.', 'A name to recognise this message in the list.'] },
    components: { l: ['Isi pesan', 'Message content'] },
  },
  autoresponder: {
    trigger: { l: ['Kata pemicu', 'Trigger word'], h: ['Bot membalas bila pesan memuat kata ini. Tidak membedakan huruf besar/kecil.', 'The bot replies when a message contains this word. Case insensitive.'] },
    response_type: { l: ['Jenis balasan', 'Reply type'], v: { text: ['Teks', 'Text'], embed: ['Embed', 'Embed'] } },
    text: { l: ['Isi balasan', 'Reply text'], h: ['Mendukung variabel seperti {user.name} dan {name.server}.', 'Supports variables such as {user.name} and {name.server}.'] },
    embed_title: { l: ['Judul embed', 'Embed title'] },
    embed_description: { l: ['Deskripsi embed', 'Embed description'], h: ['Judul, deskripsi, atau gambar: isi minimal salah satu.', 'Title, description or image: fill at least one.'] },
    embed_color: { l: ['Warna embed', 'Embed color'] },
    embed_image: { l: ['Gambar embed (link https)', 'Embed image (https link)'] },
    embed_thumbnail: { l: ['Thumbnail embed (link https)', 'Embed thumbnail (https link)'] },
    delete_delay: { l: ['Hapus balasan setelah (detik)', 'Delete reply after (seconds)'], h: ['0 berarti tidak dihapus.', '0 means never deleted.'] },
    response_delay: { l: ['Jeda sebelum membalas (detik)', 'Delay before replying (seconds)'], h: ['0 berarti langsung.', '0 means immediately.'] },
    cooldown: { l: ['Cooldown (detik)', 'Cooldown (seconds)'], h: ['Jarak minimal antar balasan untuk kata ini. 0 berarti tanpa cooldown.', 'Minimum gap between replies for this word. 0 means no cooldown.'] },
    delete_trigger: { l: ['Hapus pesan pemicu', 'Delete the triggering message'] },
  },
  sticky: {
    channel_id: { l: ['Channel', 'Channel'], h: ['Satu sticky per channel. Channel tidak bisa dipindah setelah dibuat.', 'One sticky per channel. The channel cannot be changed after creation.'] },
    mode: { l: ['Jenis pesan', 'Message type'], v: { text: ['Teks', 'Text'], embed: ['Embed', 'Embed'] } },
    text: { l: ['Isi pesan', 'Message text'], h: ['Teks biasa; variabel tidak diproses untuk sticky teks.', 'Plain text; variables are not processed for text stickies.'] },
    embed_title: { l: ['Judul embed', 'Embed title'] },
    embed_description: { l: ['Deskripsi embed', 'Embed description'], h: ['Isi judul atau deskripsi. Mendukung variabel.', 'Fill the title or description. Supports variables.'] },
    embed_color: { l: ['Warna embed', 'Embed color'] },
    embed_image: { l: ['Gambar embed (link https)', 'Embed image (https link)'] },
    embed_thumbnail: { l: ['Thumbnail embed (link https)', 'Embed thumbnail (https link)'] },
  },
  general: {
    language: { l: ['Bahasa bot', 'Bot language'], h: ['Bahasa balasan bot di server ini.', 'The language the bot replies in on this server.'], v: { en: ['English', 'English'], id: ['Bahasa Indonesia', 'Bahasa Indonesia'] } },
    mod_perm_use_admin: { l: ['Administrator', 'Administrator'], h: ['Member dengan izin Administrator boleh memakai command moderasi.', 'Members with the Administrator permission can use moderation commands.'] },
    mod_perm_use_role: { l: ['Mod Role', 'Mod Role'], h: ['Member dengan salah satu mod role di bawah boleh memakai command moderasi.', 'Members with one of the mod roles below can use moderation commands.'] },
    mod_perm_use_discord: { l: ['Membership Permissions', 'Membership Permissions'], h: ['Izin bawaan Discord (misalnya Ban Members untuk /ban) ikut dihitung. Minimal satu opsi harus aktif.', 'Built-in Discord permissions (for example Ban Members for /ban) also count. At least one option must stay on.'] },
    mod_roles: { l: ['Mod role', 'Mod roles'], h: ['Maksimal 5 role. Dipakai oleh Moderation Permission dan Setup Permission bila opsi Mod Role aktif.', 'Up to 5 roles. Used by Moderation Permission and Setup Permission when the Mod Role option is on.'] },
    setup_perm_use_admin: { l: ['Administrator', 'Administrator'], h: ['Member dengan izin Administrator boleh membuka /setup. Di dashboard, Administrator dan owner server selalu bisa masuk.', 'Members with the Administrator permission can open /setup. On the dashboard, Administrators and the server owner can always get in.'] },
    setup_perm_use_role: { l: ['Mod Role', 'Mod Role'], h: ['Member dengan salah satu mod role boleh membuka /setup dan dashboard.', 'Members with one of the mod roles can open /setup and the dashboard.'] },
    setup_perm_owner: { l: ['Hanya Server Owner', 'Server Owner only'], h: ['Mode eksklusif: /setup hanya untuk owner. Hanya owner server yang bisa menyalakan atau mematikannya. Administrator tetap bisa membuka dashboard.', 'Exclusive mode: /setup is for the owner only. Only the server owner can turn it on or off. Administrators can still open the dashboard.'] },
    ignored_roles: { l: ['Role yang diabaikan', 'Ignored roles'], h: ['Member dengan role ini dilewati automod.', 'Members with these roles are skipped by automod.'] },
    dangerous_perms: { l: ['Izin berbahaya', 'Dangerous permissions'], h: ['Role dengan izin ini tidak bisa dipasang di tombol atau menu role, karena siapa pun yang menekan otomatis mendapat role-nya. Hanya owner dan Administrator yang bisa mengubah daftar ini.', 'Roles with these permissions cannot be used on role buttons or menus, because anyone who presses them gets the role. Only the owner and Administrators can change this list.'], v: { Administrator: ['Administrator', 'Administrator'], ManageGuild: ['Kelola Server', 'Manage Server'], ManageRoles: ['Kelola Role', 'Manage Roles'], ManageChannels: ['Kelola Channel', 'Manage Channels'], ManageWebhooks: ['Kelola Webhook', 'Manage Webhooks'], BanMembers: ['Ban Anggota', 'Ban Members'], KickMembers: ['Kick Anggota', 'Kick Members'], ModerateMembers: ['Timeout Anggota', 'Timeout Members'], ManageMessages: ['Kelola Pesan', 'Manage Messages'], MentionEveryone: ['Mention Everyone', 'Mention Everyone'], ManageNicknames: ['Kelola Nickname', 'Manage Nicknames'], ManageThreads: ['Kelola Thread', 'Manage Threads'], ManageGuildExpressions: ['Kelola Ekspresi', 'Manage Expressions'], ManageEvents: ['Kelola Event', 'Manage Events'], ViewAuditLog: ['Lihat Audit Log', 'View Audit Log'], MoveMembers: ['Pindahkan Anggota', 'Move Members'], MuteMembers: ['Mute Anggota', 'Mute Members'], DeafenMembers: ['Deafen Anggota', 'Deafen Members'] } },
    mute_type: { l: ['Cara mute', 'Mute method'], h: ['Role mute, timeout Discord, atau keduanya.', 'Mute role, Discord timeout, or both.'], v: { role: ['Role mute', 'Mute role'], timeout: ['Timeout Discord', 'Discord timeout'], both: ['Keduanya', 'Both'] } },
    mute_role: { l: ['Role mute', 'Mute role'], h: ['Dipakai bila cara mute memakai role.', 'Used when the mute method includes a role.'] },
    ban_purge_days: { l: ['Hapus pesan saat ban (hari)', 'Delete messages on ban (days)'], h: ['0 sampai 7 hari.', '0 to 7 days.'] },
    ban_purge_reason: { l: ['Alasan bawaan ban', 'Default ban reason'], h: ['Dipakai bila moderator tidak mengisi alasan.', 'Used when a moderator gives no reason.'] },
  },
  welcome: {
    v2_components: { l: ['Isi pesan Components V2', 'Components V2 message content'], h: ['Variabel seperti {user.name} diganti saat pesan dikirim.', 'Variables such as {user.name} are replaced when the message is sent.'] },
    enabled: { l: ['Aktifkan welcome', 'Enable welcome'] },
    channel_id: { l: ['Channel welcome', 'Welcome channel'] },
    send_delay_s: { l: ['Jeda kirim (detik)', 'Send delay (seconds)'], h: ['0 berarti langsung.', '0 means immediately.'] },
    delete_delay_s: { l: ['Hapus otomatis setelah (detik)', 'Auto delete after (seconds)'], h: ['0 berarti tidak dihapus.', '0 means never deleted.'] },
    message_type: { l: ['Jenis pesan', 'Message type'], h: ['Embed dan Components V2 bisa diubah di sini. Teks, gambar, dan pemisah didukung.', 'Embeds and Components V2 can be edited here. Text, images and separators are supported.'], v: { text: ['Teks', 'Text'], embed: ['Embed', 'Embed'], v2: ['Components V2', 'Components V2'] } },
    text_content: { l: ['Isi pesan', 'Message text'], h: ['Mendukung variabel seperti {user} dan {server}.', 'Supports variables such as {user} and {server}.'] },
    'embed.title': { l: ['Judul embed', 'Embed title'] },
    'embed.description': { l: ['Deskripsi embed', 'Embed description'] },
    'embed.color': { l: ['Warna embed', 'Embed color'] },
    'embed.footer': { l: ['Footer embed', 'Embed footer'] },
    'embed.thumbnail': { l: ['Thumbnail (URL https)', 'Thumbnail (https URL)'] },
    'embed.image': { l: ['Gambar (URL https)', 'Image (https URL)'] },
    join_role_mode: { l: ['Kapan role diberikan', 'When roles are given'], v: { manual: ['Langsung saat join', 'Right when joining'], unverif: ['Setelah verifikasi', 'After verification'] } },
    join_roles: { l: ['Role untuk member baru', 'Roles for new members'] },
  },
  joingate: {
    enabled: { l: ['Aktifkan Join Gate', 'Enable Join Gate'] },
    auto_roles: { l: ['Auto role', 'Auto roles'], h: ['Diberikan ke member yang lolos penyaringan.', 'Given to members who pass the filter.'] },
    apply_to_bots: { l: ['Terapkan ke bot', 'Apply to bots'] },
    min_account_age_days: { l: ['Umur akun minimal (hari)', 'Minimum account age (days)'], h: ['0 menonaktifkan pengecekan umur akun.', '0 disables the account age check.'] },
    age_action: { l: ['Jika akun terlalu baru', 'If the account is too new'], v: { log: ['Catat saja', 'Only log'], quarantine: ['Karantina', 'Quarantine'], kick: ['Kick', 'Kick'] } },
    quarantine_role_id: { l: ['Role karantina', 'Quarantine role'] },
    dm_on_kick: { l: ['Kirim DM sebelum kick', 'DM before kick'] },
  },
  leveling: {
    enabled: { l: ['Aktifkan leveling', 'Enable leveling'] },
    max_level: { l: ['Level maksimal', 'Maximum level'] },
    reward_mode: { l: ['Mode reward', 'Reward mode'], h: ['Stack: semua reward dipertahankan. Tertinggi: hanya reward level tertinggi.', 'Stack keeps every reward. Highest keeps only the top reward.'], v: { stack: ['Stack', 'Stack'], highest: ['Tertinggi saja', 'Highest only'] } },
    auto_remove: { l: ['Cabut reward lama otomatis', 'Auto remove old rewards'] },
    'xp_mode.type': { l: ['Cara hitung XP', 'XP method'], v: { random: ['Acak per pesan', 'Random per message'], per_word: ['Per kata', 'Per word'] } },
    'xp_mode.min': { l: ['XP minimal', 'Minimum XP'] },
    'xp_mode.max': { l: ['XP maksimal', 'Maximum XP'] },
    'xp_mode.per_word': { l: ['XP per kata', 'XP per word'] },
    'xp_mode.word_cap': { l: ['Batas kata dihitung', 'Word cap'] },
    'xp_mode.cooldown_sec': { l: ['Cooldown XP (detik)', 'XP cooldown (seconds)'] },
    'formula.type': { l: ['Rumus level', 'Level formula'], h: ['Mengganti rumus mengatur ulang basis dan pertumbuhan ke nilai bawaan rumus itu.', 'Changing the formula resets base and growth to that formula\'s defaults.'], v: { constant: ['Konstan', 'Constant'], linear: ['Linear', 'Linear'], exponential: ['Eksponensial', 'Exponential'] } },
    'formula.base': { l: ['Basis XP', 'Base XP'] },
    'formula.growth': { l: ['Pertumbuhan', 'Growth'] },
    'voice.enabled': { l: ['XP dari voice', 'Voice XP'] },
    'voice.xp_per_min': { l: ['XP per menit voice', 'XP per voice minute'] },
    'boost.enabled': { l: ['Bonus untuk booster/role', 'Boost bonus'] },
    'boost.type': { l: ['Jenis bonus', 'Bonus type'], v: { role: ['Berdasarkan role', 'By role'], xp: ['Persen XP', 'XP percent'] } },
    'boost.roles': { l: ['Role yang dapat bonus', 'Bonus roles'] },
    'boost.bonus_pct': { l: ['Bonus (persen)', 'Bonus (percent)'] },
    'levelup.channel_id': { l: ['Channel pengumuman level up', 'Level up channel'], h: ['Kosongkan untuk mengumumkan di channel tempat member chat.', 'Leave empty to announce in the channel where the member chatted.'] },
    'levelup.mode': { l: ['Format pengumuman', 'Announcement format'], v: { embed_tag: ['Embed dengan mention', 'Embed with mention'], embed: ['Embed', 'Embed'], text: ['Teks biasa', 'Plain text'] } },
    'levelup.image': { l: ['Sertakan kartu gambar', 'Include image card'] },
    'levelup.text': { l: ['Teks level up', 'Level up text'] },
    rewards: { l: ['Reward role per level', 'Role reward per level'], h: ['Tiap level hanya boleh punya satu reward.', 'Each level can have only one reward.'] },
    'rewards.level': { l: ['Level', 'Level'] },
    'rewards.role_id': { l: ['Role', 'Role'] },
    'ignore.channels': { l: ['Channel diabaikan', 'Ignored channels'] },
    'ignore.categories': { l: ['Kategori diabaikan', 'Ignored categories'] },
    'ignore.roles': { l: ['Role diabaikan', 'Ignored roles'] },
    'multipliers.channels': { l: ['Pengali XP per channel', 'XP multiplier per channel'] },
    'multipliers.roles': { l: ['Pengali XP per role', 'XP multiplier per role'] },
    'multipliers.channels.id': { l: ['Channel', 'Channel'] },
    'multipliers.channels.mult': { l: ['Pengali', 'Multiplier'] },
    'multipliers.roles.id': { l: ['Role', 'Role'] },
    'multipliers.roles.mult': { l: ['Pengali', 'Multiplier'] },
  },
  automod: {
    enabled: { l: ['Aktifkan Automod', 'Enable Automod'] },
    'defaults.timeout_ms': { l: ['Durasi timeout (menit)', 'Timeout duration (minutes)'] },
    'defaults.mute_ms': { l: ['Durasi mute (menit)', 'Mute duration (minutes)'] },
    'defaults.tempban_ms': { l: ['Durasi ban sementara (menit)', 'Temporary ban duration (minutes)'] },
    'defaults.temprole_ms': { l: ['Durasi role sementara (menit)', 'Temporary role duration (minutes)'] },
    'report.channel_id': { l: ['Channel laporan', 'Report channel'] },
    'report.ping_role_ids': { l: ['Role yang di-ping', 'Roles to ping'] },
    'modules.block_word.enabled': { l: ['Aktifkan filter kata', 'Enable word filter'] },
    'modules.block_word.actions': { l: ['Tindakan', 'Actions'], v: pick('report', 'message') },
    'modules.block_word.message': { l: ['Pesan peringatan', 'Warning message'] },
    'modules.block_word.words': { l: ['Kata terlarang', 'Blocked words'], h: ['Huruf kecil otomatis, duplikat dibuang.', 'Lowercased automatically, duplicates removed.'] },
    'modules.block_link.enabled': { l: ['Aktifkan filter link', 'Enable link filter'] },
    'modules.block_link.actions': { l: ['Tindakan', 'Actions'], v: pick('report', 'message') },
    'modules.block_link.message': { l: ['Pesan peringatan', 'Warning message'] },
    'modules.block_link.allow_own': { l: ['Izinkan link server sendiri', 'Allow own server invites'] },
    'modules.phishing.enabled': { l: ['Aktifkan anti-phishing', 'Enable anti-phishing'] },
    'modules.phishing.actions': { l: ['Tindakan', 'Actions'], v: pick('report', 'message') },
    'modules.phishing.message': { l: ['Pesan peringatan', 'Warning message'] },
    'modules.phishing.mode': { l: ['Mode deteksi', 'Detection mode'], v: { auto: ['Otomatis', 'Automatic'], manual: ['Manual', 'Manual'] } },
    'modules.phishing.threshold': { l: ['Ambang deteksi', 'Detection threshold'] },
    'modules.honeypot.enabled': { l: ['Aktifkan honeypot', 'Enable honeypot'] },
    'modules.honeypot.actions': { l: ['Tindakan', 'Actions'], v: pick('tempban', 'ban', 'kick', 'mute', 'timeout', 'role', 'report') },
    'modules.honeypot.role_id': { l: ['Role untuk aksi role', 'Role for the role action'] },
    'modules.honeypot.message_content.title': { l: ['Judul pesan jebakan', 'Trap message title'] },
    'modules.honeypot.message_content.description': { l: ['Isi pesan jebakan', 'Trap message body'] },
    'modules.honeypot.message_content.image_url': { l: ['Gambar (URL https)', 'Image (https URL)'] },
    'modules.automod.enabled': { l: ['Aktifkan aturan pesan', 'Enable message rules'] },
    'whitelist.roles': { l: ['Role dikecualikan', 'Exempt roles'] },
    'whitelist.channels': { l: ['Channel dikecualikan', 'Exempt channels'] },
    'whitelist.categories': { l: ['Kategori dikecualikan', 'Exempt categories'] },
    'command_access.enabled': { l: ['Batasi akses perintah automod', 'Restrict automod command access'] },
    'command_access.mode': { l: ['Siapa yang boleh', 'Who may use them'], v: { admin: ['Administrator', 'Administrators'], mod: ['Moderator', 'Moderators'], owner: ['Owner server', 'Server owner'], discord: ['Izin Discord', 'Discord permissions'] } },
    'command_access.commands': { l: ['Perintah yang dibatasi', 'Restricted commands'] },
  },
  reportmod: {
    channel_id: { l: ['Channel laporan', 'Report channel'] },
    ping_role_ids: { l: ['Role yang di-ping', 'Roles to ping'], h: ['Maksimal 5 role.', 'Up to 5 roles.'] },
  },
  boost: {
    'boost_message.type': { l: ['Jenis pesan boost', 'Boost message type'], v: { text: ['Teks', 'Text'], embed: ['Embed', 'Embed'], v2: ['Components V2', 'Components V2'] } },
    'boost_message.v2_components': { l: ['Isi pesan Components V2', 'Components V2 message content'] },
    'boost_message.text': { l: ['Isi pesan', 'Message text'], h: ['Mendukung variabel seperti {user} dan {server}.', 'Supports variables such as {user} and {server}.'] },
    'boost_message.embed.title': { l: ['Judul embed', 'Embed title'] },
    'boost_message.embed.description': { l: ['Deskripsi embed', 'Embed description'] },
    'boost_message.embed.color': { l: ['Warna embed', 'Embed color'] },
    'boost_message.embed.footer': { l: ['Footer embed', 'Embed footer'] },
    'boost_message.embed.thumbnail': { l: ['Thumbnail embed', 'Embed thumbnail'], h: ['Link gambar https.', 'An https image link.'] },
    'boost_message.embed.image': { l: ['Gambar embed', 'Embed image'], h: ['Link gambar https.', 'An https image link.'] },
    boost_roles: { l: ['Role booster', 'Booster roles'] },
    boost_channels: { l: ['Channel boost', 'Boost channels'] },
    auto_delete: { l: ['Hapus custom role saat boost berhenti', 'Delete custom role when boost ends'] },
    'custom_role.enabled': { l: ['Aktifkan custom role', 'Enable custom role'] },
    'custom_role.max_create': { l: ['Maks. custom role per booster', 'Max custom roles per booster'] },
    'custom_role.max_share': { l: ['Maks. orang yang bisa dibagi', 'Max people to share with'] },
    'custom_role.edit_delay_s': { l: ['Jeda edit (detik)', 'Edit delay (seconds)'] },
  },
  streak: {
    configured: { l: ['Aktifkan streak', 'Enable streak'] },
    channel_id: { l: ['Channel streak', 'Streak channel'] },
    image_enabled: { l: ['Kartu gambar', 'Image card'] },
    activation_mode: { l: ['Cara memulai streak', 'How a streak starts'], v: { cmd: ['Lewat undangan', 'By invitation'], follow: ['Otomatis', 'Automatic'], mention: ['Saling mention', 'Mutual mention'] } },
    detect_mode: { l: ['Metode deteksi harian', 'Daily detection methods'], v: { chat: ['Chat', 'Chat'], reply: ['Reply', 'Reply'], streakat: ['Streak @', 'Streak @'], mention: ['Mention', 'Mention'] } },
    detect_message_threshold: { l: ['Jumlah pesan per hari', 'Messages per day'] },
    detect_read_mode: { l: ['Cara membaca', 'Reading mode'], v: { either: ['Salah satu user', 'Either user'], both: ['Kedua user', 'Both users'] } },
    max_shields_per_pair: { l: ['Maks. shield per pasangan', 'Max shields per pair'] },
    shield_refill_interval_months: { l: ['Isi ulang shield (bulan)', 'Shield refill (months)'] },
    recovery_shield_amount: { l: ['Shield dipulihkan', 'Shields restored'], h: ['0 berarti penuh.', '0 means full.'] },
    recovery_window_hours: { l: ['Jendela pemulihan (jam)', 'Recovery window (hours)'] },
    max_recovery_per_month: { l: ['Maks. pemulihan per bulan', 'Max recoveries per month'] },
    recovery_footer: { l: ['Footer info shield', 'Shield info footer'] },
    ping_before_seconds: { l: ['Ingatkan sebelum tengah malam (detik)', 'Remind before midnight (seconds)'], h: ['0 menonaktifkan pengingat.', '0 disables the reminder.'] },
    ping_broadcast_cooldown_minutes: { l: ['Cooldown ping massal (menit)', 'Broadcast ping cooldown (minutes)'] },
    ping_messages: { l: ['Pesan pengingat otomatis', 'Automatic reminder messages'], h: ['Maks. 20, dipilih acak.', 'Up to 20, picked at random.'] },
    cmd_ping_messages: { l: ['Pesan untuk !streak ping', 'Messages for !streak ping'] },
    'card_default.theme': { l: ['Tema kartu', 'Card theme'], v: { simple: ['Sederhana', 'Simple'], gradient: ['Gradien', 'Gradient'], cyberpunk: ['Cyberpunk', 'Cyberpunk'], pixel: ['Pixel', 'Pixel'] } },
    'card_default.fire_mode': { l: ['Gaya api', 'Flame style'], v: { tiktok: ['TikTok', 'TikTok'], rainbow: ['Pelangi', 'Rainbow'] } },
    'card_default.avatar': { l: ['Tampilkan avatar', 'Show avatar'] },
    blacklist_channels: { l: ['Channel di-blacklist', 'Blacklisted channels'] },
    blacklist_categories: { l: ['Kategori di-blacklist', 'Blacklisted categories'] },
  },
  logging: {
    message_log_channel: { l: ['Log pesan', 'Message log'], h: ['Pesan dihapus dan diedit. Bot membuat webhook di channel ini.', 'Deleted and edited messages. The bot creates a webhook in this channel.'] },
    member_log_channel: { l: ['Log member', 'Member log'], h: ['Join, leave, dan perubahan member.', 'Joins, leaves, and member changes.'] },
    action_log_channel: { l: ['Log tindakan', 'Action log'], h: ['Tindakan moderasi dan perubahan server.', 'Moderation actions and server changes.'] },
  },
  verification: {
    verif_channel: { l: ['Channel verifikasi', 'Verification channel'], h: ['Diatur lewat /verif setup di Discord.', 'Set with /verif setup in Discord.'] },
    log_channel: { l: ['Channel log verifikasi', 'Verification log channel'] },
    role_verif: { l: ['Role terverifikasi', 'Verified role'] },
    role_unverif: { l: ['Role belum verifikasi', 'Unverified role'] },
    timeout_minutes: { l: ['Batas waktu (menit)', 'Time limit (minutes)'] },
    fail_cooldown: { l: ['Cooldown setelah gagal', 'Cooldown after failing'], h: ['Contoh: 30s, 5m, 1h.', 'Example: 30s, 5m, 1h.'] },
    auto_prune: { l: ['Kick otomatis bila lewat batas waktu', 'Auto kick when time runs out'] },
    keep_unverif: { l: ['Pertahankan role belum verifikasi', 'Keep the unverified role'] },
  },
  ticket: {
    embed_channel_id: { l: ['Channel panel tiket', 'Ticket panel channel'], h: ['Diatur lewat /ticket setup di Discord.', 'Set with /ticket setup in Discord.'] },
    log_channel_id: { l: ['Channel log tiket', 'Ticket log channel'] },
    menu_type: { l: ['Tampilan menu', 'Menu style'], v: { hybrid: ['Hibrid', 'Hybrid'], button: ['Tombol', 'Buttons'], select: ['Dropdown', 'Dropdown'] } },
    autoclose_enabled: { l: ['Tutup otomatis tiket tidak aktif', 'Auto close inactive tickets'] },
    autoclaim_enabled: { l: ['Klaim otomatis oleh staf pertama', 'Auto claim by first staff'] },
    'max_open_ticket.value': { l: ['Maks. tiket terbuka', 'Max open tickets'] },
    'max_open_ticket.scope': { l: ['Batas dihitung per', 'Limit counted per'], v: { user: ['User', 'User'], panel: ['Panel', 'Panel'] } },
    blacklist_roles: { l: ['Role yang dilarang membuat tiket', 'Roles banned from tickets'] },
  },
  confession: {
    channel_id: { l: ['Channel confession', 'Confession channel'] },
    log_channel_id: { l: ['Channel log moderasi', 'Moderation log channel'] },
    ping_role_id: { l: ['Role yang di-ping', 'Role to ping'] },
    reply_type: { l: ['Cara balasan', 'Reply style'], v: { message: ['Kutipan di channel', 'Quote in channel'], thread: ['Thread per confession', 'Thread per confession'] } },
  },
  voicetemp: {
    enabled: { l: ['Aktifkan voice sementara', 'Enable temp voice'] },
    max_rooms_guild: { l: ['Maks. room di server', 'Max rooms per server'] },
    max_rooms_user: { l: ['Maks. room per member', 'Max rooms per member'] },
    create_cooldown_sec: { l: ['Cooldown membuat room (detik)', 'Create cooldown (seconds)'] },
    empty_delete_delay_sec: { l: ['Hapus room kosong setelah (detik)', 'Delete empty room after (seconds)'] },
    hubs: { l: ['Hub voice', 'Voice hubs'], h: ['Maksimal 5 hub. Satu channel hanya boleh jadi satu hub.', 'Up to 5 hubs. A channel can be one hub only.'] },
    'hubs.channel_id': { l: ['Channel hub', 'Hub channel'] },
    'hubs.category_id': { l: ['Kategori room', 'Room category'] },
    'hubs.name_template': { l: ['Template nama', 'Name template'] },
    'hubs.user_limit': { l: ['Batas user (0 = tanpa batas)', 'User limit (0 = none)'] },
    'hubs.bitrate': { l: ['Bitrate (kbps)', 'Bitrate (kbps)'] },
    'hubs.use_prefs': { l: ['Pakai preferensi member', 'Use member preferences'] },
    creator_role_ids: { l: ['Role yang boleh membuat', 'Roles allowed to create'] },
    blacklist_role_ids: { l: ['Role yang dilarang', 'Banned roles'] },
  },
  lock: {
    exempt_roles: { l: ['Role dikecualikan', 'Exempt roles'] },
    exempt_channels: { l: ['Channel dikecualikan', 'Exempt channels'] },
    exempt_categories: { l: ['Kategori dikecualikan', 'Exempt categories'] },
  },
  giveaway: {
    dm_winners: { l: ['DM pemenang', 'DM winners'] },
    dm_host: { l: ['DM penyelenggara', 'DM host'] },
    blacklist_role_ids: { l: ['Role yang dilarang ikut', 'Roles banned from entering'] },
  },
};

// automod: aturan pesan (9 aturan x field umum + parameter)
const RULES = {
  spam: ['Spam', 'Spam', { count: ['Jumlah pesan', 'Message count'], seconds: ['Dalam detik', 'Within seconds'] }],
  spam_channel: ['Spam lintas channel', 'Cross-channel spam', { channels: ['Jumlah channel', 'Channel count'], seconds: ['Dalam detik', 'Within seconds'] }],
  repeat: ['Pesan berulang', 'Repeated messages', { count: ['Jumlah pengulangan', 'Repeat count'], seconds: ['Dalam detik', 'Within seconds'] }],
  characters: ['Terlalu panjang', 'Too long', { max: ['Maks. karakter', 'Max characters'] }],
  mention: ['Mention massal', 'Mass mentions', { count: ['Jumlah mention', 'Mention count'], seconds: ['Dalam detik', 'Within seconds'] }],
  attachment: ['Lampiran massal', 'Mass attachments', { count: ['Jumlah lampiran', 'Attachment count'], seconds: ['Dalam detik', 'Within seconds'] }],
  caps: ['Huruf kapital', 'Capital letters', { percent: ['Persen kapital', 'Capital percent'], min_len: ['Panjang minimal pesan', 'Minimum message length'] }],
  emojis: ['Emoji berlebihan', 'Too many emojis', { max: ['Maks. emoji', 'Max emojis'] }],
  lines: ['Terlalu banyak baris', 'Too many lines', { max: ['Maks. baris', 'Max lines'] }],
};
for (const [rule, [lid, len, params]] of Object.entries(RULES)) {
  const p = `modules.automod.rules.${rule}`;
  F.automod[`${p}.enabled`] = { l: [`Aktifkan: ${lid}`, `Enable: ${len}`] };
  F.automod[`${p}.actions`] = { l: ['Tindakan', 'Actions'], v: RULE_ACTIONS };
  F.automod[`${p}.message`] = { l: ['Pesan peringatan', 'Warning message'] };
  F.automod[`${p}.role_id`] = { l: ['Role untuk aksi role', 'Role for the role action'], h: ['Wajib bila tindakan memakai role atau role sementara.', 'Required when an action gives a role or temporary role.'] };
  for (const [k, l] of Object.entries(params)) F.automod[`${p}.${k}`] = { l };
}

const GROUPS = {
  general: { main: ['Umum', 'General'] },
  welcome: { main: ['Dasar', 'Basics'], message: ['Pesan', 'Message'], roles: ['Role member baru', 'New member roles'] },
  joingate: { main: ['Dasar', 'Basics'], age: ['Umur akun', 'Account age'] },
  leveling: { main: ['Dasar', 'Basics'], xp: ['XP', 'XP'], levelup: ['Level up', 'Level up'], rewards: ['Reward', 'Rewards'], ignore: ['Diabaikan', 'Ignored'], multipliers: ['Pengali', 'Multipliers'] },
  automod: { main: ['Dasar', 'Basics'], block_word: ['Kata', 'Words'], block_link: ['Link', 'Links'], phishing: ['Phishing', 'Phishing'], honeypot: ['Honeypot', 'Honeypot'], rules: ['Aturan pesan', 'Message rules'], whitelist: ['Pengecualian', 'Exemptions'], access: ['Akses perintah', 'Command access'] },
  reportmod: { main: ['Laporan', 'Reports'] },
  boost: { main: ['Dasar', 'Basics'], message: ['Pesan boost', 'Boost message'], custom_role: ['Custom role', 'Custom role'] },
  streak: { main: ['Dasar', 'Basics'], detect: ['Deteksi', 'Detection'], shield: ['Shield dan pemulihan', 'Shield and recovery'], ping: ['Pengingat', 'Reminders'], card: ['Kartu', 'Card'], blacklist: ['Blacklist', 'Blacklist'] },
  logging: { main: ['Channel log', 'Log channels'] },
  verification: { main: ['Dasar', 'Basics'], rules: ['Aturan', 'Rules'] },
  ticket: { main: ['Dasar', 'Basics'], rules: ['Batasan', 'Limits'] },
  confession: { main: ['Dasar', 'Basics'] },
  voicetemp: { main: ['Dasar', 'Basics'], hubs: ['Hub', 'Hubs'], access: ['Akses', 'Access'] },
  lock: { main: ['Pengecualian', 'Exemptions'] },
  giveaway: { main: ['Dasar', 'Basics'] },
};

const SECTIONS = {
  general: { language: ['Bahasa', 'Language'], modperm: ['Moderation Permission', 'Moderation Permission'], setupperm: ['Setup Permission', 'Setup Permission'], ignore: ['Automod', 'Automod'], mute: ['Mute', 'Mute'], ban: ['Ban', 'Ban'], dangerous: ['Role aman', 'Role safety'] },
  leveling: { message: ['Dari pesan', 'From messages'], formula: ['Rumus level', 'Level formula'], voice: ['Dari voice', 'From voice'], boost: ['Bonus', 'Bonus'] },
  automod: { durations: ['Durasi bawaan', 'Default durations'], report: ['Laporan', 'Reports'] },
  streak: { shield: ['Shield', 'Shield'], recovery: ['Pemulihan', 'Recovery'] },
};
for (const [rule, [lid, len]] of Object.entries(RULES)) (SECTIONS.automod ||= {})[`rule_${rule}`] = [lid, len];

function set(obj, path, value) {
  const parts = path.split('.');
  let o = obj;
  for (let i = 0; i < parts.length - 1; i += 1) o = o[parts[i]] ||= {};
  o[parts[parts.length - 1]] = { ...(o[parts[parts.length - 1]] || {}), ...value };
}

/** Bangun kamus bersarang untuk satu bahasa: { f, g, s }. */
export function buildFieldText(lang) {
  const i = lang === 'en' ? 1 : 0;
  const out = { f: {}, g: {}, s: {} };
  for (const [mod, fields] of Object.entries(F)) {
    for (const [key, spec] of Object.entries(fields)) {
      const node = { label: spec.l[i] };
      if (spec.h) node.help = spec.h[i];
      for (const [v, text] of Object.entries(spec.v || {})) node[v] = text[i];
      set(out.f, `${mod}.${key}`, node);
    }
  }
  for (const [mod, gs] of Object.entries(GROUPS)) { out.g[mod] = {}; for (const [k, v] of Object.entries(gs)) out.g[mod][k] = v[i]; }
  for (const [mod, ss] of Object.entries(SECTIONS)) for (const [k, v] of Object.entries(ss)) { out.s[mod] ||= {}; out.s[mod][k] = v[i]; }
  return out;
}
