import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminService } from "../../services/adminService";
import Loader from "../../components/common/Loader";
import "./Admin.css";

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [top, setTop] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      adminService.stats(),
      adminService.topHospitals().catch(() => ({ hospitals: [] })),
    ])
      .then(([s, t]) => {
        setStats(s.stats);
        setTop(t.hospitals || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader fullScreen />;

  return (
    <div className="admin container">
      <div className="admin-head">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="text-muted">Good morning, Admin 👋</p>
        </div>
        <div className="admin-links">
          <Link to="/admin/hospitals" className="btn btn-outline">
            🏥 Hospitals
          </Link>
          <Link to="/admin/users" className="btn btn-outline">
            👥 Users
          </Link>
          <Link to="/admin/reviews" className="btn btn-outline">
            📝 Reviews
          </Link>
        </div>
      </div>

      <div className="admin-stat-grid">
        <div className="admin-stat">
          <span className="admin-stat-icon">🏥</span>
          <div className="admin-stat-value">{stats.totalHospitals}</div>
          <div className="admin-stat-label">Total Hospitals</div>
        </div>
        <div className="admin-stat">
          <span className="admin-stat-icon">👥</span>
          <div className="admin-stat-value">{stats.totalUsers}</div>
          <div className="admin-stat-label">Registered Users</div>
        </div>
        <div className="admin-stat">
          <span className="admin-stat-icon">⭐</span>
          <div className="admin-stat-value">{stats.totalReviews}</div>
          <div className="admin-stat-label">Total Reviews</div>
        </div>
        <div className="admin-stat">
          <span className="admin-stat-icon">⏳</span>
          <div className="admin-stat-value">{stats.pendingReviews}</div>
          <div className="admin-stat-label">Pending Moderation</div>
        </div>
        <div className="admin-stat">
          <span className="admin-stat-icon">✅</span>
          <div className="admin-stat-value">{stats.verifiedHospitals}</div>
          <div className="admin-stat-label">Verified Hospitals</div>
        </div>
        <div className="admin-stat">
          <span className="admin-stat-icon">🚑</span>
          <div className="admin-stat-value">{stats.totalEmergency}</div>
          <div className="admin-stat-label">Emergency Requests</div>
        </div>
      </div>

      <div className="admin-section">
        <h2>Top Rated Hospitals</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Hospital</th>
                <th>Type</th>
                <th>Rating</th>
                <th>Reviews</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {top.map((h) => (
                <tr key={h._id}>
                  <td>
                    <Link to={`/hospitals/${h.slug}`}>{h.name}</Link>
                  </td>
                  <td className="capitalize">{h.type}</td>
                  <td>⭐ {h.rating?.toFixed(1) || "—"}</td>
                  <td>{h.reviewCount}</td>
                  <td>
                    {h.verified ? (
                      <span className="pill pill-success">Verified</span>
                    ) : (
                      <span className="pill pill-pending">Pending</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
