import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { hospitalService } from "../services/hospitalService";
import Loader from "../components/common/Loader";
import "./Hospitals.css";

const TYPES = ["all", "hospital", "specialist", "clinic", "pharmacy", "emergency"];
const TYPE_LABELS = {
  all: "All Types",
  hospital: "General Hospital",
  specialist: "Specialist",
  clinic: "Clinic",
  pharmacy: "Pharmacy",
  emergency: "Emergency",
};

const PER_PAGE = 24;

const Hospitals = () => {
  const [params, setParams] = useSearchParams();

  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const [q, setQ] = useState(params.get("q") || "");
  const [type, setType] = useState(params.get("type") || "all");
  const [state, setState] = useState(params.get("state") || "");
  const [city, setCity] = useState(params.get("city") || "");
  const [page, setPage] = useState(Number(params.get("page") || 1));

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const query = { limit: PER_PAGE, page };
        if (q) query.q = q;
        if (type && type !== "all") query.type = type;
        if (state) query.state = state;
        if (city) query.city = city;
        const data = await hospitalService.list(query);
        setHospitals(data.hospitals || []);
        setTotal(data.total || 0);
        setPages(data.pages || 1);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [q, type, state, city, page]);

  const applyFilters = (e) => {
    e.preventDefault();
    setPage(1);
    const next = {};
    if (q) next.q = q;
    if (type !== "all") next.type = type;
    if (state) next.state = state;
    if (city) next.city = city;
    setParams(next);
  };

  const clearFilters = () => {
    setQ("");
    setType("all");
    setState("");
    setCity("");
    setPage(1);
    setParams({});
  };

  const goToPage = (n) => {
    setPage(n);
    setParams((prev) => {
      const p = new URLSearchParams(prev);
      p.set("page", String(n));
      return p;
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Page number list
  const pageNumbers = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(pages, page + 2);
  for (let i = start; i <= end; i++) pageNumbers.push(i);

  return (
    <div className="hospitals-page container">
      <div className="page-head">
        <div>
          <h1>Find a Hospital</h1>
          <p className="text-muted">
            {total.toLocaleString()} facilities across Nigeria
          </p>
        </div>
      </div>

      <form className="filter-bar" onSubmit={applyFilters}>
        <div className="search-field">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search by name, department, address..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <select value={type} onChange={(e) => setType(e.target.value)}>
          {TYPES.map((t) => (
            <option key={t} value={t}>{TYPE_LABELS[t]}</option>
          ))}
        </select>

        <select value={state} onChange={(e) => setState(e.target.value)}>
          <option value="">All States</option>
          <option value="Plateau">Plateau</option>
          <option value="Kano">Kano</option>
          <option value="Kaduna">Kaduna</option>
          <option value="Katsina">Katsina</option>
          <option value="Bauchi">Bauchi</option>
          <option value="Borno">Borno</option>
          <option value="Niger">Niger</option>
          <option value="Sokoto">Sokoto</option>
        </select>

        <input
          type="text"
          placeholder="City"
          value={city}
          onChange={(e) => setCity(e.target.value)}
        />

        <button type="submit" className="btn btn-primary">Apply</button>
        <button type="button" className="btn btn-ghost" onClick={clearFilters}>Reset</button>
      </form>

      {loading ? (
        <Loader label="Loading hospitals..." />
      ) : hospitals.length === 0 ? (
        <div className="empty-state">
          <h3>No hospitals found</h3>
          <p className="text-muted">Try adjusting your filters.</p>
        </div>
      ) : (
        <>
          <div className="hospital-grid">
            {hospitals.map((h) => (
              <HospitalCard key={h._id} hospital={h} />
            ))}
          </div>

          {pages > 1 && (
            <div className="pagination">
              <button
                className="page-btn"
                onClick={() => goToPage(page - 1)}
                disabled={page === 1}
              >
                ← Prev
              </button>

              {start > 1 && (
                <>
                  <button className="page-btn" onClick={() => goToPage(1)}>1</button>
                  {start > 2 && <span className="page-dots">…</span>}
                </>
              )}

              {pageNumbers.map((n) => (
                <button
                  key={n}
                  className={`page-btn ${n === page ? "active" : ""}`}
                  onClick={() => goToPage(n)}
                >
                  {n}
                </button>
              ))}

              {end < pages && (
                <>
                  {end < pages - 1 && <span className="page-dots">…</span>}
                  <button className="page-btn" onClick={() => goToPage(pages)}>
                    {pages}
                  </button>
                </>
              )}

              <button
                className="page-btn"
                onClick={() => goToPage(page + 1)}
                disabled={page === pages}
              >
                Next →
              </button>
            </div>
          )}

          <p className="page-info text-muted">
            Page {page} of {pages} · Showing {hospitals.length} of {total.toLocaleString()}
          </p>
        </>
      )}
    </div>
  );
};

const HospitalCard = ({ hospital }) => {
  const img =
    hospital.images?.[0]?.url ||
    "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=60";

  return (
    <Link to={`/hospitals/${hospital.slug}`} className="hospital-card">
      <div className="hospital-card-img">
        <img src={img} alt={hospital.name} loading="lazy" />
        {hospital.verified && <span className="badge-verified">✓ Verified</span>}
        <span className={`badge-type type-${hospital.type}`}>{hospital.type}</span>
      </div>
      <div className="hospital-card-body">
        <h3>{hospital.name}</h3>
        <p className="hospital-address">📍 {hospital.address}</p>
        <div className="hospital-meta">
          <span className="rating">
            ⭐ {hospital.rating ? hospital.rating.toFixed(1) : "New"}
          </span>
          <span className="muted">({hospital.reviewCount} reviews)</span>
        </div>
        {hospital.departments?.length > 0 && (
          <div className="hospital-tags">
            {hospital.departments.slice(0, 3).map((d) => (
              <span key={d} className="tag">{d}</span>
            ))}
            {hospital.departments.length > 3 && (
              <span className="tag tag-more">+{hospital.departments.length - 3}</span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
};

export default Hospitals;
