const mongoose = require("mongoose");

const PredictionSchema = new mongoose.Schema({

  userId: String,

  Age: Number,
  Smoking: Number,
  AirPollution: Number,
  AlcoholUse: Number,
  GeneticRisk: Number,
  ChronicLungDisease: Number,
  Obesity: Number,

  prediction: String,
  probability: Number,

  createdAt: {
    type: Date,
    default: Date.now
  }

});

module.exports = mongoose.model("Prediction", PredictionSchema);