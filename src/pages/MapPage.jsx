import { useEffect, useRef, useState, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { hospitalService } from "../services/hospitalService";
import { getRoute } from "../services/routeService";
import "./MapPage.css";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const KATSINA = [12.9908, 7.6018];
const WRONG_LOCATION_THRESHOLD_KM = 500;
const NEARBY_RADIUS_KM = 50;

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
  const [mode, setMode] = useState("idle");
  const [viewMode, setViewMode] = useState("nearby"); // "nearby" | "all"
  const [activeRoute, setActiveRoute] = useState(null);

  // Init map
  useEffect(() => {
    if (mapInstance.current) return;
    const map = L.map(mapRef.current, { center: KATSINA, zoom: 12 });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);
    markersLayer.current = L.layerGroup().addTo(map);
    routeLayer.current = L.layerGroup().addTo(map);
    mapInstance.current = map;
  }, []);

  // Load hospitals
  const loadNearby = useCallback(async (lat, lng) => {
    const res = await hospitalService.nearby({
      lat,
      lng,
      radius: NEARBY_RADIUS_KM * 1000,
      limit: 60,
    });
    setHospitals(res.hospitals || []);
    setStatus(`Found ${res.hospitals?.length || 0} hospitals within ${NEARBY_RADIUS_KM} km`);
  }, []);

  const loadAll = useCallback(async () => {
    const res = await hospitalService.list({ limit: 500 });
    setHospitals(res.hospitals || []);
    setStatus(`${res.total || res.hospitals?.length || 0} hospitals (showing first 500)`);
  }, []);

  // URL params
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
          mapInstance.current.setView([Number(lat), Number(lng)], 12);
          await loadNearby(lat, lng);
          setViewMode("nearby");
        } else {
          await loadAll();
          setViewMode("all");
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

  // Render markers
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
          <a href="/hospitals/${h.slug}" style="font-size:12px;color:#2563eb">View details</a>
        </div>
      `);

      marker.addTo(markersLayer.current);
    });

    if (userMarker.current) {
      mapInstance.current.removeLayer(userMarker.current);
      userMarker.current = null;
    }
    if (userPos) {
      userMarker.current = L.marker(userPos, { icon: userIcon })
        .addTo(mapInstance.current)
        .bindPopup("You are here");
    }

    if (!activeRoute && hospitals.length > 0 && hospitals.length <= 200) {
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

  // GPS
  const tryGPS = ({ silent = false } = {}) =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        if (!silent) setStatus("Geolocation not supported. Using Katsina.");
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          const distFromKatsina = distanceKm(latitude, longitude, ...KATSINA);
          if (distFromKatsina > WRONG_LOCATION_THRESHOLD_KM) {
            if (!silent) setStatus("GPS looked IP-based. Using Katsina.");
            resolve(null);
          } else {
            resolve([latitude, longitude]);
          }
        },
        () => {
          if (!silent) setStatus("Location denied. Using Katsina.");
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    });

  const applyLocation = async (latlng, label) => {
    setUserPos(latlng);
    mapInstance.current.setView(latlng, 12);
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
    if (gps) await applyLocation(gps, "Using your GPS location");
    else await applyLocation(KATSINA, "Katsina demo mode");
    setViewMode("nearby");
    setMode("idle");
  };

  const jumpToKatsina = async () => {
    setMode("locating");
    await applyLocation(KATSINA, "Katsina city center");
    setViewMode("nearby");
    setMode("idle");
  };

  const showAll = async () => {
    setMode("loading");
    setStatus("Loading all hospitals...");
    await loadAll();
    setViewMode("all");
    // Fit Nigeria
    mapInstance.current.setView([10.5, 7.5], 6);
    setMode("idle");
  };

  // Auto-locate on first load if no URL params
  useEffect(() => {
    const hasLatLng = params.get("lat") && params.get("lng");
    if (hasLatLng) return;
    const auto = async () => {
      setMode("locating");
      setStatus("Detecting your location...");
      const gps = await tryGPS({ silent: true });
      if (gps) await applyLocation(gps, "Using your GPS location");
      else await applyLocation(KATSINA, "Katsina city center (default)");
      setViewMode("nearby");
      setMode("idle");
    };
    auto();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Route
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
      mapInstance.current.fitBounds(L.latLngBounds(route.coordinates).pad(0.2));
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
    if (userPos) mapInstance.current.setView(userPos, 12);
  };

  // Auto-route from URL
  useEffect(() => {
    const destSlug = params.get("destSlug");
    const destLat = params.get("destLat");
    const destLng = params.get("destLng");
    if (!destSlug || !destLat || !destLng) return;
    if (!userPos) return;
    if (activeRoute?.hospitalId) return;
    handleRoute({
      _id: destSlug,
      name: "Destination",
      slug: destSlug,
      location: { coordinates: [Number(destLng), Number(destLat)] },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPos, params]);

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
              {mode === "locating" ? "Locating..." : "📍 Near Me"}
            </button>
            <button
              className="btn btn-outline"
              onClick={jumpToKatsina}
              disabled={mode !== "idle"}
            >
              Katsina
            </button>
            <button
              className="btn btn-outline"
              onClick={showAll}
              disabled={mode !== "idle"}
              title="Show hospitals everywhere"
            >
              All
            </button>
          </div>
          {status && <p className="map-status">{status}</p>}
          {activeRoute && (
            <div className="route-panel">
              <div className="route-panel-head">
                <strong>Route to {activeRoute.name}</strong>
                <button className="route-close" onClick={clearRoute}>×</button>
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
