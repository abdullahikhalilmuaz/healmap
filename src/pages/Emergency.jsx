import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { emergencyService } from "../services/emergencyService";
import { getRoute } from "../services/routeService";
import Loader from "../components/common/Loader";
import "./Emergency.css";

// Fix Leaflet icon paths for Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Katsina city center — the primary city for this FYP
const KATSINA = { lat: 12.9908, lng: 7.6018 };
const WRONG_LOCATION_THRESHOLD_KM = 10;

const haversineKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const userIcon = L.divIcon({
  className: "",
  html: `<div style="
    width:18px;height:18px;border-radius:50%;
    background:#2563eb;border:3px solid #fff;
    box-shadow:0 0 0 6px rgba(37,99,235,0.25),0 2px 6px rgba(0,0,0,0.3);
  "></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const destIcon = L.divIcon({
  className: "",
  html: `<div style="
    width:22px;height:22px;border-radius:50%;
    background:#ef4444;border:3px solid #fff;
    display:flex;align-items:center;justify-content:center;
    font-size:11px;color:#fff;font-weight:700;
    box-shadow:0 2px 6px rgba(0,0,0,0.3);
  ">★</div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

const Emergency = () => {
  const navigate = useNavigate();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [routing, setRouting] = useState(false);
  const [error, setError] = useState("");
  const [route, setRoute] = useState(null); // { distanceKm, durationMin }
  const [fallbackMsg, setFallbackMsg] = useState("");

  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const routeLayer = useRef(null);
  const userMarker = useRef(null);
  const destMarker = useRef(null);
  const [userPos, setUserPos] = useState(null);

  // ------------------------------------------------------------
  // Init map after result arrives
  // ------------------------------------------------------------
  useEffect(() => {
    if (!result) return;
    if (mapInstance.current) return;
    if (!mapRef.current) return;

    const [lng, lat] = result.hospital.location.coordinates;

    const map = L.map(mapRef.current, {
      center: [lat, lng],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    routeLayer.current = L.layerGroup().addTo(map);
    mapInstance.current = map;

    // Destination marker
    destMarker.current = L.marker([lat, lng], { icon: destIcon })
      .addTo(map)
      .bindPopup(result.hospital.name);

    // User marker (if we have one)
    if (userPos) {
      userMarker.current = L.marker(userPos, { icon: userIcon })
        .addTo(map)
        .bindPopup("You are here");
    }

    // Draw route
    if (userPos) {
      fetchRoute(map, userPos, [lat, lng]);
    }

    return () => {
      // Cleanup when result is reset
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
        routeLayer.current = null;
        userMarker.current = null;
        destMarker.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  const fetchRoute = async (map, from, to) => {
    setRouting(true);
    try {
      const r = await getRoute(
        { lat: from[0], lng: from[1] },
        { lat: to[0], lng: to[1] },
      );

      routeLayer.current.clearLayers();

      L.polyline(r.coordinates, {
        color: "#2563eb",
        weight: 5,
        opacity: 0.85,
        lineJoin: "round",
      }).addTo(routeLayer.current);

      const bounds = L.latLngBounds(r.coordinates);
      map.fitBounds(bounds.pad(0.2));

      setRoute({ distanceKm: r.distanceKm, durationMin: r.durationMin });
    } catch (err) {
      console.error("Route error:", err);
      // Fallback: straight line so user sees something
      L.polyline([from, to], {
        color: "#2563eb",
        weight: 4,
        dashArray: "6,6",
      }).addTo(routeLayer.current);
      const bounds = L.latLngBounds([from, to]);
      map.fitBounds(bounds.pad(0.3));
      setRoute(null);
    } finally {
      setRouting(false);
    }
  };

  // ------------------------------------------------------------
  // Trigger emergency search
  // ------------------------------------------------------------
  const trigger = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    setRoute(null);
    setFallbackMsg("");
    setUserPos(null);

    const sendRequest = async (lat, lng, label, preferState = "") => {
      setUserPos([lat, lng]);
      if (label) setFallbackMsg(label);
      try {
        const data = await emergencyService.findNearest({
          lat,
          lng,
          preferState,
          deviceInfo: navigator.userAgent,
        });
        setResult(data);
      } catch (err) {
        setError(err.message || "No emergency facility found nearby.");
      } finally {
        setLoading(false);
      }
    };

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const distFromKatsina = haversineKm(
          latitude,
          longitude,
          KATSINA.lat,
          KATSINA.lng,
        );

        if (distFromKatsina > WRONG_LOCATION_THRESHOLD_KM) {
          sendRequest(
            KATSINA.lat,
            KATSINA.lng,
            "GPS looked IP-based — using Katsina demo mode",
            "Katsina",
          );
        } else {
          sendRequest(latitude, longitude);
        }
      },
      () => {
        sendRequest(
          KATSINA.lat,
          KATSINA.lng,
          "Location denied — using Katsina demo mode",
          "Katsina",
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const reset = () => {
    setResult(null);
    setRoute(null);
    setError("");
    setFallbackMsg("");
    setUserPos(null);
    if (mapInstance.current) {
      mapInstance.current.remove();
      mapInstance.current = null;
    }
    routeLayer.current = null;
    userMarker.current = null;
    destMarker.current = null;
  };

  // ------------------------------------------------------------
  // Loading state
  // ------------------------------------------------------------
  if (loading)
    return <Loader fullScreen label="Locating nearest emergency facility..." />;

  // ------------------------------------------------------------
  // Result state
  // ------------------------------------------------------------
  if (result) {
    const { hospital } = result;
    const [lng, lat] = hospital.location.coordinates;

    return (
      <div className="emergency-result-page">
        <div className="emergency-result-header">
          <div className="container emergency-result-header-inner">
            <div>
              <span className="emergency-pill">
                🚑 Nearest Emergency Facility
              </span>
              <h1>{hospital.name}</h1>
              <p className="text-muted">📍 {hospital.address}</p>
              {fallbackMsg && <p className="fallback-note">ℹ️ {fallbackMsg}</p>}
            </div>
            <button className="btn btn-outline" onClick={reset}>
              ← Back
            </button>
          </div>
        </div>

        <div className="container emergency-result-grid">
          <div className="emergency-map-wrap">
            <div className="emergency-map" ref={mapRef} />
            {routing && <div className="map-badge">Calculating route...</div>}
          </div>

          <aside className="emergency-side">
            {route ? (
              <div className="route-metrics">
                <div>
                  <span className="route-value">{route.distanceKm} km</span>
                  <span className="route-label">Distance</span>
                </div>
                <div>
                  <span className="route-value">{route.durationMin} min</span>
                  <span className="route-label">Est. time</span>
                </div>
              </div>
            ) : (
              <div className="route-metrics">
                <div>
                  <span className="route-value">{result.distanceKm} km</span>
                  <span className="route-label">Distance</span>
                </div>
                <div>
                  <span className="route-value">{result.etaMinutes} min</span>
                  <span className="route-label">Est. time</span>
                </div>
              </div>
            )}

            <a
              href={`tel:${hospital.emergencyContact || hospital.phone}`}
              className="btn btn-danger w-full"
            >
              📞 Call {hospital.emergencyContact || hospital.phone}
            </a>

            <Link
              to={`/hospitals/${hospital.slug}`}
              className="btn btn-outline w-full mt-2"
            >
              View hospital details
            </Link>

            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost w-full mt-2"
            >
              🌍 Open in Google Maps (optional)
            </a>

            <div className="emergency-tips">
              <h3>While you wait</h3>
              <ul>
                <li>Stay calm and keep the patient still</li>
                <li>Call the hospital number above</li>
                <li>If possible, have someone else drive</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------
  // Initial state
  // ------------------------------------------------------------
  return (
    <div className="emergency-page">
      <div className="emergency-card">
        <div className="big-icon pulse">🚑</div>
        <h1>Emergency Locator</h1>
        <p className="text-muted">
          One tap finds the nearest emergency facility and shows the route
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
