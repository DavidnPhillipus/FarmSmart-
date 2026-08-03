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
            <a href="#home">Home</a>
          </li>
          <li>
            <a href="#about">Add Crops</a>
          </li>
          <li>
            <a href="#features">All Inventory</a>
          </li>
          <li>
            <div className="profile"></div>
          </li>
        </ul>
      </nav>

      <div className="cards">
        <div className="card">
          <h3>Total in Stack</h3>
          <h1>356</h1>
        </div>
        <div className="card">
          <h3>Total on listing</h3>
          <h1>356</h1>
        </div>
        <div className="card">
          <h3>Total on listing</h3>
          <h1>356</h1>
        </div>
      </div>
      <div className="cards">
        <div className="card">
          <h3>Total in Stack</h3>
          <h1>356</h1>
        </div>
        <div className="card">
          <h3>Total on listing</h3>
          <h1>356</h1>
        </div>
        <div className="card">
          <h3>Total on listing</h3>
          <h1>356</h1>
        </div>
      </div>

      {/* ===== FOOTER ===== */}
      <footer>
        <p>© 2025 FarmSmart. All rights reserved.</p>
      </footer>
    </div>
  );
};
export default FarmerDashboard;
