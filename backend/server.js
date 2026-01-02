const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "dessalegnabrehma22@gmail.com", // Your email
    pass: "javac++!@@@", // Your Gmail App Password
  },
});

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("./config/db");
const verifyAdmin = require("./middleware/auth");

const app = express();
const PORT = 5000;
const JWT_SECRET = "your_jwt_secret_key";

// Middlewares
app.use(cors());
app.use(express.json());

// --- AUTH MIDDLEWARE FOR VOLUNTEERS ---
const verifyToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token)
    return res.status(401).json({ error: "Access denied. No token provided." });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(403).json({ error: "Invalid or expired token." });
  }
};

// --- PUBLIC ROUTES ---

app.get("/api/status", (req, res) => {
  res.json({ message: "Backend Server is running!" });
});

app.post("/api/register", async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password)
    return res.status(400).json({ error: "All fields are required" });

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    await db.query(
      "INSERT INTO users (username, email, password, role_id) VALUES (?, ?, ?, ?)",
      [username, email, hashedPassword, 1]
    );
    res.status(201).json({ message: "User registered successfully!" });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY")
      res.status(400).json({ error: "Email already exists" });
    else res.status(500).json({ error: "Database error" });
  }
});

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  try {
    const [users] = await db.query(
      `SELECT u.*, r.role_name FROM users u JOIN roles r ON u.role_id = r.id WHERE u.email = ?`,
      [email]
    );

    if (users.length === 0)
      return res.status(401).json({ error: "User not found" });

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: "Wrong password" });

    const token = jwt.sign({ id: user.id, role: user.role_name }, JWT_SECRET, {
      expiresIn: "1h",
    });

    res.json({ token, role: user.role_name, username: user.username });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/events", async (req, res) => {
  try {
    const query = `
            SELECT e.*, 
            IFNULL(AVG(f.rating), 0) as avg_rating, 
            COUNT(f.id) as review_count
            FROM events e
            LEFT JOIN event_feedback f ON e.id = f.event_id
            GROUP BY e.id
            ORDER BY e.event_date ASC`;

    const [rows] = await db.query(query);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// --- VOLUNTEER PROTECTED ROUTES ---

app.post("/api/events/join", async (req, res) => {
  const { event_id, token } = req.body;
  if (!token)
    return res.status(401).json({ error: "Please login to join events" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    await db.query(
      "INSERT INTO event_participants (event_id, user_id) VALUES (?, ?)",
      [event_id, decoded.id]
    );
    res.status(201).json({ message: "You have joined the event!" });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY")
      res.status(400).json({ error: "Already registered for this event." });
    else res.status(500).json({ error: "Database error" });
  }
});

app.get("/api/user/events", verifyToken, async (req, res) => {
  try {
    // Corrected JOIN to use event_participants
    const query = `
            SELECT e.* FROM events e
            JOIN event_participants ep ON e.id = ep.event_id
            WHERE ep.user_id = ?`;
    const [rows] = await db.query(query, [req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch your events" });
  }
});

app.post("/api/events/feedback", async (req, res) => {
  const { event_id, rating, comment, token } = req.body;
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    await db.query(
      "INSERT INTO event_feedback (event_id, user_id, rating, comment) VALUES (?, ?, ?, ?)",
      [event_id, decoded.id, rating, comment]
    );
    res.status(201).json({ message: "Thank you for your feedback!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to submit feedback" });
  }
});

// --- ADMIN PROTECTED ROUTES ---

app.get("/api/admin/stats", verifyAdmin, async (req, res) => {
  try {
    const [[uCount]] = await db.query("SELECT COUNT(*) as count FROM users");
    const [[eCount]] = await db.query("SELECT COUNT(*) as count FROM events");
    res.json({
      totalVolunteers: uCount.count,
      totalEvents: eCount.count,
      pendingApprovals: 3,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/admin/users", verifyAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(`
            SELECT users.id, users.username, users.email, roles.role_name 
            FROM users JOIN roles ON users.role_id = roles.id`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/events/update/:id", verifyAdmin, async (req, res) => {
  const { title, description, event_date, location, max_volunteers } = req.body;
  try {
    const query = `UPDATE events SET title=?, description=?, event_date=?, location=?, max_volunteers=? WHERE id=?`;
    await db.query(query, [
      title,
      description,
      event_date,
      location,
      max_volunteers,
      req.params.id,
    ]);
    res.json({ message: "Event updated successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Update failed" });
  }
});

app.get("/api/admin/feedback", verifyAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(`
            SELECT f.rating, f.comment, e.title as event_name, u.username 
            FROM event_feedback f
            JOIN events e ON f.event_id = e.id
            JOIN users u ON f.user_id = u.id
            ORDER BY f.created_at DESC`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/admin/users/:id", verifyAdmin, async (req, res) => {
  try {
    await db.query("DELETE FROM users WHERE id = ?", [req.params.id]);
    res.json({ message: "User deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const sendJoinEmail = async (userEmail, username, eventTitle) => {
  const mailOptions = {
    from: '"Volunteer Hub" <dessalegnabreham22@gmail.com>',
    to: userEmail,
    subject: `Confirmation: You've joined ${eventTitle}!`,
    html: `
            <div style="font-family: Arial, sans-serif; border: 1px solid #ddd; padding: 20px; border-radius: 10px;">
                <h2 style="color: #2563eb;">Hello ${username}!</h2>
                <p>You have successfully registered for <strong>${eventTitle}</strong>.</p>
                <p>Thank you for contributing your time to make a difference in our community!</p>
                <hr>
                <p style="font-size: 0.8rem; color: #666;">You can view your event details anytime in your Profile dashboard.</p>
            </div>
        `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log("Confirmation email sent to:", userEmail);
  } catch (error) {
    console.error("Email error:", error);
  }
};

app.post("/api/events/join", async (req, res) => {
  const { event_id, token } = req.body;
  if (!token) return res.status(401).json({ error: "Please login" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user_id = decoded.id;

    // 1. Register in database
    await db.query(
      "INSERT INTO event_participants (event_id, user_id) VALUES (?, ?)",
      [event_id, user_id]
    );

    // 2. Fetch User and Event details for the email
    const [[userData]] = await db.query(
      "SELECT username, email FROM users WHERE id = ?",
      [user_id]
    );
    const [[eventData]] = await db.query(
      "SELECT title FROM events WHERE id = ?",
      [event_id]
    );

    // 3. Send the Email (Asynchronous)
    sendJoinEmail(userData.email, userData.username, eventData.title);

    res.status(201).json({
      message: "Joined successfully! Check your email for confirmation.",
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY")
      res.status(400).json({ error: "Already registered." });
    else res.status(500).json({ error: "Database error" });
  }
});

// --- ADMIN: PUBLISH NEW EVENT ---
app.post("/api/admin/events/add", verifyAdmin, async (req, res) => {
  const { title, description, category, location, event_date, max_volunteers } =
    req.body;

  try {
    const query = `INSERT INTO events (title, description, category, location, event_date, max_volunteers) VALUES (?, ?, ?, ?, ?, ?)`;
    await db.query(query, [
      title,
      description,
      category,
      location,
      event_date,
      max_volunteers,
    ]);
    res.status(201).json({ message: "Event published successfully!" });
  } catch (err) {
    console.error("Database Error:", err.message);
    res
      .status(500)
      .json({ error: "Database connection failed while saving event." });
  }
});
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
