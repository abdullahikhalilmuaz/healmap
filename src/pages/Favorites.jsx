import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { favoriteService } from "../services/favoriteService";
import Loader from "../components/common/Loader";
import "./Dashboard.css";

const Favorites = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    favoriteService
      .list()
      .then((d) => setItems(d.favorites || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader fullScreen />;

  return (
    <div className="dashboard container">
      <h1>My Favorites</h1>
      <p className="text-muted mb-3">Hospitals you have saved</p>

      {items.length === 0 ? (
        <div className="empty-state">
          <h3>No favorites yet</h3>
          <p className="text-muted mb-2">Save hospitals to see them here</p>
          <Link to="/hospitals" className="btn btn-primary">
            Browse hospitals
          </Link>
        </div>
      ) : (
        <div className="fav-grid">
          {items.map((f) => (
            <Link
              key={f._id}
              to={`/hospitals/${f.hospital.slug}`}
              className="fav-card"
            >
              <div className="fav-icon">🏥</div>
              <div>
                <strong>{f.hospital.name}</strong>
                <p className="muted small">{f.hospital.address}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Favorites;
