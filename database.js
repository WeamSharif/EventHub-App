const sqlite3 = require("sqlite3").verbose();
const path = require("path");
const crypto = require("crypto");

const dbPath = path.join(__dirname, "eventhub.db");
const db = new sqlite3.Database(dbPath, (err) => {
if (err) {
    console.error("Failed to connect to SQLite:", err.message);
} else {
    console.log("Connected to eventhub.db");
}
});

function hashPassword(plainPassword, existingSalt = null) {
const salt = existingSalt || crypto.randomBytes(16).toString("hex");
const derived = crypto.scryptSync(String(plainPassword), salt, 64).toString("hex");
return `${salt}:${derived}`;
}

function verifyPassword(plainPassword, storedHash) {
if (!storedHash || !String(storedHash).includes(":")) return false;
const [salt, originalHex] = String(storedHash).split(":");
const derivedHex = crypto.scryptSync(String(plainPassword), salt, 64).toString("hex");
const a = Buffer.from(originalHex, "hex");
const b = Buffer.from(derivedHex, "hex");
if (a.length !== b.length) return false;
return crypto.timingSafeEqual(a, b);
}

const DEFAULT_USERS = [
{
    id: "att_nour",
    name: "Nour El-Din",
    email: "nour@eventhub.eg",
    password: "password123",
    role: "attendee",
    interests: JSON.stringify(["Tech", "Academic", "Social", "Arts"])
},
{
    id: "att_omar",
    name: "Omar Farouk",
    email: "omar@eventhub.eg",
    password: "password123",
    role: "attendee",
    interests: JSON.stringify(["Arts", "Social", "Tech"])
},
{
    id: "org_salma",
    name: "Salma Hassan",
    email: "salma@eventhub.eg",
    password: "password123",
    role: "organiser",
    interests: JSON.stringify([])
},
{
    id: "org_karim",
    name: "Karim Mansour",
    email: "karim@eventhub.eg",
    password: "password123",
    role: "organiser",
    interests: JSON.stringify([])
}
];

