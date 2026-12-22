const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();

const SECRET = "supersecretkey";


// REGISTER
router.post("/register", async (req, res) => {

  const { name, email, password } = req.body;

  try {

    const existingUser = await User.findOne({ email });

    if (existingUser)
      return res.json({ success: false, message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name,
      email,
      password: hashedPassword
    });

    await user.save();

    res.json({ success: true });

  } catch (error) {

    res.json({ success: false });

  }

});


// LOGIN
router.post("/login", async (req, res) => {

  const { email, password } = req.body;

  const user = await User.findOne({ email });

  if (!user)
    return res.json({ success: false });

  const validPassword = await bcrypt.compare(password, user.password);

  if (!validPassword)
    return res.json({ success: false });

  const token = jwt.sign(
    { id: user._id },
    SECRET
  );

  res.json({
    success: true,
    token,
    userId: user._id
  });

});

module.exports = router;