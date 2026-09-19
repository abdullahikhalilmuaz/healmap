import { Link } from "react-router-dom";
import "./Footer.css";

const Footer = () => {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <div className="footer-logo">
            <span className="brand-icon">❤</span>
            <span className="brand-text">HealMap</span>
          </div>
          <p className="footer-tagline">
            Find hospitals, get directions, and access emergency services — all
            in one place.
          </p>
        </div>

        <div className="footer-col">
          <h4>Product</h4>
          <Link to="/hospitals">Hospitals</Link>
          <Link to="/map">Find on Map</Link>
          <Link to="/emergency">Emergency</Link>
        </div>

        <div className="footer-col">
          <h4>Account</h4>
          <Link to="/login">Login</Link>
          <Link to="/register">Register</Link>
          <Link to="/favorites">Favorites</Link>
        </div>

        <div className="footer-col">
          <h4>About</h4>
          <Link to="/">Overview</Link>
          <a href="mailto:info@healmap.com">Contact</a>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <span>© {new Date().getFullYear()} HealMap. All rights reserved.</span>
          <span>Built for healthcare access in Nigeria.</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
