const jwt       = require("jsonwebtoken");
const mongoose  = require("mongoose");
const fileStore = require("../services/fileUserStore");

const isMongoReady = () => mongoose.connection.readyState === 1;

const signToken = (userId) =>
  jwt.sign({ id: String(userId) }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

// ── Register ─────────────────────────────────────────────────────────────────
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email and password are required" });
    }
    if (name.trim().length < 2) {
      return res.status(400).json({ error: "Name must be at least 2 characters" });
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    let user;

    if (isMongoReady()) {
      // ── MongoDB path ──────────────────────────────────────────────────────
      const User   = require("../models/User");
      const exists = await User.findOne({ email: email.toLowerCase() });
      if (exists) return res.status(409).json({ error: "An account with this email already exists" });
      user = await User.create({ name, email, password });
    } else {
      // ── File store path ───────────────────────────────────────────────────
      try {
        user = await fileStore.create({ name, email, password });
      } catch (e) {
        if (e.message === "DUPLICATE_EMAIL") {
          return res.status(409).json({ error: "An account with this email already exists" });
        }
        throw e;
      }
    }

    const token = signToken(user._id ?? user.id);
    return res.status(201).json({
      token,
      user: { id: user._id ?? user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    if (err.name === "ValidationError") {
      const msg = Object.values(err.errors)[0]?.message;
      return res.status(400).json({ error: msg });
    }
    console.error("Register error:", err);
    return res.status(500).json({ error: "Registration failed. Please try again." });
  }
};

// ── Login ─────────────────────────────────────────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    let user;
    let passwordMatch = false;

    if (isMongoReady()) {
      // ── MongoDB path ──────────────────────────────────────────────────────
      const User = require("../models/User");
      user = await User.findOne({ email: email.toLowerCase() }).select("+password");
      if (!user) return res.status(401).json({ error: "Invalid email or password" });
      passwordMatch = await user.comparePassword(password);
      if (passwordMatch) {
        user.lastLogin = new Date();
        await user.save({ validateBeforeSave: false });
      }
    } else {
      // ── File store path ───────────────────────────────────────────────────
      user = await fileStore.findByEmail(email);
      if (!user) return res.status(401).json({ error: "Invalid email or password" });
      passwordMatch = await fileStore.comparePassword(password, user.password);
      if (passwordMatch) await fileStore.updateLastLogin(user.id);
    }

    if (!passwordMatch) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = signToken(user._id ?? user.id);
    return res.json({
      token,
      user: {
        id:        user._id ?? user.id,
        name:      user.name,
        email:     user.email,
        role:      user.role,
        lastLogin: user.lastLogin,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Login failed. Please try again." });
  }
};

// ── Get current user ──────────────────────────────────────────────────────────
exports.getMe = async (req, res) => {
  try {
    let user;

    if (isMongoReady()) {
      const User = require("../models/User");
      user = await User.findById(req.user.id);
    } else {
      user = await fileStore.findById(req.user.id);
    }

    if (!user) return res.status(404).json({ error: "User not found" });

    return res.json({
      user: {
        id:        user._id ?? user.id,
        name:      user.name,
        email:     user.email,
        role:      user.role,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    console.error("GetMe error:", err);
    return res.status(500).json({ error: "Failed to fetch user" });
  }
};
