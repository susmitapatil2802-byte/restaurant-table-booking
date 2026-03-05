import { useEffect, useState } from "react";
import axios from "axios";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import "./Analytics.css";

function Analytics() {
  const [data, setData] = useState([]);

  useEffect(() => {
    axios.get("http://127.0.0.1:8000/dashboard-stats")
      .then((res) => {
        setData([
          { name: "Users", value: res.data.total_users },
          { name: "Bookings", value: res.data.total_bookings },
          { name: "Available Tables", value: res.data.available_tables },
        ]);
      })
      .catch((err) => console.log(err));
  }, []);

  return (
    <div className="analytics-container">
      <div className="analytics-card">
        <h1>Analytics Overview</h1>

        {/* ✅ IMPORTANT: Give fixed height */}
        <div style={{ width: "100%", height: 400 }}>
          <ResponsiveContainer>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#6C63FF" radius={[10, 10, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

      </div>
    </div>
  );
}

export default Analytics;