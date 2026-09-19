import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { hospitalService } from "../../services/hospitalService";
import Loader from "../../components/common/Loader";
import "./Admin.css";

const ManageHospitals = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const d = await hospitalService.list({ q, limit: 100 });
      setItems(d.hospitals || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    load();
  };

  const toggleVerify = async (h) => {
    try {
      await hospitalService.verify(h._id, !h.verified);
      setItems((list) =>
        list.map((x) => (x._id === h._id ? { ...x, verified: !x.verified } : x))
      );
    } catch (err) {
      alert(err.message);
    }
  };

  const remove = async (h) => {
    if (!confirm(`Delete ${h.name}?`)) return;
    try {
      await hospitalService.remove(h._id);
      setItems((list) => list.filter((x) => x._id !== h._id));
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="admin container">
      <div className="admin-head">
        <div>
          <h1>Manage Hospitals</h1>
          <p className="text-muted">{items.length} hospitals in system</p>
        </div>
      </div>

      <form className="admin-search" onSubmit={handleSearch}>
        <input
          className="form-input"
          placeholder="Search hospitals..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button className="btn btn-primary">Search</button>
      </form>

      {loading ? (
        <Loader />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>City</th>
                <th>Type</th>
                <th>Verified</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((h) => (
                <tr key={h._id}>
                  <td>
                    <Link to={`/hospitals/${h.slug}`}>{h.name}</Link>
                  </td>
                  <td>{h.city}</td>
                  <td className="capitalize">{h.type}</td>
                  <td>
                    <button
                      className={`pill ${h.verified ? "pill-success" : "pill-pending"}`}
                      onClick={() => toggleVerify(h)}
                    >
                      {h.verified ? "Verified" : "Unverified"}
                    </button>
                  </td>
                  <td>
                    <button className="btn btn-ghost small" onClick={() => remove(h)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ManageHospitals;
