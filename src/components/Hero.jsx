import { useLanyard } from '../hooks/useLanyard';
import './Hero.css';

const STATUS_COLORS = {
  online: '#22c55e',
  idle: '#f59e0b',
  dnd: '#ef4444',
  offline: '#6b7280',
};

const STATUS_LABELS = {
  online: 'Online',
  idle: 'Ausente',
  dnd: 'Ocupada',
  offline: 'Offline',
};

export default function Hero() {
  const { data, loading } = useLanyard();

  const discordUser = data?.discord_user;
  const status = data?.discord_status || 'offline';

  const avatarUrl = discordUser
    ? `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.webp?size=256`
    : null;

  const avatarDecoration = discordUser?.avatar_decoration_data?.asset
    ? `https://cdn.discordapp.com/avatar-decoration-presets/${discordUser.avatar_decoration_data.asset}.png`
    : null;

  const username = discordUser?.global_name || discordUser?.username || 'camiss';

  return (
    <header className="hero fade-in-up">
      <div className="hero__bg-line" />
      <div className="hero__content">
        {/* Avatar */}
        <div className="hero__avatar-wrapper">
          {loading ? (
            <div className="hero__avatar skeleton" />
          ) : (
            <div className="hero__avatar-container">
              <img
                className="hero__avatar"
                src={avatarUrl || 'https://cdn.discordapp.com/embed/avatars/0.png'}
                alt={username}
                onError={e => { e.target.src = 'https://cdn.discordapp.com/embed/avatars/0.png'; }}
              />
              {avatarDecoration && (
                <img
                  className="hero__avatar-decoration"
                  src={avatarDecoration}
                  alt="decoration"
                />
              )}
              <span
                className="hero__status-dot"
                style={{ background: STATUS_COLORS[status] }}
              />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="hero__info">
          <div className="hero__name-row">
            {loading ? (
              <div className="skeleton" style={{ width: 160, height: 36, borderRadius: 8 }} />
            ) : (
              <h1 className="hero__name">{username}</h1>
            )}
          </div>

          <div className="hero__status-row">
            <span
              className="hero__status-badge"
              style={{ '--status-color': STATUS_COLORS[status] }}
            >
              <span className="hero__status-ping" style={{ background: STATUS_COLORS[status] }} />
              {STATUS_LABELS[status]}
            </span>

            {data?.activities?.find(a => a.type === 4) && (
              <span className="hero__custom-status text-muted text-sm">
                {data.activities.find(a => a.type === 4).state}
              </span>
            )}
          </div>

          {/* Playing activity */}
          {data?.activities?.find(a => a.type === 0) && (
            <div className="hero__activity glass-card">
              <span className="hero__activity-label text-xs text-muted">Jogando</span>
              <span className="hero__activity-name font-semibold">
                {data.activities.find(a => a.type === 0).name}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Decorative line */}
      <div className="hero__bottom-line" />
    </header>
  );
}
