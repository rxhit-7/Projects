import React, { useState } from "react";
import axios from "axios";

export default function AuthPanel({ setUser }) {

  const [isLogin, setIsLogin] = useState(true);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const handleChange = (e) => {

    setForm({
      ...form,
      [e.target.name]: e.target.value
    });

  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    const url = isLogin
      ? "http://localhost:5000/api/auth/login"
      : "http://localhost:5000/api/auth/register";

    try {

      const res = await axios.post(url, form);

      if (res.data.success) {

        if (isLogin) {

          localStorage.setItem("token", res.data.token);
          localStorage.setItem("userId", res.data.userId);

          setUser(res.data.userId);

        } else {

          alert("Account created successfully");
          setIsLogin(true);

        }

      } else {

        alert("Authentication failed");

      }

    } catch (error) {

      alert("Server error");

    }

  };

  return (

    <div className="auth-wrapper">

      <div className="auth-card">

        <h2>{isLogin ? "Login" : "Register"}</h2>

        <form onSubmit={handleSubmit}>

          {!isLogin && (

            <input
              name="name"
              placeholder="Name"
              onChange={handleChange}
              required
            />

          )}

          <input
            name="email"
            placeholder="Email"
            onChange={handleChange}
            required
          />

          <input
            type="password"
            name="password"
            placeholder="Password"
            onChange={handleChange}
            required
          />

          <button type="submit">
            {isLogin ? "Login" : "Register"}
          </button>

        </form>

        <p
          className="auth-switch"
          onClick={() => setIsLogin(!isLogin)}
        >

          {isLogin
            ? "Create account"
            : "Already have an account?"}

        </p>

      </div>

    </div>

  );
}