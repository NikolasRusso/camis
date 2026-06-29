import { useValorant } from '../hooks/useValorant';
import { useValorantAssets } from '../hooks/useValorantAssets';
import MatchCard from './MatchCard';
import './ValorantSection.css';

// Jornada com nomes em ingles para lookup na valorant-api.com
const RANK_JOURNEY = [
  { key: 'ferro',      label: 'Ferro',       color: '#8a8a8a', apiName: 'iron 1'      },
  { key: 'bronze',     label: 'Bronze',      color: '#cd7f32', apiName: 'bronze 1'    },
  { key: 'prata',      label: 'Prata',       color: '#9ba4b4', apiName: 'silver 1'    },
  { key: 'ouro',       label: 'Ouro',        color: '#d4aa40', apiName: 'gold 1'      },
  { key: 'platina',    label: 'Platina',     color: '#2fb3b3', apiName: 'platinum 1'  },
  { key: 'diamante',   label: 'Diamante',    color: '#b44eff', apiName: 'diamond 1'   },
  { key: 'ascendente', label: 'Ascendente',  color: '#2dff8d', apiName: 'ascendant 1' },
  { key: 'imortal',    label: 'Imortal',     color: '#ff4655', apiName: 'immortal 1'  },
];

function getRankJourneyIndex(rankName) {
  if (!rankName) return -1;
  const lower = rankName.toLowerCase();
  if (lower === 'unranked' || lower === 'sem rank') return -1;
  return RANK_JOURNEY.findIndex(r => lower.includes(r.key));
}

function isUnranked(rankName) {
  if (!rankName) return true;
  const lower = rankName.toLowerCase();
  return lower === 'unranked' || lower === 'sem rank' || lower.trim() === '';
}

