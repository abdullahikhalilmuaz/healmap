// OpenRouteService (ORS) — free routing, no card required.
// Docs: https://openrouteservice.org/dev/#/api-docs/v2/directions

const ORS_BASE = "https://api.openrouteservice.org/v2/directions/driving-car";

/**
 * Fetch a driving route between two coordinates.
 * @param {{lat:number,lng:number}} from
 * @param {{lat:number,lng:number}} to
 * @returns {Promise<{coordinates:Array<[number,number]>, distanceKm:number, durationMin:number}>}
 */
export const getRoute = async (from, to) => {
  const key = import.meta.env.VITE_ORS_KEY;
  if (!key) throw new Error("ORS key missing in frontend/.env (VITE_ORS_KEY)");

  const url = `${ORS_BASE}?api_key=${key}&start=${from.lng},${from.lat}&end=${to.lng},${to.lat}`;

  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Routing failed (${res.status}): ${text.slice(0, 120)}`);
  }

  const json = await res.json();
  const feature = json.features?.[0];
  if (!feature) throw new Error("No route found");

  // ORS returns [lng, lat] pairs — Leaflet wants [lat, lng]
  const coordinates = feature.geometry.coordinates.map(([lng, lat]) => [lat, lng]);

  const distanceMeters = feature.properties?.summary?.distance ?? 0;
  const durationSeconds = feature.properties?.summary?.duration ?? 0;

  return {
    coordinates,
    distanceKm: Number((distanceMeters / 1000).toFixed(2)),
    durationMin: Math.max(1, Math.round(durationSeconds / 60)),
  };
};
