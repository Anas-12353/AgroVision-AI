/**
 * Simple JSON file-based user store — used when MongoDB is unavailable.
 * Users are stored in backend/data/users.json
 */
const fs   = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");

const DATA_DIR  = path.join(__dirname, "../data");
const USERS_FILE = path.join(DATA_DIR, "users.json");

function ensureFile() {
  if (!fs.existsSync(DATA_DIR))  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, "[]", "utf8");
}

function readUsers() {
  ensureFile();
  try {
    return JSON.parse(fs.readFileSync(USERS_FILE, "utf8"));
  } catch {
    return [];
  }
}

function writeUsers(users) {
  ensureFile();
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf8");
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

const fileStore = {
  async findByEmail(email) {
    const users = readUsers();
    return users.find((u) => u.email === email.toLowerCase()) || null;
  },

  async findById(id) {
    const users = readUsers();
    return users.find((u) => u.id === id) || null;
  },

  async create({ name, email, password, role = "user" }) {
    const users = readUsers();
    if (users.find((u) => u.email === email.toLowerCase())) {
      throw new Error("DUPLICATE_EMAIL");
    }
    const salt   = await bcrypt.genSalt(12);
    const hashed = await bcrypt.hash(password, salt);
    const user   = {
      id:        generateId(),
      name:      name.trim(),
      email:     email.toLowerCase().trim(),
      password:  hashed,
      role,
      createdAt: new Date().toISOString(),
      lastLogin: null,
    };
    users.push(user);
    writeUsers(users);
    return user;
  },

  async updateLastLogin(id) {
    const users = readUsers();
    const idx   = users.findIndex((u) => u.id === id);
    if (idx !== -1) {
      users[idx].lastLogin = new Date().toISOString();
      writeUsers(users);
      return users[idx];
    }
    return null;
  },

  async comparePassword(plainPassword, hashedPassword) {
    return bcrypt.compare(plainPassword, hashedPassword);
  },
};

module.exports = fileStore;
