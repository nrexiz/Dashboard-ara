const HASH = /^(a_)?[a-f0-9]{8,64}$/;

function Circle({ src, label, size }) {
  return (
    <span className="avatar" style={{ width: size, height: size }} aria-hidden="true">
      {src ? <img src={src} alt="" width={size} height={size} loading="lazy" referrerPolicy="no-referrer" /> : label}
    </span>
  );
}

export function GuildIcon({ guild, size = 44 }) {
  const ok = guild.icon && HASH.test(guild.icon);
  const src = ok ? `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=${size * 2}` : null;
  return <Circle src={src} label={(guild.name || '?').slice(0, 1).toUpperCase()} size={size} />;
}

export function UserAvatar({ user, size = 36 }) {
  const ok = user.avatar && HASH.test(user.avatar);
  const src = ok ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=${size * 2}` : null;
  return <Circle src={src} label={(user.globalName || user.username || '?').slice(0, 1).toUpperCase()} size={size} />;
}
