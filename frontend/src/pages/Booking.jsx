import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Swal from "sweetalert2";
import { ClipLoader } from "react-spinners";
import "./Booking.css";
import { isTokenExpired } from "../utils/auth";

function Booking() {

  const navigate = useNavigate();

  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("");
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem("token");

  const timeSlots = [
    "12:00 PM",
    "01:00 PM",
    "02:00 PM",
    "06:00 PM",
    "07:00 PM",
    "08:00 PM",
    "09:00 PM"
  ];

  const today = new Date().toISOString().split("T")[0];

  const convertToMinutes = (time) => {
    const [hourMin, period] = time.split(" ");
    let [hour, min] = hourMin.split(":");

    hour = parseInt(hour);
    min = parseInt(min);

    if (period === "PM" && hour !== 12) hour += 12;
    if (period === "AM" && hour === 12) hour = 0;

    return hour * 60 + min;
  };

  const currentMinutes = convertToMinutes(
    new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    })
  );

  // =========================
  // LOAD AVAILABLE TABLES
  // =========================

  const loadAvailableTables = async () => {

    if (!bookingDate || !bookingTime) return;

    try {

      const res = await axios.get(
        `http://127.0.0.1:8000/available-tables?date=${bookingDate}&time=${bookingTime}`
      );

      setTables(res.data);

    } catch (error) {
      console.log("Error loading tables:", error);
    }
  };

  useEffect(() => {

    if (!token || isTokenExpired()) {
      localStorage.clear();
      navigate("/login");
      return;
    }

    loadAvailableTables();

  }, [bookingDate, bookingTime]);

  // =========================
  // BOOK TABLE
  // =========================

  const handleBooking = async (e) => {

    e.preventDefault();

    if (!selectedTable) {
      Swal.fire("Please select a table");
      return;
    }

    try {

      setLoading(true);

      const response = await axios.post(
        "http://127.0.0.1:8000/create-booking",
        {
          table_number: parseInt(selectedTable),
          booking_date: bookingDate,
          booking_time: bookingTime
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setLoading(false);

      const bookingId = response.data.booking_id;

      // =========================
      // PAYMENT POPUP
      // =========================

      const result = await Swal.fire({
        title: "Advance Payment Required 💳",
        html: `
          <p style="margin-bottom:10px;font-size:18px;">Amount: ₹500</p>

          <div style="text-align:left;margin-top:15px">

            <label>
              <input type="radio" name="payment" value="UPI" checked>
              📱 UPI Payment
            </label><br><br>

            <label>
              <input type="radio" name="payment" value="CARD">
              💳 Card Payment
            </label><br><br>

            <label>
              <input type="radio" name="payment" value="CASH">
              💰 Pay at Restaurant
            </label>

          </div>
        `,
        icon: "info",
        showCancelButton: true,
        confirmButtonText: "Confirm Payment",
        cancelButtonText: "Pay Later",
        confirmButtonColor: "#6C63FF",

        preConfirm: () => {
          const method = document.querySelector(
            'input[name="payment"]:checked'
          ).value;

          return method;
        }
      });

      // =========================
      // HANDLE PAYMENT
      // =========================

      if (result.isConfirmed) {

        const paymentMethod = result.value;

        await Swal.fire({
          title: "Processing Payment...",
          text: `Method: ${paymentMethod}`,
          timer: 2000,
          didOpen: () => Swal.showLoading()
        });

        await axios.put(
          `http://127.0.0.1:8000/confirm-payment/${bookingId}`
        );

        await Swal.fire({
          title: "Payment Successful 🎉",
          text: `Paid using ${paymentMethod}`,
          icon: "success",
          timer: 2000,
          showConfirmButton: false
        });

      } else {

        await Swal.fire({
          title: "Booking Confirmed",
          text: "Payment pending",
          icon: "success"
        });

      }

      navigate("/dashboard");

    } catch (error) {

      setLoading(false);

      let message = "Something went wrong";

      if (error.response?.data?.detail) {
        message =
          typeof error.response.data.detail === "string"
            ? error.response.data.detail
            : JSON.stringify(error.response.data.detail);
      } else if (error.message) {
        message = error.message;
      }

      Swal.fire({
        title: "Booking Failed",
        text: message,
        icon: "error"
      });

    }
  };

  // =========================
  // UI
  // =========================

  return (
    <div className="booking-container">

      <div className="booking-card">

        <h1>Reserve Your Table</h1>

        <form onSubmit={handleBooking}>

          <input
            type="date"
            value={bookingDate}
            min={today}
            onChange={(e) => setBookingDate(e.target.value)}
            required
          />

          <select
            value={bookingTime}
            onChange={(e) => setBookingTime(e.target.value)}
            required
          >

            <option value="">Select Time Slot</option>

            {timeSlots.map((slot, index) => {

              const slotMinutes = convertToMinutes(slot);

              return (
                <option
                  key={index}
                  value={slot}
                  disabled={
                    bookingDate === today &&
                    slotMinutes < currentMinutes
                  }
                >
                  {slot}
                </option>
              );

            })}

          </select>

          {/* RESTAURANT TABLE LAYOUT */}

          <div className="restaurant-layout">

            {Array.from({ length: 10 }, (_, i) => {

              const tableNumber = i + 1;

              const isAvailable = tables.some(
                (t) => t.table_number === tableNumber
              );

              return (

                <div
                  key={tableNumber}
                  className={`round-table ${
                    isAvailable ? "available-table" : "booked-table"
                  } ${
                    selectedTable == tableNumber ? "selected-table" : ""
                  }`}
                  onClick={() =>
                    isAvailable && setSelectedTable(tableNumber)
                  }
                >

                  <div className="table-center">
                    Table {tableNumber}
                  </div>

                  <div className="chair chair-top"></div>
                  <div className="chair chair-bottom"></div>
                  <div className="chair chair-left"></div>
                  <div className="chair chair-right"></div>

                </div>

              );

            })}

          </div>

          <div className="table-legend">

            <span className="legend available"></span> Available

            <span className="legend booked"></span> Booked

          </div>

          <button type="submit" disabled={loading}>

            {loading
              ? <ClipLoader size={20} color="#fff" />
              : "Book Now"}

          </button>

        </form>

      </div>

    </div>
  );
}

export default Booking;