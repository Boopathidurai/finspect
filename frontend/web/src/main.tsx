import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

function App() {
  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="FinSpect home">
          <span className="brand-mark" aria-hidden="true">F</span>
          <span>FinSpect</span>
        </a>
        <span className="privacy-label"><span aria-hidden="true">●</span> Private by design</span>
      </header>

      <section className="welcome" id="home" aria-labelledby="welcome-title">
        <p className="eyebrow">YOUR SPENDING, MADE CLEAR</p>
        <h1 id="welcome-title">Know what keeps<br />coming back.</h1>
        <p className="intro">Review recurring charges and billing changes with clear evidence. You stay in control of every decision.</p>
        <div className="actions">
          <button className="primary" type="button" disabled>Start with a sample <span aria-hidden="true">↗</span></button>
          <p className="availability">Sample review is coming soon.</p>
        </div>
      </section>

      <section className="features" aria-label="How FinSpect helps">
        <article><span className="feature-number">01</span><h2>Spot the pattern</h2><p>See recurring payments grouped into a readable timeline.</p></article>
        <article><span className="feature-number">02</span><h2>Understand the change</h2><p>Review unusual amounts with the transactions that explain them.</p></article>
        <article><span className="feature-number">03</span><h2>Stay in control</h2><p>Findings are suggestions for review, never financial decisions.</p></article>
      </section>

      <footer><span>FinSpect</span><span>Built for clarity. Designed for privacy.</span></footer>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
)
