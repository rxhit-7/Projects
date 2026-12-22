from flask import Flask, request, jsonify
import joblib
import numpy as np

app = Flask(__name__)

model = joblib.load("model.pkl")
scaler = joblib.load("scaler.pkl")

FEATURE_ORDER = [
    "Age",
    "Smoking",
    "Air Pollution",
    "Alcohol use",
    "Genetic Risk",
    "chronic Lung Disease",
    "Obesity"
]

@app.route("/predict", methods=["POST"])
def predict():
    try:
        data = request.json

        input_data = {
            "Age": data["Age"],
            "Smoking": data["Smoking"],
            "Air Pollution": data["AirPollution"],
            "Alcohol use": data["AlcoholUse"],
            "Genetic Risk": data["GeneticRisk"],
            "chronic Lung Disease": data["ChronicLungDisease"],
            "Obesity": data["Obesity"]
        }

        features = [input_data[f] for f in FEATURE_ORDER]

        scaled = scaler.transform([features])

        prediction = model.predict(scaled)[0]
        probability = model.predict_proba(scaled)[0].max()

        # Create normalized contribution scores (0-1 scale)
        contributions = {
            key: float(value / 10) if key != "Age" else float(value / 100)
            for key, value in input_data.items()
        }

        return jsonify({
            "success": True,
            "prediction": prediction,
            "probability": float(probability),
            "inputs": input_data,
            "contributions": contributions
        })

    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        })

if __name__ == "__main__":
    app.run(port=5001)