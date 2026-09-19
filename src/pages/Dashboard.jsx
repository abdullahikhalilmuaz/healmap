import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { favoriteService } from "../services/favoriteService";
import { reviewService } from "../services/reviewService";
import { emergencyService } from "../services/emergencyService";
import Loader from "../components/common/Loader";
import "./Dashboard.css";

const Dashboard = () => {
  const { user } = useAuth();
  const [favs, setFavs] = useState(0);
  const [reviews, setReviews] = useState(0);
  const [emergencies, setEmergencies] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [f, r, e] = await Promise.all([
          favoriteService.list().catch(() => ({ count: 0 })),
          reviewService.mine().catch(() => ({ count: 0 })),
          emergencyService.mine().catch(() => ({ count: 0 })),
        ]);
        setFavs(f.count || 0);
        setReviews(r.count || 0);
        setEmergencies(e.count || 0);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <Loader fullScreen />;

  return (
    <div className="dashboard container">
      <div className="dash-header">
        <div>
          <h1>Hi, {user?.name?.split(" ")[0]} 👋</h1>
          <p className="text-muted">Here's a quick overview of your account</p>
        </div>
        <Link to="/map" className="btn btn-primary">
          📍 Open Map
        </Link>
      </div>

      <div className="stat-grid">
        <Link to="/favorites" className="stat-card">
          <span className="stat-card-icon">⭐</span>
          <div>
            <div className="stat-card-value">{favs}</div>
            <div className="stat-card-label">Saved hospitals</div>
          </div>
        </Link>
        <Link to="/reviews" className="stat-card">
          <span className="stat-card-icon">📝</span>
          <div>
            <div className="stat-card-value">{reviews}</div>
            <div className="stat-card-label">Your reviews</div>
          </div>
        </Link>
        <div className="stat-card">
          <span className="stat-card-icon">🚑</span>
          <div>
            <div className="stat-card-value">{emergencies}</div>
            <div className="stat-card-label">Emergency requests</div>
          </div>
        </div>
        <Link to="/hospitals" className="stat-card">
          <span className="stat-card-icon">🏥</span>
          <div>
            <div className="stat-card-value">39+</div>
            <div className="stat-card-label">Hospitals available</div>
          </div>
        </Link>
      </div>

      <div className="dash-quick">
        <h2>Quick actions</h2>
        <div className="quick-actions">
          <Link to="/hospitals" className="action-card">
            <span>🔍</span>
            <div>
              <strong>Find a hospital</strong>
              <small>Search by name, city, department</small>
            </div>
          </Link>
          <Link to="/emergency" className="action-card action-emergency">
            <span>🚨</span>
            <div>
              <strong>Emergency locator</strong>
              <small>One tap to the nearest ER</small>
            </div>
          </Link>
          <Link to="/favorites" className="action-card">
            <span>⭐</span>
            <div>
              <strong>My favorites</strong>
              <small>Hospitals you've saved</small>
            </div>
          </Link>
          <Link to="/reviews" className="action-card">
            <span>📝</span>
            <div>
              <strong>My reviews</strong>
              <small>Manage your reviews</small>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
