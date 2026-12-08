const express = require("express");
const path = require("path");
const { db, hashPassword, verifyPassword } = require("./database");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(__dirname));

function parseInterests(raw) {
if (Array.isArray(raw)) return raw;
try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
} catch {
    return [];
}
}

app.post("/api/auth/register", (req, res) => {
const { name, email, password, role = "attendee", interests = ["Tech"] } = req.body;
const cleanEmail = String(email || "").trim().toLowerCase();
const cleanName = String(name || "").trim();
const cleanRole = role === "organiser" ? "organiser" : "attendee";

if (!cleanName || !cleanEmail || String(password || "").length < 6) {
    return res.status(400).json({ error: "Name, valid email, and password (6+ chars) are required." });
}

db.get("SELECT id FROM users WHERE email = ?", [cleanEmail], (err, existing) => {
    if (err) return res.status(500).json({ error: err.message });
    if (existing) return res.status(409).json({ error: "An account with this email already exists." });

    const id = `user_${Date.now()}`;
    const interestsList = cleanRole === "attendee"
    ? (Array.isArray(interests) && interests.length ? interests : ["Tech"])
    : [];
    const passwordHash = hashPassword(password);

    db.run(
    "INSERT INTO users (id, name, email, password_hash, role, interests) VALUES (?, ?, ?, ?, ?, ?)",
    [id, cleanName, cleanEmail, passwordHash, cleanRole, JSON.stringify(interestsList)],
    function (insertErr) {
        if (insertErr) return res.status(500).json({ error: insertErr.message });
        res.status(201).json({
        user: {
            id,
            name: cleanName,
            email: cleanEmail,
            role: cleanRole,
            interests: interestsList,
            bookedIds: [],
            savedIds: []
        }
        });
    }
    );
});
});

app.post("/api/auth/login", (req, res) => {
const { email, password, persona_id } = req.body;

const finishLogin = (userRow) => {
    if (!userRow) return res.status(401).json({ error: "Invalid email or password." });
    if (!persona_id && !verifyPassword(password, userRow.password_hash)) {
    return res.status(401).json({ error: "Invalid email or password." });
    }

    const userObj = {
    id: userRow.id,
    name: userRow.name,
    email: userRow.email,
    role: userRow.role,
    interests: parseInterests(userRow.interests),
    bookedIds: [],
    savedIds: []
    };

    db.all("SELECT DISTINCT event_id FROM bookings WHERE user_id = ?", [userRow.id], (bErr, bRows) => {
    if (!bErr) userObj.bookedIds = (bRows || []).map(r => String(r.event_id));
    db.all("SELECT DISTINCT event_id FROM saved_events WHERE user_id = ?", [userRow.id], (sErr, sRows) => {
        if (!sErr) userObj.savedIds = (sRows || []).map(r => String(r.event_id));
        res.json({ user: userObj });
    });
    });
};

if (persona_id) {
    db.get("SELECT * FROM users WHERE id = ?", [String(persona_id)], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    finishLogin(row);
    });
    return;
}

const cleanEmail = String(email || "").trim().toLowerCase();
if (!cleanEmail || !password) {
    return res.status(400).json({ error: "Email and password are required." });
}

  db.get("SELECT * FROM users WHERE email = ?", [cleanEmail], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    finishLogin(row);
});
});

app.post("/api/auth/reset-password", (req, res) => {
const { email, newPassword } = req.body;
const cleanEmail = String(email || "").trim().toLowerCase();
if (!cleanEmail || String(newPassword || "").length < 6) {
    return res.status(400).json({ error: "Valid email and new password (6+ chars) are required." });
}

db.get("SELECT id FROM users WHERE email = ?", [cleanEmail], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: "No account registered with that email address." });

    const newHash = hashPassword(newPassword);
    db.run("UPDATE users SET password_hash = ? WHERE id = ?", [newHash, row.id], (updErr) => {
    if (updErr) return res.status(500).json({ error: updErr.message });
    res.json({ updated: true, email: cleanEmail });
    });
});
});

