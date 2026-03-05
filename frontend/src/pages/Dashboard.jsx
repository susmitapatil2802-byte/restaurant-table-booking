import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import CountUp from "react-countup";
import "./Dashboard.css";
import { isTokenExpired } from "../utils/auth";

function Dashboard() {

  const navigate = useNavigate();

  const [stats, setStats] = useState({
    total_users: 0,
    total_bookings: 0,
    available_tables: 0
  });

  const [tableStatus, setTableStatus] = useState([]);
  const [lastBookingCount, setLastBookingCount] = useState(0);
  const [showNotification, setShowNotification] = useState(false);

  const token = localStorage.getItem("token");

  // =========================
  // FETCH TABLE STATUS
  // =========================

  const loadTableStatus = async () => {
    try {

      const res = await axios.get(
        "http://127.0.0.1:8000/table-status"
      );

      setTableStatus(res.data);

    } catch (error) {
      console.log("Table status error:", error);
    }
  };

  // =========================
  // FETCH DASHBOARD STATS
  // =========================

  const fetchStats = async () => {
    try {

      const today = new Date().toISOString().split("T")[0];

      const res = await axios.get(
        `http://127.0.0.1:8000/dashboard-stats?selected_date=${today}`
      );

      const newStats = res.data;

      setStats(newStats);

      // Notification if new booking happens
      if (lastBookingCount !== 0 && newStats.total_bookings > lastBookingCount) {
        setShowNotification(true);

        setTimeout(() => {
          setShowNotification(false);
        }, 3000);
      }

      setLastBookingCount(newStats.total_bookings);

    } catch (error) {
      console.log("Dashboard error:", error);
    }
  };

  // =========================
  // PAGE LOAD
  // =========================

  useEffect(() => {

    if (!token || isTokenExpired()) {
      localStorage.clear();
      navigate("/login");
      return;
    }

    fetchStats();
    loadTableStatus();

    const interval = setInterval(() => {

      fetchStats();
      loadTableStatus();

    }, 5000);

    return () => clearInterval(interval);

  }, []);

  // =========================
  // UI
  // =========================

  return (

    <div className="dashboard-container">

      {showNotification && (
        <div className="notification-popup">
          🔔 New Booking Received!
        </div>
      )}

      <div className="overlay">

        <div className="dashboard-box">

          <h1>Admin Dashboard</h1>

          {/* DASHBOARD CARDS */}

          <div className="cards">

            <div className="card">
              <h3>Total Users</h3>
              <p>
                <CountUp end={stats.total_users} duration={1.5} />
              </p>
            </div>

            <div className="card">
              <h3>Total Bookings</h3>
              <p>
                <CountUp end={stats.total_bookings} duration={1.5} />
              </p>
            </div>

            <div className="card">
              <h3>Available Tables</h3>
              <p>
                <CountUp end={stats.available_tables} duration={1.5} />
              </p>
            </div>

          </div>

          {/* LIVE TABLE MONITOR */}

          <h2 className="live-title">Live Table Monitor</h2>

          <div className="live-tables">

            {tableStatus.map((table) => (

              <div
                key={table.table_number}
                className={`live-table ${table.status}`}
              >
                Table {table.table_number}
              </div>

            ))}

          </div>

          {/* BUTTONS */}

          <div className="buttons">

            <button onClick={() => navigate("/booking")}>
              Create Booking
            </button>

            <button onClick={() => navigate("/my-bookings")}>
              My Bookings
            </button>

            <button onClick={() => navigate("/analytics")}>
              Analytics
            </button>

            <button
              className="logout"
              onClick={() => {
                localStorage.clear();
                navigate("/login");
              }}
            >
              Logout
            </button>

          </div>

        </div>

      </div>

    </div>

  );

}

export default Dashboard;