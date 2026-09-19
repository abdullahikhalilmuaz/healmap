import "./Loader.css";

const Loader = ({ fullScreen = false, label = "Loading..." }) => {
  return (
    <div className={`loader ${fullScreen ? "loader-full" : ""}`}>
      <div className="spinner" />
      {label && <span className="loader-label">{label}</span>}
    </div>
  );
};

export default Loader;
