import './index.css';
import Hero from './components/Hero';
import ValorantSection from './components/ValorantSection';
import MusicPlayer from './components/MusicPlayer';
import SecretLetter from './components/SecretLetter';

export default function App() {
  return (
    <div className="app-wrapper">
      <Hero />
      <main>
        <ValorantSection />
        <div className="divider" style={{ maxWidth: 900, margin: '0 auto 0' }} />
        <MusicPlayer />
      </main>
      <footer className="app-footer">
        <div className="section" style={{ paddingBottom: 40, textAlign: 'center' }}>
          <p className="text-xs text-muted">camiss — feito com dedicacao</p>
        </div>
      </footer>
      <SecretLetter />
    </div>
  );
}
