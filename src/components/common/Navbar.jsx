import { Link, NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import "./Navbar.css";

const Navbar = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const close = () => setOpen(false);

  return (
    <header className="navbar">
      <div className="navbar-inner container">
        <Link to="/" className="navbar-brand" onClick={close}>
          <span className="brand-icon">❤</span>
          <span className="brand-text">HealMap</span>
        </Link>

        <button
          className="navbar-toggle"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          ☰
        </button>

        <nav className={`navbar-nav ${open ? "open" : ""}`}>
          <NavLink to="/" end onClick={close}>
            Home
          </NavLink>
          <NavLink to="/hospitals" onClick={close}>
            Hospitals
          </NavLink>
          <NavLink to="/map" onClick={close}>
            Map
          </NavLink>
          <NavLink to="/emergency" onClick={close} className="nav-emergency">
            🚑 Emergency
          </NavLink>

          {user ? (
            <>
              <NavLink to="/dashboard" onClick={close}>
                Dashboard
              </NavLink>
              <NavLink to="/favorites" onClick={close}>
                Favorites
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" onClick={close}>
                  Admin
                </NavLink>
              )}
              <button className="btn btn-outline btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="btn btn-ghost" onClick={close}>
                Login
              </NavLink>
              <Link to="/register" className="btn btn-primary btn-sm" onClick={close}>
                Sign Up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
