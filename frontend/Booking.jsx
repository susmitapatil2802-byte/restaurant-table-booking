import { useEffect, useState } from "react";
import axios from "axios";
import "./Booking.css";

function Booking() {
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("");
  const [myBookings, setMyBookings] = useState([]);
  const [successMessage, setSuccessMessage] = useState("");

  const token = localStorage.getItem("token");

  // Fetch tables
  useEffect(() => {
    axios.get("http://127.0.0.1:8000/tables")
      .then(res => setTables(res.data))
      .catch(err => console.log(err));

    fetchMyBookings();
  }, []);

  const fetchMyBookings = () => {
    axios.get("http://127.0.0.1:8000/my-bookings", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setMyBookings(res.data))
    .catch(err => console.log(err));
  };

  const handleBooking = async (e) => {
    e.preventDefault();

    try {
      await axios.post(
        "http://127.0.0.1:8000/create-booking",
        {
          table_number: parseInt(selectedTable),
          booking_date: bookingDate,
          booking_time: bookingTime,
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setSuccessMessage("🎉 Booking Successful!");
      fetchMyBookings();

      setTimeout(() => setSuccessMessage(""), 3000);

    } catch (error) {
      alert(error.response?.data?.detail || "Booking Failed");
    }
  };

  return (
    <div className="booking-container">
      <div className="booking-card">
        <h1>Reserve Your Table</h1>

        {successMessage && <div className="success">{successMessage}</div>}

        <form onSubmit={handleBooking}>
          
          {/* Table Dropdown */}
          <select
            value={selectedTable}
            onChange={(e) => setSelectedTable(e.target.value)}
            required
          >
            <option value="">Select Table</option>
            {tables.map((table) => (
              <option key={table.id} value={table.table_number}>
                Table {table.table_number} - {table.status}
              </option>
            ))}
          </select>

          {/* Date */}
          <input
            type="date"
            value={bookingDate}
            onChange={(e) => setBookingDate(e.target.value)}
            required
          />

          {/* Time Slot */}
          <select
            value={bookingTime}
            onChange={(e) => setBookingTime(e.target.value)}
            required
          >
            <option value="">Select Time Slot</option>
            <option>06:00 PM</option>
            <option>07:00 PM</option>
            <option>08:00 PM</option>
            <option>09:00 PM</option>
          </select>

          <button type="submit">Book Now</button>
        </form>

        {/* My Bookings Section */}
        <div className="my-bookings">
          <h3>My Bookings</h3>
          {myBookings.length === 0 ? (
            <p>No bookings yet</p>
          ) : (
            myBookings.map((booking) => (
              <div key={booking.id} className="booking-item">
                Table {booking.table_number} | {booking.booking_date} | {booking.booking_time}
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
}

export default Booking;