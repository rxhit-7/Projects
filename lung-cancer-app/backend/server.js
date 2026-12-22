const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const axios = require("axios");


const authRoutes = require("./routes/auth");
const Prediction = require("./models/Prediction");

const app = express();

app.use(cors());
app.use(express.json());

mongoose.connect(
"mongodb+srv://rohit1:ihate123@cluster0.nagqnld.mongodb.net/?appName=Cluster0"
)
.then(() => console.log("MongoDB Connected"))
.catch(err => console.log(err));


app.use("/api/auth", authRoutes);


app.post("/api/predict", async (req, res) => {

  try {

    const userId = req.body.userId;

    const mlResponse = await axios.post(
      "http://127.0.0.1:5001/predict",
      req.body
    );

    const result = mlResponse.data;

    const newPrediction = new Prediction({

      userId: userId,

      Age: req.body.Age,
      Smoking: req.body.Smoking,
      AirPollution: req.body.AirPollution,
      AlcoholUse: req.body.AlcoholUse,
      GeneticRisk: req.body.GeneticRisk,
      ChronicLungDisease: req.body.ChronicLungDisease,
      Obesity: req.body.Obesity,

      prediction: result.prediction,
      probability: result.probability

    });

    await newPrediction.save();

    res.json(result);

  } catch (error) {

    console.log(error);
    res.status(500).json({ error: "Prediction failed" });

  }

});

app.get("/api/lastPrediction/:userId", async (req, res) => {

  try {

    const userId = req.params.userId;

    const last = await Prediction
      .findOne({ userId })
      .sort({ createdAt: -1 });

    res.json(last);

  } catch (error) {

    res.status(500).json({ error: "Failed to fetch last prediction" });

  }

});


app.listen(5000, () => {

  console.log("Node server running on port 5000");

});