export default function ValorantSection() {
  const { mmr, matches, loading, error, needsKey, refetch } = useValorant();
  const { getIcon } = useValorantAssets();

  const currentRankName = mmr?.currenttierpatched || null;
  const currentRR       = mmr?.ranking_in_tier ?? null;
  const peakRank        = mmr?.highest_rank?.patched_tier;

  const unranked        = isUnranked(currentRankName);
  const displayRankName = unranked ? 'Sem Rank' : (currentRankName || 'Sem Rank');

  // Icone do rank atual — usa valorant-api.com se a API nao retornou
  const apiIconUrl  = mmr?.images?.small || mmr?.images?.large;
  const rankIconUrl = apiIconUrl || (!unranked ? getIcon(currentRankName) : getIcon('unranked'));

  // Jornada: usa pico se unranked
  const journeyRankName = unranked ? (peakRank || '') : (currentRankName || '');
  const journeyIdx      = getRankJourneyIndex(journeyRankName);
  const immortalIdx     = RANK_JOURNEY.findIndex(r => r.key === 'imortal');
  const progress        = journeyIdx >= 0 ? (journeyIdx / immortalIdx) * 100 : 0;

  // HS% das partidas recentes
  let totalHs = 0, totalShots = 0;
  matches.forEach(m => {
    const p = m?.players?.all_players?.find(
      pl => pl.name?.toLowerCase() === 'camiss' && pl.tag === '122'
    );
    if (p?.stats) {
      totalHs    += p.stats.headshots  || 0;
      totalShots += (p.stats.headshots || 0) + (p.stats.bodyshots || 0) + (p.stats.legshots || 0);
    }
  });
  const hsRate = totalShots > 0 ? Math.round((totalHs / totalShots) * 100) : null;

  return (
    <section className="section valorant-section">
      <p className="section-title">Valorant</p>

      {/* API Key necessaria */}
      {needsKey && (
        <div className="valorant-needs-key glass-card glass-card--red">
          <div className="valorant-needs-key__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="32" height="32">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <div className="valorant-needs-key__content">
            <p className="font-semibold" style={{ marginBottom: 4, color: 'var(--gray-100)' }}>
              API Key necessaria
            </p>
            <p className="text-sm text-muted" style={{ marginBottom: 12 }}>
              A HenrikDev API agora exige uma chave gratuita. Adicione em{' '}
              <code className="valorant-needs-key__code">src/hooks/useValorant.js</code> na variavel{' '}
              <code className="valorant-needs-key__code">HENRIK_API_KEY</code>.
            </p>
            <ol className="valorant-needs-key__steps text-sm text-muted">
              <li>Entre no Discord: <a href="https://discord.gg/X3GaVkX2YN" target="_blank" rel="noreferrer" className="valorant-needs-key__link">discord.gg/X3GaVkX2YN</a></li>
              <li>Va no canal <strong>#get-api-key</strong> e solicite a key gratuita</li>
              <li>Cole a key no arquivo e salve</li>
            </ol>
          </div>
        </div>
      )}

      {error && (
        <div className="valorant-error glass-card">
          <div>
            <p className="text-sm" style={{ marginBottom: 4, color: 'var(--gray-200)' }}>{error}</p>
            <p className="text-xs text-muted">A API tem limite de requisicoes. Aguarde e tente novamente.</p>
          </div>
          <button className="valorant-retry" onClick={refetch}>Tentar novamente</button>
        </div>
      )}

      {/* Rank Card */}
      <div className="valorant-rank-row">
        <div className="valorant-rank-card glass-card glass-card--red fade-in-up">
          {loading ? (
            <div className="valorant-rank-loading">
              <div className="skeleton" style={{ width: 90, height: 90, borderRadius: '50%' }} />
              <div className="valorant-rank-info">
                <div className="skeleton" style={{ width: 160, height: 28, marginBottom: 8 }} />
                <div className="skeleton" style={{ width: 100, height: 16 }} />
              </div>
            </div>
          ) : mmr ? (
            <>
              <div className="valorant-rank-icon">
                {rankIconUrl
                  ? <img src={rankIconUrl} alt={displayRankName} />
                  : (
                    <div className="valorant-rank-placeholder">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="36" height="36">
                        <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                        <path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>
                      </svg>
                    </div>
                  )
                }
              </div>
              <div className="valorant-rank-info">
                <div className="valorant-rank-label-row">
                  <h2 className="valorant-rank-name">{displayRankName}</h2>
                  {unranked && (
                    <span className="valorant-unranked-badge">inicio de ato</span>
                  )}
                </div>

                {!unranked && currentRR !== null && currentRR > 0 && (
                  <p className="valorant-rr text-sm">
                    <span className="valorant-rr-number">{currentRR}</span> RR
                  </p>
                )}

                {peakRank && (
                  <div className="valorant-peak-row">
                    {getIcon(peakRank) && (
                      <img
                        src={getIcon(peakRank)}
                        alt={peakRank}
                        className="valorant-peak-icon"
                      />
                    )}
                    <p className="valorant-peak text-sm">
                      Pico: <span className="valorant-peak-value">{peakRank}</span>
                    </p>
                  </div>
                )}

                {hsRate !== null && (
                  <p className="valorant-hs text-sm">
                    Taxa de HS: <span className="valorant-hs-value">{hsRate}%</span>
                  </p>
                )}
              </div>

              <div className="valorant-goal">
                <span className="text-xs text-muted">Objetivo</span>
                {getIcon('immortal 1') && (
                  <img src={getIcon('immortal 1')} alt="Immortal" className="valorant-goal-icon" />
                )}
                <span className="valorant-goal-rank">Imortal</span>
              </div>
            </>
          ) : !error && !needsKey ? (
            <p className="text-muted text-sm">Dados nao disponiveis.</p>
          ) : null}
        </div>
      </div>

      {/* Journey Bar com icones */}
      <div className="valorant-journey glass-card fade-in-up" style={{ animationDelay: '0.2s' }}>
        <p className="text-xs text-muted" style={{ marginBottom: 20, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          {unranked && peakRank
            ? `Trajetoria ate o Imortal — pico: ${peakRank}`
            : 'Trajetoria ate o Imortal'}
        </p>

        <div className="valorant-journey-bar">
          {RANK_JOURNEY.map((rank, i) => {
            const icon = getIcon(rank.apiName);
            const isPassed  = i < journeyIdx;
            const isCurrent = i === journeyIdx;
            const isGoal    = i === immortalIdx;
            return (
              <div
                key={rank.key}
                className={`valorant-journey-step
                  ${isPassed  ? 'passed'   : ''}
                  ${isCurrent ? 'current'  : ''}
                  ${isGoal    ? 'goal'     : ''}`}
                style={{ '--rank-color': rank.color }}
              >
                <div className="valorant-journey-icon">
                  {icon
                    ? (
                      <img
                        src={icon}
                        alt={rank.label}
                        className={`valorant-journey-img ${isPassed ? 'passed' : ''} ${isCurrent ? 'current' : ''}`}
                      />
                    )
                    : <div className="valorant-journey-dot" />
                  }
                </div>
                <span className="valorant-journey-label">{rank.label}</span>
              </div>
            );
          })}
        </div>

        <div className="valorant-journey-track">
          <div className="valorant-journey-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Matches */}
      <div className="valorant-matches fade-in-up" style={{ animationDelay: '0.3s' }}>
        <p className="section-title" style={{ marginTop: 32 }}>Ultimas Partidas Ranqueadas</p>
        {loading ? (
          [0,1,2].map(i => (
            <div key={i} className="skeleton" style={{ height: 84, borderRadius: 16, marginBottom: 12 }} />
          ))
        ) : matches.length > 0 ? (
          matches.map((match, i) => (
            <MatchCard key={match?.metadata?.matchid || i} match={match} name="camiss" tag="122" index={i} />
          ))
        ) : !loading ? (
          <p className="text-muted text-sm">Nenhuma partida ranqueada encontrada nessa temporada.</p>
        ) : null}
      </div>
    </section>
  );
}
