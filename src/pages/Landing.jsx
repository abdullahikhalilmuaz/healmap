import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { hospitalService } from "../services/hospitalService";
import "./Landing.css";

const CATEGORIES = [
  { key: "all", label: "All", icon: "🏥" },
  { key: "hospital", label: "General", icon: "🩺" },
  { key: "specialist", label: "Specialist", icon: "🩸" },
  { key: "pharmacy", label: "Pharmacy", icon: "💊" },
  { key: "clinic", label: "Clinic", icon: "🧑‍⚕️" },
  { key: "emergency", label: "Emergency", icon: "🚑" },
];

const Landing = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ total: 0 });
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const data = await hospitalService.list({ limit: 1 });
        setStats({ total: data.total || 0 });
      } catch {
        // ignore
      }
    };
    load();
  }, []);

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
      return;
    }
    setLocating(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setLocating(false);
        navigate(`/map?lat=${latitude}&lng=${longitude}&nearby=1`);
      },
      (err) => {
        setLocating(false);
        setError(
          err.code === 1
            ? "Location permission denied. We'll show you all hospitals instead."
            : "Could not get your location."
        );
        navigate("/map");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const goCategory = (key) => {
    if (key === "all") navigate("/hospitals");
    else navigate(`/hospitals?type=${key}`);
  };

  return (
    <div className="landing">
      {/* HERO */}
      <section className="hero">
        <div className="hero-bg" />
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="hero-eyebrow">– Better Health, Closer to You.</span>
            <h1 className="hero-title">
              Find Hospitals <br />
              <span className="gradient-text">Near You</span>
            </h1>
            <p className="hero-sub">
              Locate the nearest hospitals, get directions, check reviews and
              access emergency services — all in one place.
            </p>

            <div className="hero-search">
              <button
                className="hero-search-input"
                onClick={useMyLocation}
                disabled={locating}
              >
                <span className="pin">📍</span>
                <span>{locating ? "Getting your location..." : "Use your current location"}</span>
              </button>
              <button
                className="hero-search-btn"
                onClick={useMyLocation}
                disabled={locating}
                aria-label="Find near me"
              >
                ➜
              </button>
            </div>

            <div className="hero-categories">
              {CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  className="category-chip"
                  onClick={() => goCategory(c.key)}
                >
                  <span className="chip-icon">{c.icon}</span>
                  {c.label}
                </button>
              ))}
            </div>

            {error && <p className="hero-error">{error}</p>}

            <div className="hero-stats">
              <div className="stat-item">
                <span className="stat-icon">🏥</span>
                <div>
                  <div className="stat-value">{stats.total}+</div>
                  <div className="stat-label">Hospitals & Clinics</div>
                </div>
              </div>
              <div className="stat-item">
                <span className="stat-icon">👥</span>
                <div>
                  <div className="stat-value">10K+</div>
                  <div className="stat-label">Happy Users</div>
                </div>
              </div>
              <div className="stat-item">
                <span className="stat-icon">⭐</span>
                <div>
                  <div className="stat-value">4.8</div>
                  <div className="stat-label">Avg. Rating</div>
                </div>
              </div>
            </div>
          </div>

          {/* QUICK ACCESS CARD */}
          <div className="quick-card">
            <div className="quick-header">
              <span className="quick-icon">⚡</span>
              <div>
                <h3>Quick Access</h3>
                <p>Find the nearest hospital in seconds</p>
              </div>
            </div>

            <div className="quick-map">
              <div className="quick-map-bg" />
              <span className="dot dot-1" />
              <span className="dot dot-2" />
              <span className="dot dot-3" />
              <span className="dot dot-4" />
              <span className="dot dot-5" />
              <span className="dot user-dot" />
            </div>

            <button className="quick-cta" onClick={useMyLocation}>
              Find Nearest Hospital →
            </button>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="features container">
        <h2 className="section-title">Everything you need in one place</h2>
        <div className="features-grid">
          <Link to="/map" className="feature-card">
            <span className="feature-icon">🗺️</span>
            <h3>Interactive Map</h3>
            <p>Explore hospitals on a live map with filters and directions.</p>
          </Link>
          <Link to="/emergency" className="feature-card feature-emergency">
            <span className="feature-icon">🚑</span>
            <h3>Emergency Locator</h3>
            <p>One tap finds the nearest emergency facility and routes you there.</p>
          </Link>
          <Link to="/hospitals" className="feature-card">
            <span className="feature-icon">🔍</span>
            <h3>Smart Search</h3>
            <p>Search by name, department, city, or specialization.</p>
          </Link>
          <Link to="/hospitals" className="feature-card">
            <span className="feature-icon">⭐</span>
            <h3>Reviews & Ratings</h3>
            <p>Read real experiences before you choose a hospital.</p>
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Landing;
