import { useState } from "react";
import { Link } from "react-router-dom";
import { emergencyService } from "../services/emergencyService";
import Loader from "../components/common/Loader";
import "./Emergency.css";

const Emergency = () => {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const trigger = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const data = await emergencyService.findNearest({
            lat: latitude,
            lng: longitude,
            deviceInfo: navigator.userAgent,
          });
          setResult(data);
        } catch (err) {
          setError(err.message || "No emergency facility found nearby.");
        } finally {
          setLoading(false);
        }
      },
      () => {
        setError("Location permission denied. Please allow access to continue.");
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  if (loading) return <Loader fullScreen label="Locating nearest emergency facility..." />;

  if (result) {
    const { hospital, distanceKm, etaMinutes } = result;
    const [lng, lat] = hospital.location.coordinates;
    const dir = `https://www.google.com/maps/dir/?api=1&origin=current&destination=${lat},${lng}&travelmode=driving`;

    return (
      <div className="emergency-page">
        <div className="emergency-card success">
          <div className="big-icon">🚑</div>
          <h1>Nearest Emergency Facility</h1>
          <h2>{hospital.name}</h2>
          <p className="text-muted">📍 {hospital.address}</p>

          <div className="emergency-metrics">
            <div className="metric">
              <strong>{distanceKm} km</strong>
              <small>Distance</small>
            </div>
            <div className="metric">
              <strong>{etaMinutes} min</strong>
              <small>Estimated time</small>
            </div>
          </div>

          <div className="emergency-actions">
            <a href={dir} target="_blank" rel="noopener noreferrer" className="btn btn-primary w-full">
              🧭 Start Navigation
            </a>
            <a href={`tel:${hospital.emergencyContact || hospital.phone}`} className="btn btn-danger w-full mt-2">
              📞 Call {hospital.emergencyContact || hospital.phone}
            </a>
            <Link to={`/hospitals/${hospital.slug}`} className="btn btn-outline w-full mt-2">
              View hospital details
            </Link>
          </div>

          <button className="btn btn-ghost mt-3" onClick={() => setResult(null)}>
            ← Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="emergency-page">
      <div className="emergency-card">
        <div className="big-icon pulse">🚑</div>
        <h1>Emergency Locator</h1>
        <p className="text-muted">
          One tap finds the nearest emergency facility and gives you directions
          instantly.
        </p>

        <button className="btn btn-emergency w-full mt-3" onClick={trigger}>
          🚨 Find Emergency Hospital
        </button>

        {error && <p className="error mt-2">{error}</p>}

        <div className="emergency-tips">
          <h3>While you wait</h3>
          <ul>
            <li>Stay calm and keep the patient still</li>
            <li>Call the hospital number once you have it</li>
            <li>If possible, have someone else drive</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Emergency;
