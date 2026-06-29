import { useState } from 'react';
import './MatchCard.css';

const RANKS = [
  { name: 'Ferro', tiers: ['I','II','III'], color: '#8a8a8a' },
  { name: 'Bronze', tiers: ['I','II','III'], color: '#a06030' },
  { name: 'Prata', tiers: ['I','II','III'], color: '#9ba4b4' },
  { name: 'Ouro', tiers: ['I','II','III'], color: '#d4aa40' },
  { name: 'Platina', tiers: ['I','II','III'], color: '#2fb3b3' },
  { name: 'Diamante', tiers: ['I','II','III'], color: '#b44eff' },
  { name: 'Ascendente', tiers: ['I','II','III'], color: '#2dff8d' },
  { name: 'Imortal', tiers: ['I','II','III'], color: '#ff4655' },
  { name: 'Radiante', tiers: [''], color: '#ffe8a0' },
];

function getPlayerStats(match, name, tag) {
  if (!match?.players?.all_players) return null;
  return match.players.all_players.find(
    p => p.name?.toLowerCase() === name.toLowerCase() && p.tag?.toLowerCase() === tag.toLowerCase()
  );
}

export default function MatchCard({ match, name, tag, index }) {
  const [open, setOpen] = useState(false);

  const player = getPlayerStats(match, name, tag);
  const myTeam = player?.team?.toLowerCase() || 'blue';
  const oppTeam = myTeam === 'blue' ? 'red' : 'blue';

  const myPlayers = match?.players?.all_players?.filter(p => p.team?.toLowerCase() === myTeam) || [];
  const oppPlayers = match?.players?.all_players?.filter(p => p.team?.toLowerCase() === oppTeam) || [];

  const blueScore = match?.teams?.blue?.rounds_won ?? 0;
  const redScore = match?.teams?.red?.rounds_won ?? 0;
  const myScore = myTeam === 'blue' ? blueScore : redScore;
  const oppScore = myTeam === 'blue' ? redScore : blueScore;

  const won = myScore > oppScore;
  const acs = player?.stats?.score && match?.rounds?.length
    ? Math.round(player.stats.score / (match.rounds?.length || 1))
    : (player?.stats?.score || 0);

  const agentIcon = player?.assets?.agent?.small || player?.assets?.agent?.bust;
  const agentName = player?.character || '—';

  const hsRate = player?.stats?.headshots && player?.stats?.bodyshots !== undefined
    ? Math.round((player.stats.headshots / (player.stats.headshots + player.stats.bodyshots + (player.stats.legshots || 0))) * 100)
    : null;

  const map = match?.metadata?.map || '—';
  const mode = match?.metadata?.mode || '';
  const rr = player?.currenttier_patched ? '' : '';

  const startTime = match?.metadata?.game_start
    ? new Date(match.metadata.game_start * 1000).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' })
    : '';

  return (
    <div
      className={`match-card glass-card glass-card--red fade-in-up ${open ? 'match-card--open' : ''}`}
      style={{ animationDelay: `${index * 0.1}s` }}
    >
      {/* HEADER (always visible) */}
      <button className="match-card__header" onClick={() => setOpen(o => !o)}>
        <div className="match-card__left">
          <div className="match-card__agent">
            {agentIcon
              ? <img src={agentIcon} alt={agentName} />
              : <div className="match-card__agent-placeholder">{agentName[0]}</div>
            }
          </div>
          <div className="match-card__meta">
            <span className="match-card__agent-name font-semibold">{agentName}</span>
            <span className="text-xs text-muted">{map} — {startTime}</span>
          </div>
        </div>

        <div className="match-card__center">
          <span className={`match-card__result ${won ? 'match-card__result--win' : 'match-card__result--loss'}`}>
            {won ? 'Vitória' : 'Derrota'}
          </span>
          <span className="match-card__score">
            {myScore} — {oppScore}
          </span>
        </div>

        <div className="match-card__right">
          <div className="match-card__kda">
            <span className="font-bold">{player?.stats?.kills ?? '—'}</span>
            <span className="text-muted">/</span>
            <span style={{ color: '#ef4444' }}>{player?.stats?.deaths ?? '—'}</span>
            <span className="text-muted">/</span>
            <span>{player?.stats?.assists ?? '—'}</span>
          </div>
          <div className="match-card__acs text-sm text-muted">
            ACS <strong style={{ color: 'var(--gray-100)' }}>{acs}</strong>
            {hsRate !== null && (
              <span className="match-card__hs"> HS {hsRate}%</span>
            )}
          </div>
        </div>

        <span className={`match-card__chevron ${open ? 'match-card__chevron--open' : ''}`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </span>
      </button>

      {/* EXPANDED */}
      {open && (
        <div className="match-card__body">
          <PlayerTable players={myPlayers} label="Seu Time" highlight={`${name}#${tag}`} />
          <PlayerTable players={oppPlayers} label="Time Adversario" />
        </div>
      )}
    </div>
  );
}

function PlayerTable({ players, label, highlight }) {
  return (
    <div className="player-table">
      <div className="player-table__label text-xs text-muted">{label}</div>
      <div className="player-table__header">
        <span>Agente</span>
        <span>Jogador</span>
        <span>ACS</span>
        <span>K / D / A</span>
        <span>HS%</span>
      </div>
      {players.sort((a, b) => (b.stats?.score || 0) - (a.stats?.score || 0)).map((p, i) => {
        const pAcs = p.stats?.score && p.stats?.score > 0 ? p.stats.score : 0;
        const hsR = p.stats?.headshots !== undefined && (p.stats.headshots + p.stats.bodyshots + (p.stats.legshots || 0)) > 0
          ? Math.round(p.stats.headshots / (p.stats.headshots + p.stats.bodyshots + (p.stats.legshots || 0)) * 100)
          : null;
        const isMe = highlight && `${p.name}#${p.tag}`.toLowerCase() === highlight.toLowerCase();
        return (
          <div key={i} className={`player-table__row ${isMe ? 'player-table__row--me' : ''}`}>
            <div className="player-table__agent">
              {p.assets?.agent?.small
                ? <img src={p.assets.agent.small} alt={p.character} />
                : <span>{(p.character || '?')[0]}</span>
              }
            </div>
            <span className="player-table__name">
              {p.name}#{p.tag}
            </span>
            <span className="player-table__stat">{pAcs}</span>
            <span className="player-table__stat">
              {p.stats?.kills ?? '—'}/{p.stats?.deaths ?? '—'}/{p.stats?.assists ?? '—'}
            </span>
            <span className="player-table__stat">{hsR !== null ? `${hsR}%` : '—'}</span>
          </div>
        );
      })}
    </div>
  );
}
