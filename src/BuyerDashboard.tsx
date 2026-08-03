import "./FarmerDashboard.css";

const FarmerDashboard = () => {
  return (
    <div className="landing">
      {/* ===== NAVBAR ===== */}
      <nav className="navbar">
        <div className="logo">
          <span className="logo-icon"> </span> FarmSmart
        </div>
        <ul className="nav-links">
          <li>
            <a href="#about">Browse Crops</a>
          </li>
          <li>
            <a href="#features">Browse livestocks</a>
          </li>
          <li>
            <a href="#home">My transactions</a>
          </li>
          <li>
            <div className="profile"></div>
          </li>
        </ul>
      </nav>

      {/* ===== FOOTER ===== */}
      <footer>
        <p>© 2025 FarmSmart. All rights reserved.</p>
      </footer>
    </div>
  );
};
export default FarmerDashboard;
