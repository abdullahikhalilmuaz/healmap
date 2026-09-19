import { useEffect, useState } from "react";
import { adminService } from "../../services/adminService";
import Loader from "../../components/common/Loader";
import "./Admin.css";

const ManageReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const d = await adminService.reviews(status || undefined);
      setReviews(d.reviews || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const moderate = async (id, newStatus) => {
    try {
      await adminService.moderateReview(id, newStatus);
      setReviews((list) =>
        list.map((r) => (r._id === id ? { ...r, status: newStatus } : r))
      );
    } catch (err) {
      alert(err.message);
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this review?")) return;
    try {
      await adminService.deleteReview(id);
      setReviews((list) => list.filter((r) => r._id !== id));
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="admin container">
      <div className="admin-head">
        <div>
          <h1>Moderate Reviews</h1>
          <p className="text-muted">{reviews.length} reviews shown</p>
        </div>
        <div className="admin-filters">
          <button
            className={`btn ${status === "" ? "btn-primary" : "btn-outline"} small`}
            onClick={() => setStatus("")}
          >
            All
          </button>
          <button
            className={`btn ${status === "pending" ? "btn-primary" : "btn-outline"} small`}
            onClick={() => setStatus("pending")}
          >
            Pending
          </button>
          <button
            className={`btn ${status === "approved" ? "btn-primary" : "btn-outline"} small`}
            onClick={() => setStatus("approved")}
          >
            Approved
          </button>
          <button
            className={`btn ${status === "rejected" ? "btn-primary" : "btn-outline"} small`}
            onClick={() => setStatus("rejected")}
          >
            Rejected
          </button>
        </div>
      </div>

      {loading ? (
        <Loader />
      ) : reviews.length === 0 ? (
        <div className="empty-state">
          <p className="text-muted">No reviews found.</p>
        </div>
      ) : (
        <div className="review-mod-list">
          {reviews.map((r) => (
            <div key={r._id} className="review-mod-card">
              <div className="review-mod-head">
                <div>
                  <strong>{r.hospital?.name}</strong>
                  <p className="muted small">
                    by {r.user?.name} · {new Date(r.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span className={`status-badge status-${r.status}`}>{r.status}</span>
              </div>
              <div className="user-review-stars">
                {"★".repeat(r.rating)}
                {"☆".repeat(5 - r.rating)}
              </div>
              <p>{r.comment}</p>
              <div className="review-mod-actions">
                {r.status !== "approved" && (
                  <button
                    className="btn btn-primary small"
                    onClick={() => moderate(r._id, "approved")}
                  >
                    Approve
                  </button>
                )}
                {r.status !== "rejected" && (
                  <button
                    className="btn btn-outline small"
                    onClick={() => moderate(r._id, "rejected")}
                  >
                    Reject
                  </button>
                )}
                <button className="btn btn-ghost small" onClick={() => remove(r._id)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ManageReviews;
