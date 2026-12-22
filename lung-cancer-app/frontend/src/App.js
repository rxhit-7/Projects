import React, { useState } from "react";
import "./App.css";

import PredictionForm from "./components/PredictionForm";
import ResultCard from "./components/ResultCard";
import AuthPanel from "./components/AuthPanel";

function App() {

  const [user, setUser] = useState(
    localStorage.getItem("userId")
  );

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleLogout = () => {

    localStorage.clear();     
    setUser(null);            

  };

  return (

    <div className="app-container">

      {!user ? (

        <AuthPanel setUser={setUser} />

      ) : (

        <div className="main-card">

          {/* Logout button */}
          <div className="logout-container">
            <button onClick={handleLogout} className="logout-btn">
              Logout
            </button>
          </div>

          <h1 className="title">
            AI Lung Cancer Risk Predictor
          </h1>

          <p className="subtitle">
            Machine Learning Based Medical Risk Assessment
          </p>

          <PredictionForm
            setResult={setResult}
            setLoading={setLoading}
          />

          {loading && <p style={{marginTop:"20px"}}>Analyzing...</p>}

          <ResultCard result={result} />


        </div>

      )}

    </div>

  );
}

export default App;