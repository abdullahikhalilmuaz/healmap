import { useEffect, useRef, useState, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { hospitalService } from "../services/hospitalService";
import { getRoute } from "../services/routeService";
import "./MapPage.css";

// Fix Leaflet icon paths for Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Katsina city center — the primary city for this FYP
const KATSINA = [12.9908, 7.6018];
// If GPS is more than this many km from Katsina, assume it's wrong (IP-based)
const WRONG_LOCATION_THRESHOLD_KM = 500;

// Haversine for client-side sanity check
const distanceKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Custom user icon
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

const MapPage = () => {
  const [params, setParams] = useSearchParams();
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markersLayer = useRef(null);
  const routeLayer = useRef(null);
  const userMarker = useRef(null);
  const destMarker = useRef(null);

  const [hospitals, setHospitals] = useState([]);
  const [userPos, setUserPos] = useState(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [mode, setMode] = useState("idle"); // idle | locating | routing

  // Active route state
  const [activeRoute, setActiveRoute] = useState(null);
  // { hospitalId, distanceKm, durationMin }

  // ------------------------------------------------------------
  // Init map
  // ------------------------------------------------------------
  useEffect(() => {
    if (mapInstance.current) return;

    const map = L.map(mapRef.current, {
      center: KATSINA,
      zoom: 13,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    markersLayer.current = L.layerGroup().addTo(map);
    routeLayer.current = L.layerGroup().addTo(map);
    mapInstance.current = map;
  }, []);

  // ------------------------------------------------------------
  // Load hospitals
  // ------------------------------------------------------------
  const loadNearby = useCallback(async (lat, lng) => {
    const res = await hospitalService.nearby({
      lat,
      lng,
      radius: 100000,
      limit: 50,
    });
    setHospitals(res.hospitals || []);
    setStatus(`Found ${res.hospitals?.length || 0} hospitals near you`);
  }, []);

  const loadAll = useCallback(async () => {
    const res = await hospitalService.list({ limit: 200 });
    setHospitals(res.hospitals || []);
    setStatus(`${res.hospitals?.length || 0} hospitals loaded`);
  }, []);

  // ------------------------------------------------------------
  // On URL params change
  // ------------------------------------------------------------
  useEffect(() => {
    const lat = params.get("lat");
    const lng = params.get("lng");
    const nearby = params.get("nearby");

    const run = async () => {
      setLoading(true);
      setStatus("");
      try {
        if (lat && lng && nearby) {
          setUserPos([Number(lat), Number(lng)]);
          mapInstance.current.setView([Number(lat), Number(lng)], 13);
          await loadNearby(lat, lng);
        } else {
          await loadAll();
        }
      } catch (err) {
        console.error(err);
        setStatus("Could not load hospitals");
      } finally {
        setLoading(false);
      }
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  // ------------------------------------------------------------
  // Render markers
  // ------------------------------------------------------------
  useEffect(() => {
    if (!mapInstance.current || !markersLayer.current) return;
    markersLayer.current.clearLayers();

    hospitals.forEach((h) => {
      if (!h.location?.coordinates) return;
      const [lng, lat] = h.location.coordinates;

      const marker = L.marker([lat, lng]);
      const dist = h.distanceKm ? `${h.distanceKm} km · ${h.etaMinutes} min` : "";

      marker.bindPopup(`
        <div style="min-width:200px;font-family:Inter,sans-serif">
          <strong style="display:block;margin-bottom:4px;font-size:14px">${h.name}</strong>
          <div style="font-size:12px;color:#64748b;margin-bottom:6px">${h.address}</div>
          ${dist ? `<div style="font-size:12px;color:#2563eb;margin-bottom:6px">📍 ${dist}</div>` : ""}
          <div style="display:flex;gap:6px">
            <a href="/hospitals/${h.slug}" style="font-size:12px;color:#2563eb">View details</a>
          </div>
        </div>
      `);

      marker.addTo(markersLayer.current);
    });

    // User marker
    if (userMarker.current) {
      mapInstance.current.removeLayer(userMarker.current);
      userMarker.current = null;
    }
    if (userPos) {
      userMarker.current = L.marker(userPos, { icon: userIcon })
        .addTo(mapInstance.current)
        .bindPopup("You are here");
    }

    // Fit bounds only when NOT routing
    if (!activeRoute && hospitals.length > 0) {
      const points = hospitals
        .filter((h) => h.location?.coordinates)
        .map((h) => {
          const [lng, lat] = h.location.coordinates;
          return [lat, lng];
        });
      if (userPos) points.push(userPos);
      if (points.length) {
        mapInstance.current.fitBounds(L.latLngBounds(points).pad(0.15));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hospitals, userPos]);

  // ------------------------------------------------------------
  // Geocode-free auto locate: try GPS, fall back to Katsina
  // ------------------------------------------------------------
  const tryGPS = ({ silent = false } = {}) =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        if (!silent) setStatus("Geolocation not supported. Showing Katsina.");
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          const distFromKatsina = distanceKm(latitude, longitude, ...KATSINA);
          // Sanity: if GPS says we're very far from where the FYP is based,
          // it's almost certainly IP-based, so fall back to Katsina.
          if (distFromKatsina > WRONG_LOCATION_THRESHOLD_KM) {
            if (!silent)
              setStatus(
                "GPS looks IP-based (Kaduna?). Falling back to Katsina demo mode."
              );
            resolve(null);
          } else {
            resolve([latitude, longitude]);
          }
        },
        () => {
          if (!silent) setStatus("Location denied. Falling back to Katsina.");
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });

  const applyLocation = async (latlng, label) => {
    setUserPos(latlng);
    mapInstance.current.setView(latlng, 13);
    setStatus(label);
    try {
      await loadNearby(latlng[0], latlng[1]);
    } catch {
      setStatus("Could not fetch nearby hospitals");
    }
  };

  const findNearMe = async () => {
    setMode("locating");
    setStatus("Getting your location...");
    const gps = await tryGPS();
    if (gps) {
      await applyLocation(gps, "Using your GPS location");
    } else {
      await applyLocation(KATSINA, "Katsina demo mode (GPS unavailable)");
    }
    setMode("idle");
  };

  const jumpToKatsina = async () => {
    setMode("locating");
    await applyLocation(KATSINA, "Katsina city center");
    setMode("idle");
  };

  // ------------------------------------------------------------
  // Auto-run "Find Near Me" the first time the page loads
  // (so users don't have to click)
  // ------------------------------------------------------------
  useEffect(() => {
    const hasLatLng = params.get("lat") && params.get("lng");
    if (hasLatLng) return; // URL already specified a location
    const auto = async () => {
      setMode("locating");
      setStatus("Detecting your location...");
      const gps = await tryGPS({ silent: true });
      if (gps) {
        await applyLocation(gps, "Using your GPS location");
      } else {
        await applyLocation(KATSINA, "Katsina city center (default)");
      }
      setMode("idle");
    };
    auto();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ------------------------------------------------------------
  // Route
  // ------------------------------------------------------------
  const handleRoute = async (hospital) => {
    if (!userPos) {
      setStatus("Set your location first (Find Near Me).");
      return;
    }
    const [lng, lat] = hospital.location.coordinates;

    setMode("routing");
    setStatus(`Routing to ${hospital.name}...`);

    try {
      const route = await getRoute(
        { lat: userPos[0], lng: userPos[1] },
        { lat, lng }
      );

      // Draw route line
      routeLayer.current.clearLayers();
      if (destMarker.current) {
        mapInstance.current.removeLayer(destMarker.current);
      }

      L.polyline(route.coordinates, {
        color: "#2563eb",
        weight: 5,
        opacity: 0.85,
        lineJoin: "round",
      }).addTo(routeLayer.current);

      destMarker.current = L.marker([lat, lng], { icon: destIcon })
        .addTo(mapInstance.current)
        .bindPopup(hospital.name)
        .openPopup();

      // Fit to route
      const bounds = L.latLngBounds(route.coordinates);
      mapInstance.current.fitBounds(bounds.pad(0.2));

      setActiveRoute({
        hospitalId: hospital._id,
        name: hospital.name,
        slug: hospital.slug,
        distanceKm: route.distanceKm,
        durationMin: route.durationMin,
      });

      setStatus(`Route ready: ${route.distanceKm} km · ${route.durationMin} min`);
    } catch (err) {
      console.error(err);
      setStatus("Could not calculate route: " + err.message);
    } finally {
      setMode("idle");
    }
  };

  const clearRoute = () => {
    routeLayer.current.clearLayers();
    if (destMarker.current) {
      mapInstance.current.removeLayer(destMarker.current);
      destMarker.current = null;
    }
    setActiveRoute(null);
    setStatus("");
    if (userPos) mapInstance.current.setView(userPos, 13);
  };


  // Auto-route when ?destSlug= / destLat / destLng are in URL
  useEffect(() => {
    const destSlug = params.get("destSlug");
    const destLat = params.get("destLat");
    const destLng = params.get("destLng");
    if (!destSlug || !destLat || !destLng) return;
    if (!userPos) return; // wait for user location
    if (activeRoute?.hospitalId) return; // already routed

    const fake = {
      _id: destSlug,
      name: "Destination",
      slug: destSlug,
      location: { coordinates: [Number(destLng), Number(destLat)] },
    };
    handleRoute(fake);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPos, params]);

  // ------------------------------------------------------------
  // Render
  // ------------------------------------------------------------
  return (
    <div className="map-page">
      <div className="map-sidebar">
        <div className="map-sidebar-head">
          <h2>Hospital Map</h2>

          <div className="map-btn-row">
            <button
              className="btn btn-primary flex-1"
              onClick={findNearMe}
              disabled={mode !== "idle"}
            >
              {mode === "locating" ? "Locating..." : "📍 Find Near Me"}
            </button>
            <button
              className="btn btn-outline"
              onClick={jumpToKatsina}
              disabled={mode !== "idle"}
              title="Use Katsina city center (demo mode)"
            >
              Katsina
            </button>
          </div>

          {status && <p className="map-status">{status}</p>}

          {activeRoute && (
            <div className="route-panel">
              <div className="route-panel-head">
                <strong>Route to {activeRoute.name}</strong>
                <button className="route-close" onClick={clearRoute}>
                  ×
                </button>
              </div>
              <div className="route-metrics">
                <div>
                  <span className="route-value">{activeRoute.distanceKm} km</span>
                  <span className="route-label">Distance</span>
                </div>
                <div>
                  <span className="route-value">{activeRoute.durationMin} min</span>
                  <span className="route-label">Est. time</span>
                </div>
              </div>
              <Link
                to={`/hospitals/${activeRoute.slug}`}
                className="btn btn-outline w-full"
              >
                View hospital details
              </Link>
            </div>
          )}
        </div>

        <div className="map-list">
          {loading && <p className="text-muted text-center">Loading...</p>}
          {!loading && hospitals.length === 0 && (
            <p className="text-muted text-center">No hospitals found.</p>
          )}
          {hospitals.map((h) => (
            <div key={h._id} className="map-list-item">
              <div className="map-list-body">
                <h4>{h.name}</h4>
                <p className="muted small">{h.address}</p>
                <div className="map-list-meta">
                  <span className="rating">
                    ⭐ {h.rating ? h.rating.toFixed(1) : "New"}
                  </span>
                  {h.distanceKm && (
                    <span className="distance">
                      📍 {h.distanceKm} km · {h.etaMinutes} min
                    </span>
                  )}
                </div>
              </div>
              <div className="map-list-actions">
                <Link to={`/hospitals/${h.slug}`} className="btn btn-ghost small">
                  Details
                </Link>
                <button
                  className="btn btn-primary small"
                  onClick={() => handleRoute(h)}
                  disabled={mode === "routing" || !userPos}
                >
                  {mode === "routing" ? "..." : "Go"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="map-container" ref={mapRef} />
    </div>
  );
};

export default MapPage;