app.put("/api/auth/profile", (req, res) => {
const { id, name, email, interests = [], newPassword = "" } = req.body;
const cleanEmail = String(email || "").trim().toLowerCase();
const cleanName = String(name || "").trim();

if (!id || !cleanName || !cleanEmail) {
    return res.status(400).json({ error: "User id, name, and email are required." });
}
if (newPassword && String(newPassword).length < 6) {
    return res.status(400).json({ error: "New password must be at least 6 characters." });
}

db.get("SELECT id FROM users WHERE email = ? AND id != ?", [cleanEmail, String(id)], (err, conflict) => {
    if (err) return res.status(500).json({ error: err.message });
    if (conflict) return res.status(409).json({ error: "Another account already uses that email." });

    const interestsJson = JSON.stringify(Array.isArray(interests) ? interests : []);
    if (newPassword) {
    const pwHash = hashPassword(newPassword);
    db.run(
        "UPDATE users SET name = ?, email = ?, interests = ?, password_hash = ? WHERE id = ?",
        [cleanName, cleanEmail, interestsJson, pwHash, String(id)],
        (updErr) => {
        if (updErr) return res.status(500).json({ error: updErr.message });
        res.json({ updated: true, name: cleanName, email: cleanEmail, interests: Array.isArray(interests) ? interests : [] });
        }
    );
    } else {
    db.run(
        "UPDATE users SET name = ?, email = ?, interests = ? WHERE id = ?",
        [cleanName, cleanEmail, interestsJson, String(id)],
        (updErr) => {
        if (updErr) return res.status(500).json({ error: updErr.message });
        res.json({ updated: true, name: cleanName, email: cleanEmail, interests: Array.isArray(interests) ? interests : [] });
        }
    );
    }
});
});

app.get("/api/health", (req, res) => {
res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.get("/api/events", (req, res) => {
  db.all("SELECT * FROM events ORDER BY id ASC", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows || []);
});
});

app.get("/api/bookings", (req, res) => {
const { user_id } = req.query;
if (!user_id) {
    return res.status(400).json({ error: "user_id query parameter is required" });
}

db.all(
    "SELECT DISTINCT event_id FROM bookings WHERE user_id = ?",
    [String(user_id)],
    (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ bookedIds: (rows || []).map((r) => String(r.event_id)) });
    }
);
});

app.post("/api/bookings", (req, res) => {
const { event_id, user_id = "att_nour", tickets_count = 1 } = req.body;
const tickets = Math.max(1, Math.min(10, parseInt(tickets_count, 10) || 1));

if (!event_id) {
    return res.status(400).json({ error: "event_id is required" });
}

const finishBooking = () => {
    db.run(
    "INSERT INTO bookings (event_id, user_id, tickets_count) VALUES (?, ?, ?)",
    [String(event_id), String(user_id), tickets],
    function (insertErr) {
        if (insertErr) return res.status(500).json({ error: insertErr.message });

        if (/^\d+$/.test(String(event_id))) {
        db.run(
            "UPDATE events SET booked_count = booked_count + ? WHERE id = ?",
            [tickets, Number(event_id)]
        );
        }

        res.status(201).json({
        booking_id: this.lastID,
        event_id,
        user_id,
        tickets_count: tickets
        });
    }
    );
};

if (/^\d+$/.test(String(event_id))) {
    db.get(
    "SELECT id, title, capacity, booked_count FROM events WHERE id = ?",
    [Number(event_id)],
    (err, evRow) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!evRow) return res.status(404).json({ error: "Event not found." });

        const seatsLeft = Math.max(0, Number(evRow.capacity || 0) - Number(evRow.booked_count || 0));
        if (seatsLeft <= 0) {
        return res.status(409).json({ error: "This event is sold out." });
        }
        if (tickets > seatsLeft) {
        return res.status(409).json({
            error: `Only ${seatsLeft} seat(s) left for "${evRow.title}".`
        });
        }
        finishBooking();
    }
    );
} else {
    finishBooking();
}
});

