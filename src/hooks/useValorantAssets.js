import { useEffect, useState } from 'react';

// valorant-api.com — gratuita, sem key, CORS liberado
const TIERS_URL = 'https://valorant-api.com/v1/competitivetiers';

export function useValorantAssets() {
  const [rankIcons, setRankIcons] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(TIERS_URL)
      .then(r => r.json())
      .then(json => {
        const tables = json.data || [];
        if (!tables.length) return;

        // Pega a tabela mais recente (ultimo episodio)
        const latest = tables[tables.length - 1];
        const map = {};

        (latest.tiers || []).forEach(tier => {
          if (!tier.tierName) return;
          const key = tier.tierName.toLowerCase();
          if (tier.smallIcon) map[key] = tier.smallIcon;
          if (tier.largeIcon) map[`${key}_large`] = tier.largeIcon;
        });

        setRankIcons(map);
      })
      .catch(e => console.warn('Assets de rank nao carregados:', e.message))
      .finally(() => setLoading(false));
  }, []);

  // Helper: dado o nome do rank (ex: "Gold 2", "Unranked"), retorna a URL do icone
  const getIcon = (rankName, size = 'small') => {
    if (!rankName) return null;
    const key = rankName.toLowerCase();
    return size === 'large' ? (rankIcons[`${key}_large`] || rankIcons[key] || null) : (rankIcons[key] || null);
  };

  return { rankIcons, getIcon, loading };
}