function seedUsers() {
DEFAULT_USERS.forEach((u) => {
    db.get("SELECT id FROM users WHERE email = ?", [u.email.toLowerCase()], (err, row) => {
    if (err) {
        console.error("User seed check error:", err.message);
        return;
    }
    if (!row) {
        const pwHash = hashPassword(u.password);
        db.run(
        `INSERT INTO users (id, name, email, password_hash, role, interests)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [u.id, u.name, u.email.toLowerCase(), pwHash, u.role, u.interests],
        (insertErr) => {
            if (insertErr) console.error("User seed insert error:", insertErr.message);
        }
        );
    }
    });
});}

const PPTX_EVENTS = [
{
    title: "Python Workshop",
    category: "Tech",
    venue: "Main Hall • On campus",
    date: "2026-12-12T18:00",
    price: 0,
    capacity: 40,
    booked_count: 28,
    tags: JSON.stringify(["python", "tech", "coding", "workshop", "campus"]),
    description: "Hands-on Python session covering core programming concepts, live coding practice, and Q&A."
},
{
    title: "Intro to Machine Learning Lab",
    category: "Tech",
    venue: "Tech Lab 2 • On campus",
    date: "2026-12-14T17:00",
    price: 25,
    capacity: 30,
    booked_count: 16,
    tags: JSON.stringify(["ai", "machine learning", "tech", "data", "python"]),
    description: "Practical lab exploring supervised learning workflows, feature preparation, and model evaluation."
},
{
    title: "Academic & Tech Career Fair",
    category: "Academic",
    venue: "Conference Hall • On campus",
    date: "2026-12-19T11:00",
    price: 0,
    capacity: 120,
    booked_count: 84,
    tags: JSON.stringify(["academic", "career", "networking", "internships", "students"]),
    description: "Meet hiring teams, get CV feedback, and discover internships and entry-level opportunities."
},
{
    title: "Student Research & Thesis Showcase",
    category: "Academic",
    venue: "Auditorium B • On campus",
    date: "2026-12-22T14:00",
    price: 0,
    capacity: 80,
    booked_count: 35,
    tags: JSON.stringify(["academic", "research", "seminars", "presentations", "tech"]),
    description: "Student project presentations, posters, and open discussion with faculty and peers."
},
{
    title: "Campus Social & Networking Mixer",
    category: "Social",
    venue: "Student Commons • On campus",
    date: "2026-12-26T19:00",
    price: 15,
    capacity: 60,
    booked_count: 38,
    tags: JSON.stringify(["social", "community", "networking", "weekend", "music"]),
    description: "Relaxed evening meetup with light refreshments, music, and group introductions."
},
{
    title: "Board Games & Film Social",
    category: "Social",
    venue: "Lounge Hall • On campus",
    date: "2026-12-28T18:30",
    price: 10,
    capacity: 50,
    booked_count: 21,
    tags: JSON.stringify(["social", "games", "film", "community", "leisure"]),
    description: "Casual social evening featuring team board games, short films, and friendly conversation."
},
{
    title: "Digital & Visual Arts Studio",
    category: "Arts",
    venue: "Arts Studio • On campus",
    date: "2026-12-30T15:30",
    price: 20,
    capacity: 25,
    booked_count: 14,
    tags: JSON.stringify(["arts", "design", "illustration", "creative", "visual"]),
    description: "Guided creative session covering composition, color harmony, and character sketching."
},
{
    title: "Ceramics & Photography Exhibition",
    category: "Arts",
    venue: "Gallery Space • On campus",
    date: "2027-01-05T16:00",
    price: 0,
    capacity: 45,
    booked_count: 19,
    tags: JSON.stringify(["arts", "ceramics", "photography", "exhibition", "social"]),
    description: "Explore handmade ceramics and photography works created by students and local artists."
}
];

function seedEvents() {
PPTX_EVENTS.forEach((ev) => {
    db.get("SELECT id FROM events WHERE title = ?", [ev.title], (err, row) => {
    if (err) {
        console.error("Seed check error:", err.message);
        return;
    }
    if (!row) {
        db.run(
        `INSERT INTO events (title, category, venue, date, price, capacity, booked_count, tags, description)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            ev.title,
            ev.category,
            ev.venue,
            ev.date,
            ev.price,
            ev.capacity,
            ev.booked_count,
            ev.tags,
            ev.description
        ],
        (insertErr) => {
            if (insertErr) console.error("Seed insert error:", insertErr.message);
        }
        );
    }
    });
});
}

db.serialize(() => {
db.run(`
    CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'attendee',
    interests TEXT DEFAULT '[]',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`, (err) => {
    if (err) {
    console.error("Error creating users table:", err.message);
    } else {
    seedUsers();
    }
});

db.run(`
    CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    venue TEXT NOT NULL,
    date TEXT NOT NULL,
    price REAL DEFAULT 0,
    capacity INTEGER DEFAULT 40,
    booked_count INTEGER DEFAULT 0,
    tags TEXT,
    description TEXT
    )
`, (err) => {
    if (err) {
    console.error("Error creating events table:", err.message);
    } else {
    seedEvents();
    }
});

db.run(`
    CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    tickets_count INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`, (err) => {
    if (err) console.error("Error creating bookings table:", err.message);
});

db.run(`
    CREATE TABLE IF NOT EXISTS saved_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(event_id, user_id)
    )
`, (err) => {
    if (err) console.error("Error creating saved_events table:", err.message);
});

db.run(`
    CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id TEXT NOT NULL,
    author TEXT NOT NULL,
    rating INTEGER DEFAULT 5,
    comment TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`, (err) => {
    if (err) console.error("Error creating reviews table:", err.message);
});
});

module.exports = { db, hashPassword, verifyPassword };