import { useEffect, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import "./MyBookings.css";

function MyBookings() {

  const [bookings, setBookings] = useState([]);

  const token = localStorage.getItem("token");

  // =========================
  // LOAD BOOKINGS
  // =========================

  const loadBookings = () => {

    axios
      .get("http://127.0.0.1:8000/my-bookings", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      .then((res) => setBookings(res.data))
      .catch((err) => console.log(err));

  };

  useEffect(() => {
    loadBookings();
  }, []);

  // =========================
  // CANCEL BOOKING
  // =========================

  const cancelBooking = async (id) => {

    const confirm = await Swal.fire({
      title: "Cancel Booking?",
      text: "This booking will be removed",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes Cancel",
      cancelButtonText: "No"
    });

    if (!confirm.isConfirmed) return;

    try {

      await axios.delete(
        `http://127.0.0.1:8000/cancel-booking/${id}`
      );

      Swal.fire(
        "Cancelled!",
        "Booking removed successfully",
        "success"
      );

      loadBookings(); // reload bookings

    } catch (error) {

      console.log(error);

      Swal.fire(
        "Error",
        "Failed to cancel booking",
        "error"
      );

    }

  };

  // =========================
  // UI
  // =========================

  return (

    <div className="my-bookings-container">

      <h1 className="my-bookings-title">
        My Bookings
      </h1>

      {bookings.length === 0 ? (

        <div className="booking-card">
          <p>No bookings found.</p>
        </div>

      ) : (

        bookings.map((b) => (

          <div key={b.id} className="booking-card">

            <p>Table: {b.table_number}</p>

            <p>Date: {b.booking_date}</p>

            <p>Time: {b.booking_time}</p>

            <p>Status: {b.payment_status}</p>

            {b.payment_status === "Paid" ? (

              <button disabled className="paid-btn">
                Paid
              </button>

            ) : (

              <button
                className="cancel-btn"
                onClick={() => cancelBooking(b.id)}
              >
                Cancel
              </button>

            )}

          </div>

        ))

      )}

    </div>

  );

}

export default MyBookings;