app.delete("/api/bookings", (req, res) => {
const { event_id, user_id } = req.query;
if (!event_id || !user_id) {
    return res.status(400).json({ error: "event_id and user_id are required" });
}

db.get(
    "SELECT COALESCE(SUM(tickets_count), 1) AS total_tickets FROM bookings WHERE event_id = ? AND user_id = ?",
    [String(event_id), String(user_id)],
    (findErr, row) => {
    if (findErr) return res.status(500).json({ error: findErr.message });
    const releasedTickets = Math.max(1, Number(row?.total_tickets) || 1);

    db.run(
        "DELETE FROM bookings WHERE event_id = ? AND user_id = ?",
        [String(event_id), String(user_id)],
        function (err) {
        if (err) return res.status(500).json({ error: err.message });

        if (this.changes > 0 && /^\d+$/.test(String(event_id))) {
            db.run(
            "UPDATE events SET booked_count = MAX(0, booked_count - ?) WHERE id = ?",
            [releasedTickets, Number(event_id)]
            );
        }

        res.json({ deleted: this.changes > 0, event_id, user_id, released_tickets: releasedTickets });
        }
    );
    }
);
});

app.get("/api/saved", (req, res) => {
const { user_id } = req.query;
if (!user_id) return res.status(400).json({ error: "user_id is required" });

db.all(
    "SELECT DISTINCT event_id FROM saved_events WHERE user_id = ?",
    [String(user_id)],
    (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ savedIds: (rows || []).map(r => String(r.event_id)) });
    }
);
});

app.post("/api/saved", (req, res) => {
const { event_id, user_id } = req.body;
if (!event_id || !user_id) return res.status(400).json({ error: "event_id and user_id are required" });

db.run(
    "INSERT OR IGNORE INTO saved_events (event_id, user_id) VALUES (?, ?)",
    [String(event_id), String(user_id)],
    function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ saved: true, event_id, user_id });
    }
);
});

app.delete("/api/saved", (req, res) => {
const { event_id, user_id } = req.query;
if (!event_id || !user_id) return res.status(400).json({ error: "event_id and user_id are required" });

db.run(
    "DELETE FROM saved_events WHERE event_id = ? AND user_id = ?",
    [String(event_id), String(user_id)],
    function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ removed: this.changes > 0, event_id, user_id });
    }
);
});

app.get("/api/events/:id/reviews", (req, res) => {
db.all(
    "SELECT author, rating, comment, created_at FROM reviews WHERE event_id = ? ORDER BY id DESC",
    [String(req.params.id)],
    (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ reviews: rows || [] });
    }
);
});

app.post("/api/events/:id/reviews", (req, res) => {
const { author = "Attendee", rating = 5, comment = "" } = req.body;
if (!String(comment).trim()) {
    return res.status(400).json({ error: "comment is required" });
}

db.run(
    "INSERT INTO reviews (event_id, author, rating, comment) VALUES (?, ?, ?, ?)",
    [String(req.params.id), String(author), Number(rating) || 5, String(comment).trim()],
    function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ id: this.lastID, author, rating: Number(rating) || 5, comment: String(comment).trim() });
    }
);
});

app.get("/api/events/:id/attendees", (req, res) => {
const eventId = String(req.params.id);
db.all(
    `SELECT b.id AS booking_id, b.user_id, b.tickets_count, b.created_at,
            u.name, u.email, u.role
    FROM bookings b
    LEFT JOIN users u ON b.user_id = u.id
    WHERE b.event_id = ?
    ORDER BY b.created_at DESC, b.id DESC`,
    [eventId],
    (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    const attendees = (rows || []).map((r) => ({
        booking_id: r.booking_id,
        user_id: r.user_id,
        name: r.name || r.user_id,
        email: r.email || "No email on record",
        role: r.role || "attendee",
        tickets_count: Number(r.tickets_count) || 1,
        created_at: r.created_at
    }));
    res.json({ attendees });
    }
);
});

app.delete("/api/events/:id", (req, res) => {
const eventIdParam = String(req.params.id);
const whereClause = /^\d+$/.test(eventIdParam) ? "WHERE id = ?" : "WHERE title = ?";
const params = /^\d+$/.test(eventIdParam) ? [Number(eventIdParam)] : [eventIdParam];

db.run(`DELETE FROM events ${whereClause}`, params, function (err) {
    if (err) return res.status(500).json({ error: err.message });
    db.run("DELETE FROM bookings WHERE event_id = ?", [eventIdParam]);
    db.run("DELETE FROM saved_events WHERE event_id = ?", [eventIdParam]);
    db.run("DELETE FROM reviews WHERE event_id = ?", [eventIdParam]);
    res.json({ deleted: this.changes > 0, id: req.params.id });
});
});

app.use((req, res) => {
res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => {
console.log(`EventHub running on http://localhost:${PORT}`);
});