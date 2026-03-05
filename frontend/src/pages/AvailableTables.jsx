import { useState, useEffect } from "react";
import axios from "axios";
import "./AvailableTables.css";

function AvailableTables() {

  const [todayTables, setTodayTables] = useState([]);
  const [dateTables, setDateTables] = useState([]);
  const [selectedDate, setSelectedDate] = useState("");

  const time = "01:00 PM"; // default slot

  const today = new Date().toISOString().split("T")[0];

  // ========================
  // Load today's tables
  // ========================
  useEffect(() => {

    axios
      .get(`http://127.0.0.1:8000/available-tables?date=${today}&time=${time}`)
      .then((res) => {
        setTodayTables(res.data);
      })
      .catch((err) => console.log(err));

  }, []);

  // ========================
  // Load selected date tables
  // ========================
  const loadDateTables = () => {

    if (!selectedDate) return;

    axios
      .get(
        `http://127.0.0.1:8000/available-tables?date=${selectedDate}&time=${time}`
      )
      .then((res) => {
        setDateTables(res.data);
      })
      .catch((err) => console.log(err));

  };

  return (

    <div className="tables-container">

      {/* TODAY TABLES */}

      <h2>Today's Available Tables</h2>

      <div className="table-grid">

        {todayTables.map((table) => (
          <div key={table.id} className="table-box">
            Table {table.table_number}
          </div>
        ))}

      </div>


      {/* DATEWISE TABLES */}

      <h2 style={{ marginTop: "40px" }}>Check Date-wise Availability</h2>

      <input
        type="date"
        value={selectedDate}
        onChange={(e) => setSelectedDate(e.target.value)}
      />

      <button onClick={loadDateTables} className="check-btn">
        Check Tables
      </button>

      <div className="table-grid">

        {dateTables.map((table) => (
          <div key={table.id} className="table-box">
            Table {table.table_number}
          </div>
        ))}

      </div>

    </div>
  );
}

export default AvailableTables;