import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { reviewService } from "../services/reviewService";
import Loader from "../components/common/Loader";
import "./Dashboard.css";

const Reviews = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reviewService
      .mine()
      .then((d) => setItems(d.reviews || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader fullScreen />;

  return (
    <div className="dashboard container">
      <h1>My Reviews</h1>
      <p className="text-muted mb-3">Reviews you have submitted</p>

      {items.length === 0 ? (
        <div className="empty-state">
          <h3>No reviews yet</h3>
          <p className="text-muted mb-2">Visit a hospital page to leave one</p>
          <Link to="/hospitals" className="btn btn-primary">
            Browse hospitals
          </Link>
        </div>
      ) : (
        <div className="review-list-user">
          {items.map((r) => (
            <div key={r._id} className="user-review-card">
              <div className="user-review-head">
                <Link to={`/hospitals/${r.hospital?.slug}`}>
                  <strong>{r.hospital?.name}</strong>
                </Link>
                <span className={`status-badge status-${r.status}`}>{r.status}</span>
              </div>
              <div className="user-review-stars">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</div>
              <p>{r.comment}</p>
              <small className="muted">
                {new Date(r.createdAt).toLocaleDateString()}
              </small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Reviews;
