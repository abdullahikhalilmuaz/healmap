import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { hospitalService } from "../services/hospitalService";
import Loader from "../components/common/Loader";
import "./Hospitals.css";

const TYPES = ["all", "hospital", "specialist", "clinic", "pharmacy", "emergency"];
const TYPE_LABELS = {
  all: "All",
  hospital: "General Hospital",
  specialist: "Specialist",
  clinic: "Clinic",
  pharmacy: "Pharmacy",
  emergency: "Emergency",
};

const Hospitals = () => {
  const [params, setParams] = useSearchParams();
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  const [q, setQ] = useState(params.get("q") || "");
  const [type, setType] = useState(params.get("type") || "all");
  const [state, setState] = useState(params.get("state") || "");
  const [city, setCity] = useState(params.get("city") || "");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const query = {};
        if (q) query.q = q;
        if (type && type !== "all") query.type = type;
        if (state) query.state = state;
        if (city) query.city = city;
        query.limit = 100;
        const data = await hospitalService.list(query);
        setHospitals(data.hospitals || []);
        setTotal(data.total || 0);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [q, type, state, city]);

  const onSearch = (e) => {
    e.preventDefault();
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
    setParams({});
  };

  return (
    <div className="hospitals-page container">
      <div className="page-head">
        <div>
          <h1>Find a Hospital</h1>
          <p className="text-muted">
            {total} facilities across Plateau, Kano, Kaduna, and Katsina
          </p>
        </div>
      </div>

      {/* Filters */}
      <form className="filter-bar" onSubmit={onSearch}>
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
            <option key={t} value={t}>
              {TYPE_LABELS[t]}
            </option>
          ))}
        </select>

        <select value={state} onChange={(e) => setState(e.target.value)}>
          <option value="">All States</option>
          <option value="Plateau">Plateau</option>
          <option value="Kano">Kano</option>
          <option value="Kaduna">Kaduna</option>
          <option value="Katsina">Katsina</option>
        </select>

        <input
          type="text"
          placeholder="City (e.g. Jos, Kano)"
          value={city}
          onChange={(e) => setCity(e.target.value)}
        />

        <button type="submit" className="btn btn-primary">
          Apply
        </button>
        <button type="button" className="btn btn-ghost" onClick={clearFilters}>
          Reset
        </button>
      </form>

      {/* Results */}
      {loading ? (
        <Loader label="Loading hospitals..." />
      ) : hospitals.length === 0 ? (
        <div className="empty-state">
          <h3>No hospitals found</h3>
          <p className="text-muted">Try adjusting your filters.</p>
        </div>
      ) : (
        <div className="hospital-grid">
          {hospitals.map((h) => (
            <HospitalCard key={h._id} hospital={h} />
          ))}
        </div>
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
        <p className="hospital-address">
          📍 {hospital.address}
        </p>
        <div className="hospital-meta">
          <span className="rating">
            ⭐ {hospital.rating ? hospital.rating.toFixed(1) : "New"}
          </span>
          <span className="muted">({hospital.reviewCount} reviews)</span>
        </div>
        {hospital.departments?.length > 0 && (
          <div className="hospital-tags">
            {hospital.departments.slice(0, 3).map((d) => (
              <span key={d} className="tag">
                {d}
              </span>
            ))}
            {hospital.departments.length > 3 && (
              <span className="tag tag-more">
                +{hospital.departments.length - 3}
              </span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
};

export default Hospitals;
