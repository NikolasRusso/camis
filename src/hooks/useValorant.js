import { useEffect, useState, useCallback } from 'react';

const NAME = 'camiss';
const TAG = '122';
const BASE = 'https://api.henrikdev.xyz/valorant';
const TIMEOUT_MS = 12000;

// Coloque sua API key da HenrikDev aqui:
// Crie uma gratuita em: https://discord.gg/X3GaVkX2YN (servidor deles no Discord)
// ou em https://henrikdev.xyz
const HENRIK_API_KEY = 'HDEV-ca11373d-1e9a-4917-9d56-703d2eda1dfe';

function fetchWithTimeout(url, ms = TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  const headers = HENRIK_API_KEY ? { 'Authorization': HENRIK_API_KEY } : {};
  return fetch(url, { signal: controller.signal, headers })
    .finally(() => clearTimeout(timer));
}

const REGIONS_TO_TRY = ['br', 'latam', 'na', 'eu', 'ap', 'kr'];

export function useValorant() {
  const [mmr, setMmr] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [needsKey, setNeedsKey] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNeedsKey(false);

    try {
      let mmrData = null;
      let usedRegion = null;
      let gotUnauth = false;

      for (const region of REGIONS_TO_TRY) {
        try {
          const res = await fetchWithTimeout(`${BASE}/v2/mmr/${region}/${NAME}/${TAG}`);

          if (res.status === 401 || res.status === 403) {
            gotUnauth = true;
            break; // Nao tem key — para de tentar
          }

          if (res.status === 429) {
            throw new Error('Rate limit atingido. Aguarde 1 minuto.');
          }

          if (res.status === 404) continue; // nao esta nessa regiao

          const json = await res.json().catch(() => ({}));
          if (res.ok && json.data) {
            mmrData = json.data;
            usedRegion = region;
            break;
          }
        } catch (e) {
          if (e.name === 'AbortError') continue;
          if (e.message.includes('Rate limit')) throw e;
        }
      }

      if (gotUnauth) {
        setNeedsKey(true);
        setLoading(false);
        return;
      }

      let matchData = [];
      if (usedRegion) {
        try {
          const matchRes = await fetchWithTimeout(
            `${BASE}/v3/matches/${usedRegion}/${NAME}/${TAG}?filter=competitive&size=3`
          );
          if (matchRes.ok) {
            const json = await matchRes.json();
            matchData = json.data || [];
          }
        } catch (e) {
          console.warn('Partidas nao carregadas:', e.message);
        }
      }

      setMmr(mmrData);
      setMatches(matchData);

      if (!mmrData) {
        setError('Jogador nao encontrado nas regioes disponiveis.');
      }
    } catch (e) {
      console.error('Valorant fetch error:', e);
      setError(e.message || 'Falha ao carregar dados do Valorant.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  return { mmr, matches, loading, error, needsKey, refetch: fetchAll };
}
