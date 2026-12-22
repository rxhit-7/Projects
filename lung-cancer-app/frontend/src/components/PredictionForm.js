import React, { useState, useEffect } from "react";
import axios from "axios";

export default function PredictionForm({ setResult, setLoading }) {

  const [form, setForm] = useState({
    Age: "",
    Smoking: "",
    AirPollution: "",
    AlcoholUse: "",
    GeneticRisk: "",
    ChronicLungDisease: "",
    Obesity: ""
  });

  /* LOAD LAST SAVED ENTRY */

  useEffect(() => {

    const userId = localStorage.getItem("userId");

    if (!userId) return;

    axios
      .get(`http://localhost:5000/api/lastPrediction/${userId}`)
      .then(res => {

        if (!res.data) return;

        setForm({
          Age: res.data.Age,
          Smoking: res.data.Smoking,
          AirPollution: res.data.AirPollution,
          AlcoholUse: res.data.AlcoholUse,
          GeneticRisk: res.data.GeneticRisk,
          ChronicLungDisease: res.data.ChronicLungDisease,
          Obesity: res.data.Obesity
        });

      })
      .catch(() => console.log("No previous prediction"));

  }, []);

  const handleChange = (e) => {

    setForm({
      ...form,
      [e.target.name]: Number(e.target.value)
    });

  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    setLoading(true);
    setResult(null);

    try {

      const res = await axios.post(
        "http://localhost:5000/api/predict",
        {
          ...form,
          userId: localStorage.getItem("userId")
        }
      );

      setResult(res.data);

    } catch (error) {

      alert("Prediction failed");

    }

    setLoading(false);

  };

  return (

    <form onSubmit={handleSubmit}>

      <div className="guidelines">

        <strong>Input Guidelines:</strong>

        <ul>
          <li>Age: 10 – 100</li>
          <li>Other fields: 0 – 10 severity scale</li>
          <li>0 = Not Present</li>
          <li>10 = Very High</li>
        </ul>

      </div>

      <div className="form-grid">

        {Object.keys(form).map((key) => (

          <div key={key} className="input-group">

            <label>{key}</label>

            <input
              type="number"
              value={form[key]}
              min={key === "Age" ? 10 : 0}
              max={key === "Age" ? 100 : 10}
              name={key}
              required
              onChange={handleChange}
            />

          </div>

        ))}

      </div>

      <button className="predict-btn" type="submit">
        Predict Risk
      </button>

    </form>

  );

}