import { useState, useEffect } from 'react';
import './SecretLetter.css';

export default function SecretLetter() {
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState('');
  // 0 = locked, 1 = envelope closed, 2 = envelope opening, 3 = letter reading
  const [readState, setReadState] = useState(0);

  const handleOpen = () => {
    setIsOpen(true);
  };

  const handleClose = () => {
    setIsOpen(false);
    setPassword('');
    setReadState(0);
  };

  const checkPassword = (e) => {
    e.preventDefault();
    if (password.trim() === 'oivocepodemedaroblox') {
      setReadState(1); // Show closed envelope
    } else {
      setPassword('');
    }
  };

  const openEnvelope = () => {
    if (readState !== 1) return;
    setReadState(2); // Start animation
    setTimeout(() => {
      setReadState(3); // Show full letter
    }, 2000); // 2 seconds for the animation to finish
  };

  return (
    <>
      <button className="secret-trigger" onClick={handleOpen} title="Segredo..." />

      {isOpen && (
        <div className="secret-overlay">
          <button className="secret-close" onClick={handleClose}>&times;</button>
          
          {readState === 0 && (
            <form className="secret-password-box fade-in-up" onSubmit={checkPassword}>
              <p style={{ color: 'var(--gray-300)', fontSize: '0.9rem', marginBottom: '8px' }}>
                Acesso restrito. Qual a senha?
              </p>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="********"
                autoFocus
              />
              <button type="submit" style={{ display: 'none' }}>Entrar</button>
            </form>
          )}

          {(readState === 1 || readState === 2) && (
            <div className={`envelope-wrapper ${readState === 2 ? 'is-opening' : 'pulse-anim'}`} onClick={openEnvelope}>
              <div className="envelope-back"></div>
              <div className="envelope-letter-preview">
                <div className="preview-text"></div>
                <div className="preview-text short"></div>
              </div>
              <div className="envelope-pocket"></div>
              <div className="envelope-flap"></div>
              <div className="envelope-seal">♥</div>
              {readState === 1 && <p className="click-to-open">Clique para abrir</p>}
            </div>
          )}

          {readState === 3 && (
            <div className="secret-letter-container">
              <div className="floating-hearts">
                {Array.from({ length: 15 }).map((_, i) => (
                  <span key={i} className="floating-heart" style={{
                    left: `${Math.random() * 100}%`,
                    animationDelay: `${Math.random() * 5}s`,
                    animationDuration: `${10 + Math.random() * 10}s`
                  }}>♥</span>
                ))}
              </div>

              <div className="letter-content">
                <div className="letter-header">
                  <span className="heart-icon">♥</span>
                  <h1 className="letter-title">Camily</h1>
                  <div className="letter-divider">✦</div>
                </div>

                <div className="letter-body">
                  <p>
                    Quero ser <span className="cursive-highlight">sincero e claro</span> com você — você é muito especial pra mim. 
                    Tanto que ocupa todos os meus pensamentos, sem exceção.
                  </p>
                  <p>
                    Você é o <span className="cursive-highlight">amor da minha vida</span> e a mulher mais deslumbrante que já conheci. A mais perfeita. Você me faz muito bem, e cada coisinha sua vai mudando algo em mim — sempre para melhor.
                  </p>
                  <p>
                    Desde que você apareceu, tudo ganhou mais cor. Os dias parecem mais leves e até as músicas que eu ouço parecem falar de nós. Você é o meu porto seguro, a minha paz no meio do caos, e a razão do meu sorriso mais bobo e sincero. Cada detalhe seu me fascina. O seu jeito de falar, o seu olhar, a sua companhia. 
                  </p>
                  <p>
                    Eu não quero só o agora com você, eu quero todos os amanhãs que o destino puder nos dar. Você ocupa meus sonhos, meu coração inteiro. Obrigado por isso, de verdade.
                  </p>
                  <p>
                    Aguardo o dia em que vou poder te ter nos meus braços.
                  </p>
                  <p className="cursive-highlight" style={{ fontSize: '1.6rem', marginTop: '24px', textAlign: 'center' }}>
                    Um dia eu vou te roubar só pra mim.
                  </p>
                  
                  <p style={{ marginTop: '24px' }}>Eu te amo ♥</p>
                </div>

                <div className="letter-note">
                  <div className="note-header">
                    <span className="note-icon">📝</span>
                    <span className="note-title">BILHETINHO</span>
                  </div>
                  <p className="cursive-text">
                    Camily, você faz meu coração acelerar só de pensar em você. Não sei explicar direito, mas é aquela sensação que fica — no peito, na cabeça, em todo lugar. Obrigado por existir, por ser tão você. Não consigo imaginar minha vida sem seu sorriso. Te amo mais do que as palavras conseguem dizer.
                  </p>
                </div>

                <div className="letter-footer">
                  <span className="footer-small">COM TODO AMOR</span>
                  <span className="cursive-highlight" style={{ fontSize: '2rem' }}>para sempre seu</span>
                  <span className="footer-signature">— Nikolas ♥</span>
                </div>

                <div className="hearts-footer">
                  ♥ ♥ ♥ ♥ ♥
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
