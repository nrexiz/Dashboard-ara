/**
 * Teks info izin berbahaya sebuah role (menurut pengaturan server).
 * Sampai 2 izin: nama izin ("Administrator, Manage Server"); lebih dari 2: jumlahnya ("3 Dangerous Permissions").
 * @returns {string|null} null bila role tidak punya izin berbahaya
 */
export function dangerLabel(role, t) {
  const perms = Array.isArray(role?.dangerousPerms) ? role.dangerousPerms : [];
  if (!perms.length) return null;
  if (perms.length > 2) return t('ui.perm.many', { n: perms.length });
  return t('ui.perm.some', { list: perms.map((k) => (t.has(`ui.perm.names.${k}`) ? t(`ui.perm.names.${k}`) : k)).join(', ') });
}
