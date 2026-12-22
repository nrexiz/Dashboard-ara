import { useState } from 'react';

const HASH = /^(a_)?[a-f0-9]{8,64}$/;

function Circle({ src, label, size }) {
  const [failed, setFailed] = useState(null);
  return (
    <span className="avatar" style={{ width: size, height: size }} aria-hidden="true">
      {src && failed !== src ? <img src={src} alt="" width={size} height={size} loading="lazy" onError={() => setFailed(src)} /> : label}
    </span>
  );
}

export function GuildIcon({ guild, size = 44 }) {
  const ok = guild.icon && HASH.test(guild.icon);
  const src = ok ? `/cdn/icons/${guild.id}/${guild.icon}.png?size=${size * 2}` : null;
  return <Circle src={src} label={(guild.name || '?').slice(0, 1).toUpperCase()} size={size} />;
}

export function UserAvatar({ user, size = 36 }) {
  const ok = user.avatar && HASH.test(user.avatar);
  const src = ok ? `/cdn/avatars/${user.id}/${user.avatar}.png?size=${size * 2}` : null;
  return <Circle src={src} label={(user.globalName || user.username || '?').slice(0, 1).toUpperCase()} size={size} />;
}
