import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "./Login.css";

function Login() {

  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async (e) => {

    e.preventDefault();

    try {

      const res = await axios.post(
        "http://127.0.0.1:8000/login",
        {
          email: email,
          password: password
        }
      );

      // Save token
      localStorage.setItem("token", res.data.access_token);

      // Success popup
      Swal.fire({
        title: "Login Successful",
        icon: "success",
        timer: 1500,
        showConfirmButton: false
      });

      // Redirect
      setTimeout(() => {
        navigate("/dashboard");
      }, 1500);

    } catch (error) {

      Swal.fire({
        title: "Login Failed",
        text: error.response?.data?.detail || "Invalid credentials",
        icon: "error"
      });

    }

  };

  return (
<div className="login-container">

  <div className="login-card">

    <h1>Login</h1>

    <form onSubmit={handleLogin} autoComplete="off">

      <input
        type="email"
        placeholder="Enter Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <input
        type="password"
        placeholder="Enter Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <button type="submit">Login</button>

    </form>

    <p>
      Don't have an account?
      <span onClick={() => navigate("/register")}>
        Register
      </span>
    </p>

  </div>

</div>

  );

}

export default Login;