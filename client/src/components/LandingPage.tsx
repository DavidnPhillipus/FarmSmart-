import { useEffect, useState } from 'react';
import { FaSeedling } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import "./LandingPage.css";
import digitalFarmerImg from '../assets/digitalfarmer.jpg';
import whyChooseImg from '../assets/whychoose.jpeg';

const LandingPage = () => {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.body.classList.toggle('landing-menu-open', menuOpen);
    return () => document.body.classList.remove('landing-menu-open');
  }, [menuOpen]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 900) setMenuOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const closeMenu = () => setMenuOpen(false);

  const go = (path: string) => {
    closeMenu();
    navigate(path);
  };

  return (
    <div className="landing">
      {/* ===== NAVBAR ===== */}
      <nav className={`navbar ${menuOpen ? 'is-open' : ''}`}>
        <div className="nav-bar-inner">
          <a href="#home" className="logo" onClick={closeMenu}>
            <FaSeedling className="logo-icon" aria-hidden="true" />
            <span>FarmSmart</span>
          </a>

          <button
            type="button"
            className={`nav-toggle ${menuOpen ? 'is-open' : ''}`}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="landing-nav-panel"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>

          <div className="nav-desktop">
            <ul className="nav-links">
              <li><a href="#home">Home</a></li>
              <li><a href="#about">About</a></li>
              <li><a href="#features">Features</a></li>
              <li><a href="#why">Why FarmSmart</a></li>
            </ul>
            <div className="nav-buttons">
              <button type="button" className="nav-btn nav-btn-outline" onClick={() => go('/login')}>Login</button>
              <button type="button" className="nav-btn nav-btn-primary" onClick={() => go('/register')}>Register</button>
            </div>
          </div>
        </div>

        <div
          className={`nav-backdrop ${menuOpen ? 'show' : ''}`}
          onClick={closeMenu}
          aria-hidden={!menuOpen}
        />

        <div
          id="landing-nav-panel"
          className={`nav-panel ${menuOpen ? 'show' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
        >
          <div className="nav-panel-header">
            <span className="logo">
              <FaSeedling className="logo-icon" aria-hidden="true" />
              <span>FarmSmart</span>
            </span>
            <button type="button" className="nav-panel-close" onClick={closeMenu} aria-label="Close menu">
              ✕
            </button>
          </div>
          <ul className="nav-panel-links">
            <li><a href="#home" onClick={closeMenu}>Home</a></li>
            <li><a href="#about" onClick={closeMenu}>About</a></li>
            <li><a href="#features" onClick={closeMenu}>Features</a></li>
            <li><a href="#why" onClick={closeMenu}>Why FarmSmart</a></li>
          </ul>
          <div className="nav-panel-actions">
            <button type="button" className="nav-btn nav-btn-outline" onClick={() => go('/login')}>Login</button>
            <button type="button" className="nav-btn nav-btn-primary" onClick={() => go('/register')}>Register</button>
          </div>
        </div>
      </nav>

      {/* ===== HERO SECTION ===== */}
      <section className="hero" id="home">
        <div className="hero-content">
          <h1>Manage. Track. Sell. All in One Place.</h1>
          <p>
            FarmSmart helps farmers organize their produce and livestock,
            manage their farms efficiently, and reach the right buyers —
            while giving buyers a trusted, transparent way to find quality
            products directly from farms.
          </p>
          <div className="hero-buttons">
            <button type="button" className="btn btn-primary" onClick={() => navigate('/register')}>Start as a Farmer</button>
            <button type="button" className="btn btn-outline" onClick={() => navigate('/register')}>Explore as a Buyer</button>
          </div>
        </div>
        <div className="hero-image">
          <img
            src={digitalFarmerImg}
            alt="Digital Farmer"
          />
        </div>
      </section>

      {/* ===== ABOUT SECTION ===== */}
      <section className="about" id="about">
        <div className="about-image">
          <img
            src="https://images.pexels.com/photos/265216/pexels-photo-265216.jpeg"
            alt="Fresh produce"
          />
        </div>
        <div className="about-text">
          <h2>About FarmSmart</h2>
          <p>
            FarmSmart is an intelligent farm management and marketplace
            platform designed to simplify agriculture. From recording
            inventory to tracking harvests and connecting with buyers,
            FarmSmart ensures farmers have everything they need in one place.
          </p>
          <p>
            <strong>Our Mission:</strong> To empower farmers with smart
            technology, enhance transparency in agriculture, and connect
            producers directly with the markets that need them most.
          </p>
        </div>
      </section>

      {/* ===== FEATURES SECTION ===== */}
      <section className="features" id="features">
        <h2>Features</h2>
        <div className="feature-grid">
          <div className="feature-card">
            
            <h3>For Farmers</h3>
            <ul>
              <li>Track crops and livestock in real time.</li>
              <li>Monitor harvests, stock levels, and sales.</li>
              <li>Access insights to optimize production.</li>
            </ul>
          </div>
          <div className="feature-card">
            
            <h3>For Buyers</h3>
            <ul>
              <li>Browse and buy farm products easily.</li>
              <li>Filter by product type, category, and price.</li>
              <li>Connect directly with local farmers.</li>
            </ul>
          </div>
          <div className="feature-card">
            
            <h3>For Everyone</h3>
            <ul>
              <li>Secure accounts and real-time dashboards.</li>
              <li>Modern design accessible on all devices.</li>
              <li>Seamless transactions and records.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section className="how" id="how">
        <h2>How It Works</h2>
        <div className="steps">
          <div className="step">
            <span className="step-number">1</span>
            <h3>Register</h3>
            <p>Create your account as a Farmer or Buyer.</p>
          </div>
          <div className="step">
            <span className="step-number">2</span>
            <h3>Add Products</h3>
            <p>Farmers add crops or livestock with details.</p>
          </div>
          <div className="step">
            <span className="step-number">3</span>
            <h3>Browse & Buy</h3>
            <p>Buyers browse listings and make purchases.</p>
          </div>
          <div className="step">
            <span className="step-number">4</span>
            <h3>Track Progress</h3>
            <p>Monitor sales and farm progress via dashboard.</p>
          </div>
        </div>
      </section>

      {/* ===== WHY FARMSMART ===== */}
      <section className="why" id="why">
        <div className="why-text">
          <h2>Why Choose FarmSmart?</h2>
          <p>
            FarmSmart isn't just a marketplace — it's a farm management partner.
            We help farmers understand their production, reach buyers faster,
            and reduce waste through smart tracking. Buyers enjoy fresher,
            direct-from-farm produce with transparency and trust.
          </p>
          <ul>
            <li>Digital farm record management</li>
            <li>Transparent buyer-seller relationships</li>
            <li>Data-driven insights for better decisions</li>
            <li>Trusted, secure transactions</li>
          </ul>
        </div>
        <div className="why-image">
          <img
            src={whyChooseImg}
            alt="Why Choose FarmSmart"
          />
        </div>
      </section>

      {/* ===== CTA SECTION ===== */}
      <section className="cta" id="contact">
        <div className="cta-content">
          <h2>Ready to get started?</h2>
          <p>Join FarmSmart today and connect with the agricultural community.</p>
          <div className="cta-buttons">
            <button type="button" className="btn btn-primary" onClick={() => navigate('/register')}>Get Started</button>
            <button type="button" className="btn btn-outline" onClick={() => navigate('/login')}>Sign In</button>
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer>
        <p>© 2025 FarmSmart. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default LandingPage;
