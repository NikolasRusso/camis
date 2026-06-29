import { useState, useRef, useEffect, useCallback } from 'react';
import './MusicPlayer.css';

const ITUNES_SEARCH = 'https://itunes.apple.com/search';

// Module-level singleton — survives React HMR re-renders
// createMediaElementSource can NEVER be called twice on the same element
const _audio = {
  ctx: null,
  analyser: null,
  sourceCreated: false,
};

function extractColor(img) {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 8; canvas.height = 8;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, 8, 8);
    const d = ctx.getImageData(0, 0, 8, 8).data;
    let r = 0, g = 0, b = 0, count = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 128) { r += d[i]; g += d[i+1]; b += d[i+2]; count++; }
    }
    if (!count) return null;
    return `rgb(${Math.round(r/count)},${Math.round(g/count)},${Math.round(b/count)})`;
  } catch { return null; }
}

export default function MusicPlayer() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(0.12);
  const [accentColor, setAccentColor] = useState('107,0,0');
  const [miniPlayerVisible, setMiniPlayerVisible] = useState(false);

  const audioRef = useRef(null);
  const analyserRef = useRef(null);
  const canvasRef = useRef(null);
  const animFrameRef = useRef(null);
  const sectionRef = useRef(null);
  const searchTimeout = useRef(null);


  // Intersection observer for mini player
  useEffect(() => {
    if (!sectionRef.current) return;
    const obs = new IntersectionObserver(([e]) => {
      setMiniPlayerVisible(currentTrack && !e.isIntersecting);
    }, { threshold: 0 });
    obs.observe(sectionRef.current);
    return () => obs.disconnect();
  }, [currentTrack]);

  const searchTracks = useCallback(async (q) => {
    if (!q.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(
        `${ITUNES_SEARCH}?term=${encodeURIComponent(q)}&media=music&limit=20&country=BR`
      );
      const json = await res.json();
      const tracks = (json.results || []).filter(t => t.previewUrl);
      setResults(tracks);
    } catch (e) {
      console.error(e);
    } finally {
      setSearching(false);
    }
  }, []);

  const handleSearchInput = (e) => {
    const val = e.target.value;
    setQuery(val);
    clearTimeout(searchTimeout.current);
    if (val.trim().length > 2) {
      searchTimeout.current = setTimeout(() => searchTracks(val), 500);
    } else if (!val.trim()) {
      setResults([]);
    }
  };

  // Setup audio context + analyser using module-level singleton
  // This ensures createMediaElementSource is called at most ONCE per audio element
  const ensureAudioSetup = useCallback((audioEl) => {
    if (!audioEl) return;
    if (!_audio.ctx) {
      _audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (_audio.ctx.state === 'suspended') {
      _audio.ctx.resume();
    }
    if (!_audio.sourceCreated) {
      try {
        const source = _audio.ctx.createMediaElementSource(audioEl);
        _audio.analyser = _audio.ctx.createAnalyser();
        _audio.analyser.fftSize = 128;
        source.connect(_audio.analyser);
        _audio.analyser.connect(_audio.ctx.destination);
        _audio.sourceCreated = true;
        // Keep ref in sync for visualizer
        analyserRef.current = _audio.analyser;
      } catch (e) {
        console.warn('Audio source already created:', e.message);
        _audio.sourceCreated = true;
        analyserRef.current = _audio.analyser;
      }
    } else {
      // Already created — just sync ref
      analyserRef.current = _audio.analyser;
    }
  }, []);

  const startVisualizer = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    const draw = () => {
      if (!analyserRef.current) return;
      const data = new Uint8Array(analyserRef.current.frequencyBinCount);
      analyserRef.current.getByteFrequencyData(data);
      drawCanvas(data);
      animFrameRef.current = requestAnimationFrame(draw);
    };
    draw();
  }, []);

  const stopVisualizer = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  const drawCanvas = (data) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const bars = data.length;
    const barW = W / bars;
    for (let i = 0; i < bars; i++) {
      const val = data[i] / 255;
      const barH = val * H * 0.9;
      const alpha = 0.3 + val * 0.7;
      const sat = 60 + val * 40;
      const lig = 20 + val * 35;
      ctx.fillStyle = `hsla(0,${sat}%,${lig}%,${alpha})`;
      const x = i * barW;
      const y = H - barH;
      const radius = barW * 0.3;
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + barW - radius, y);
      ctx.quadraticCurveTo(x + barW, y, x + barW, y + radius);
      ctx.lineTo(x + barW, H);
      ctx.lineTo(x, H);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.fill();
    }
  };

  const playTrack = useCallback(async (track) => {
    if (!audioRef.current) return;

    const isSame = currentTrack?.trackId === track.trackId;

    if (isSame && isPlaying) {
      audioRef.current.pause();
      _audio.ctx?.suspend();
      setIsPlaying(false);
      stopVisualizer();
      return;
    }

    if (isSame && !isPlaying) {
      await _audio.ctx?.resume();
      await audioRef.current.play();
      setIsPlaying(true);
      startVisualizer();
      return;
    }

    // New track
    setCurrentTrack(track);
    setIsPlaying(false);
    setProgress(0);
    stopVisualizer();

    // Change src — reset to beginning
    audioRef.current.src = '';
    audioRef.current.src = track.previewUrl;
    audioRef.current.volume = volume;
    audioRef.current.currentTime = 0;
    audioRef.current.load();

    // Setup analyser using singleton (safe to call multiple times)
    ensureAudioSetup(audioRef.current);

    // Resume context if suspended
    if (_audio.ctx?.state === 'suspended') {
      await _audio.ctx.resume();
    }

    try {
      await audioRef.current.play();
      setIsPlaying(true);
      startVisualizer();
    } catch (e) {
      console.error('Play error:', e);
    }
  }, [currentTrack, isPlaying, volume, ensureAudioSetup, startVisualizer, stopVisualizer]);

  // Audio events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => {
      if (audio.duration) setProgress((audio.currentTime / audio.duration) * 100);
    };
    const onEnded = () => {
      setIsPlaying(false);
      setProgress(0);
      stopVisualizer();
    };
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('ended', onEnded);
    };
  }, [stopVisualizer]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  const handleArtLoad = (e, track) => {
    if (track?.trackId !== currentTrack?.trackId) return;
    const color = extractColor(e.target);
    if (color) setAccentColor(color.replace('rgb(', '').replace(')', ''));
  };

  const seekTo = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = x / rect.width;
    if (audioRef.current?.duration) {
      audioRef.current.currentTime = pct * audioRef.current.duration;
    }
  };

  const artUrl = currentTrack?.artworkUrl100?.replace('100x100', '300x300');

  return (
    <section className="section music-section" ref={sectionRef}>
      <p className="section-title">Musica</p>

      <div className="music-player">
        {/* NOW PLAYING */}
        <div
          className="music-now glass-card glass-card--red"
          style={{ '--accent': `rgb(${accentColor})`, '--accent-raw': accentColor }}
        >
          {/* Album Art */}
          <div className="music-art-wrapper">
            <div className={`music-art ${isPlaying ? 'music-art--playing' : ''}`}>
              {artUrl
                ? <img
                    src={artUrl}
                    alt={currentTrack?.trackName}
                    crossOrigin="anonymous"
                    onLoad={e => handleArtLoad(e, currentTrack)}
                  />
                : <div className="music-art-placeholder">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="3" />
                      <line x1="12" y1="9" x2="12" y2="2" />
                    </svg>
                  </div>
              }
            </div>
            <div className="music-art-ring music-art-ring--1" />
            <div className="music-art-ring music-art-ring--2" />
            <div className="music-art-ring music-art-ring--3" />
          </div>

          {/* Controls */}
          <div className="music-controls-area">
            <div className="music-track-info">
              <h3 className="music-track-name">
                {currentTrack?.trackName || 'Nenhuma musica selecionada'}
              </h3>
              <p className="music-track-artist text-muted text-sm">
                {currentTrack?.artistName || 'Pesquise e clique em uma musica abaixo'}
              </p>
              {currentTrack?.collectionName && (
                <p className="music-track-album text-xs text-muted">{currentTrack.collectionName}</p>
              )}
            </div>

            <canvas ref={canvasRef} className="music-visualizer-canvas" width={400} height={50} />

            <div className="music-progress" onClick={seekTo}>
              <div className="music-progress-track">
                <div className="music-progress-fill" style={{ width: `${progress}%` }} />
                <div className="music-progress-thumb" style={{ left: `${progress}%` }} />
              </div>
            </div>

            <div className="music-buttons">
              <button
                className="music-btn music-btn--play"
                onClick={() => currentTrack && playTrack(currentTrack)}
                disabled={!currentTrack}
              >
                {isPlaying
                  ? <svg viewBox="0 0 24 24" fill="currentColor" width="28" height="28">
                      <rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>
                    </svg>
                  : <svg viewBox="0 0 24 24" fill="currentColor" width="28" height="28">
                      <polygon points="5 3 19 12 5 21 5 3"/>
                    </svg>
                }
              </button>

              <div className="music-volume">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
                </svg>
                <input
                  type="range" min="0" max="1" step="0.01"
                  value={volume}
                  onChange={e => setVolume(parseFloat(e.target.value))}
                  className="music-volume-slider"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="music-search-area">
          <div className="music-search-bar glass-card">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="music-search-icon">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              type="text"
              placeholder="Pesquise artistas, musicas, albuns..."
              value={query}
              onChange={handleSearchInput}
              onKeyDown={e => e.key === 'Enter' && searchTracks(query)}
              className="music-search-input"
            />
            {searching && <div className="music-search-spinner" />}
          </div>

          {/* Empty state */}
          {results.length === 0 && !searching && (
            <div className="music-empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" width="48" height="48">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <p>Digite o nome de uma musica ou artista para comecar</p>
            </div>
          )}

          {/* Results Grid */}
          {results.length > 0 && (
            <div className="music-results-grid">
              {results.map((track, i) => (
                <button
                  key={track.trackId}
                  className={`music-result-card ${currentTrack?.trackId === track.trackId ? 'music-result-card--active' : ''}`}
                  onClick={() => playTrack(track)}
                  style={{ animationDelay: `${i * 0.04}s` }}
                >
                  <div className="music-result-art">
                    <img src={track.artworkUrl100} alt={track.trackName} loading="lazy" />
                    <div className="music-result-overlay">
                      {currentTrack?.trackId === track.trackId && isPlaying
                        ? <MusicBars />
                        : <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                            <polygon points="5 3 19 12 5 21 5 3"/>
                          </svg>
                      }
                    </div>
                  </div>
                  <div className="music-result-info">
                    <span className="music-result-name">{track.trackName}</span>
                    <span className="music-result-artist text-xs text-muted">{track.artistName}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <audio ref={audioRef} crossOrigin="anonymous" preload="none" />

      {/* Mini Player */}
      {currentTrack && miniPlayerVisible && (
        <div className="music-mini-player" style={{ '--accent': `rgb(${accentColor})` }}>
          <img src={currentTrack.artworkUrl100} alt={currentTrack.trackName} className="music-mini-art" />
          <div className="music-mini-info">
            <span className="music-mini-name font-medium">{currentTrack.trackName}</span>
            <span className="music-mini-artist text-xs text-muted">{currentTrack.artistName}</span>
          </div>
          <button className="music-btn music-btn--mini" onClick={() => playTrack(currentTrack)}>
            {isPlaying
              ? <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                  <rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>
                </svg>
              : <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                  <polygon points="5 3 19 12 5 21 5 3"/>
                </svg>
            }
          </button>
        </div>
      )}
    </section>
  );
}

function MusicBars() {
  return (
    <div className="music-playing-bars">
      {[1,2,3,4].map(i => (
        <div key={i} className="music-playing-bar" style={{ animationDelay: `${i * 0.12}s` }} />
      ))}
    </div>
  );
}
