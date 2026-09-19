import { useEffect, useState } from "react";
import { adminService } from "../../services/adminService";
import Loader from "../../components/common/Loader";
import "./Admin.css";

const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .users()
      .then((d) => setUsers(d.users || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const toggleBlock = async (u) => {
    try {
      await adminService.blockUser(u._id, !u.isBlocked);
      setUsers((list) =>
        list.map((x) => (x._id === u._id ? { ...x, isBlocked: !x.isBlocked } : x))
      );
    } catch (err) {
      alert(err.message);
    }
  };

  const remove = async (u) => {
    if (!confirm(`Delete ${u.name}?`)) return;
    try {
      await adminService.deleteUser(u._id);
      setUsers((list) => list.filter((x) => x._id !== u._id));
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <Loader fullScreen />;

  return (
    <div className="admin container">
      <div className="admin-head">
        <div>
          <h1>Manage Users</h1>
          <p className="text-muted">{users.length} users</p>
        </div>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td className="capitalize">{u.role}</td>
                <td>
                  <span className={`pill ${u.isBlocked ? "pill-pending" : "pill-success"}`}>
                    {u.isBlocked ? "Blocked" : "Active"}
                  </span>
                </td>
                <td>
                  <button className="btn btn-ghost small" onClick={() => toggleBlock(u)}>
                    {u.isBlocked ? "Unblock" : "Block"}
                  </button>
                  {u.role !== "admin" && (
                    <button className="btn btn-ghost small" onClick={() => remove(u)}>
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ManageUsers;
