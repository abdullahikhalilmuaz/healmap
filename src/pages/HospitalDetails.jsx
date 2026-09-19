import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { hospitalService } from "../services/hospitalService";
import { reviewService } from "../services/reviewService";
import { favoriteService } from "../services/favoriteService";
import { useAuth } from "../context/AuthContext";
import Loader from "../components/common/Loader";
import "./HospitalDetails.css";

const HospitalDetails = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [favorited, setFavorited] = useState(false);
  const [favBusy, setFavBusy] = useState(false);

  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" });
  const [reviewMsg, setReviewMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const d = await hospitalService.getBySlug(slug);
        setData(d);
        setReviews(d.reviews || []);
      } catch (err) {
        setError(err.message || "Hospital not found");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [slug]);

  if (loading) return <Loader fullScreen label="Loading hospital..." />;
  if (error || !data)
    return (
      <div className="container" style={{ padding: "80px 20px", textAlign: "center" }}>
        <h2>{error || "Hospital not found"}</h2>
        <Link to="/hospitals" className="btn btn-primary mt-3">
          Back to hospitals
        </Link>
      </div>
    );

  const { hospital, departments } = data;
  const [lng, lat] = hospital.location.coordinates;

  const img =
    hospital.images?.[0]?.url ||
    "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1600&q=70";

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
  const callUrl = `tel:${hospital.phone}`;

  const toggleFavorite = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    setFavBusy(true);
    try {
      const res = await favoriteService.toggle(hospital._id);
      setFavorited(res.favorited);
    } catch (err) {
      console.error(err);
    } finally {
      setFavBusy(false);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate("/login");
      return;
    }
    setSubmitting(true);
    setReviewMsg("");
    try {
      await reviewService.create(hospital._id, reviewForm);
      setReviewMsg("✅ Review submitted. It will appear after moderation.");
      setReviewForm({ rating: 5, comment: "" });
    } catch (err) {
      setReviewMsg("❌ " + (err.message || "Could not submit review"));
    } finally {
      setSubmitting(false);
    }
  };

  // Send the user to the map page with routing intent baked into the URL
  const routeInApp = () => {
    navigate(`/map?destSlug=${hospital.slug}&destLat=${lat}&destLng=${lng}`);
  };

  return (
    <div className="hospital-details">
      <div className="hd-hero">
        <img src={img} alt={hospital.name} />
        <div className="hd-hero-overlay" />
        <div className="container hd-hero-content">
          <Link to="/hospitals" className="back-link">
            ← Back to hospitals
          </Link>
          <div className="hd-title-row">
            <div>
              <h1>{hospital.name}</h1>
              <p className="hd-address">📍 {hospital.address}</p>
            </div>
            <div className="hd-badges">
              {hospital.verified && (
                <span className="badge-verified-static">✓ Verified</span>
              )}
              <span className={`badge-type static type-${hospital.type}`}>
                {hospital.type}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="container hd-body">
        <div className="hd-main">
          <div className="hd-quick-info">
            <div className="info-item">
              <span>⭐</span>
              <div>
                <strong>{hospital.rating ? hospital.rating.toFixed(1) : "New"}</strong>
                <small>{hospital.reviewCount} reviews</small>
              </div>
            </div>
            {hospital.hasEmergency && (
              <div className="info-item">
                <span>🚨</span>
                <div>
                  <strong>24/7 Emergency</strong>
                  <small>Always open</small>
                </div>
              </div>
            )}
            {hospital.hasParking && (
              <div className="info-item">
                <span>🅿️</span>
                <div>
                  <strong>Parking</strong>
                  <small>Available</small>
                </div>
              </div>
            )}
            {hospital.acceptsInsurance && (
              <div className="info-item">
                <span>💳</span>
                <div>
                  <strong>Insurance</strong>
                  <small>Accepted</small>
                </div>
              </div>
            )}
          </div>

          <div className="hd-card">
            <h2>About</h2>
            <p>{hospital.description || "No description provided."}</p>
          </div>

          <div className="hd-card">
            <h2>Contact</h2>
            <ul className="contact-list">
              <li>
                <span>📞</span>
                <a href={callUrl}>{hospital.phone}</a>
              </li>
              {hospital.emergencyContact && (
                <li>
                  <span>🚨</span>
                  <a href={`tel:${hospital.emergencyContact}`}>
                    {hospital.emergencyContact} (Emergency)
                  </a>
                </li>
              )}
              {hospital.email && (
                <li>
                  <span>✉️</span>
                  <a href={`mailto:${hospital.email}`}>{hospital.email}</a>
                </li>
              )}
              <li>
                <span>🕐</span>
                <span>{hospital.openingHours}</span>
              </li>
            </ul>
          </div>

          {departments?.length > 0 && (
            <div className="hd-card">
              <h2>Departments</h2>
              <div className="dept-list">
                {departments.map((d) => (
                  <div key={d._id} className="dept-chip">
                    <span>🏥</span>
                    {d.name}
                  </div>
                ))}
              </div>
            </div>
          )}

          {hospital.services?.length > 0 && (
            <div className="hd-card">
              <h2>Services</h2>
              <div className="tag-list">
                {hospital.services.map((s) => (
                  <span key={s} className="tag">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="hd-card">
            <h2>Reviews ({reviews.length})</h2>

            {user && (
              <form className="review-form" onSubmit={submitReview}>
                <div className="star-picker">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={reviewForm.rating >= n ? "star active" : "star"}
                      onClick={() => setReviewForm((f) => ({ ...f, rating: n }))}
                    >
                      ★
                    </button>
                  ))}
                </div>
                <textarea
                  placeholder="Share your experience..."
                  rows="3"
                  value={reviewForm.comment}
                  onChange={(e) =>
                    setReviewForm((f) => ({ ...f, comment: e.target.value }))
                  }
                  required
                />
                <button className="btn btn-primary" type="submit" disabled={submitting}>
                  {submitting ? "Submitting..." : "Submit review"}
                </button>
                {reviewMsg && <p className="review-msg">{reviewMsg}</p>}
              </form>
            )}

            {!user && (
              <p className="text-muted mb-2">
                <Link to="/login" style={{ color: "var(--primary)" }}>
                  Login
                </Link>{" "}
                to write a review.
              </p>
            )}

            {reviews.length === 0 ? (
              <p className="text-muted">No reviews yet. Be the first!</p>
            ) : (
              <div className="review-list">
                {reviews.map((r) => (
                  <div key={r._id} className="review-item">
                    <div className="review-avatar">
                      {r.user?.name?.[0]?.toUpperCase() || "?"}
                    </div>
                    <div className="review-body">
                      <div className="review-head">
                        <strong>{r.user?.name || "Anonymous"}</strong>
                        <span className="review-stars">
                          {"★".repeat(r.rating)}
                          {"☆".repeat(5 - r.rating)}
                        </span>
                      </div>
                      <p>{r.comment}</p>
                      <small className="muted">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="hd-side">
          <div className="hd-card sticky-card">
            <button className="btn btn-primary w-full" onClick={routeInApp}>
              🧭 Route in App
            </button>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline w-full mt-2"
            >
              🌍 Open in Google Maps
            </a>
            <a href={callUrl} className="btn btn-outline w-full mt-2">
              📞 Call Hospital
            </a>
            <button
              className="btn btn-outline w-full mt-2"
              onClick={toggleFavorite}
              disabled={favBusy}
            >
              {favorited ? "★ Saved" : "☆ Save to Favorites"}
            </button>

            <div className="mini-map">
              <div className="mini-map-inner">
                <div className="mini-pin">🏥</div>
              </div>
              <div className="mini-map-label">
                {lat.toFixed(4)}, {lng.toFixed(4)}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default HospitalDetails;
