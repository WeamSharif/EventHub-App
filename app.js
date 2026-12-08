/* =========================================================
EventHub Front-End State & Logic
- Follows EventHub.pptx categories (Tech, Academic, Social, Arts)
  and event card details (Python Workshop, date/time, venue, seats)
- Default logged-out state + Dedicated Auth View
- Client-side ML Content-Based Recommendation Engine
- "Are you sure you want to join/cancel?" prompt + Confirmation Box
- Event Reviews (View & Write)
- Organiser Add / Edit Event Workflow
- SQLite backend sync (/api/events, /api/bookings, /api/auth/*) + localStorage
   ========================================================= */

// 1. DEMO ACCOUNTS (Logged out by default)
let accounts = [
  {
    id: "att_nour",
    name: "Nour El-Din",
    email: "nour@eventhub.eg",
    password: "password123",
    role: "attendee",
    interests: ["Tech", "Academic", "Social", "Arts"],
    bookedIds: [],
    savedIds: []
  },
  {
    id: "att_omar",
    name: "Omar Farouk",
    email: "omar@eventhub.eg",
    password: "password123",
    role: "attendee",
    interests: ["Arts", "Social", "Tech"],
    bookedIds: [],
    savedIds: []
  },
  {
    id: "org_salma",
    name: "Salma Hassan",
    email: "salma@eventhub.eg",
    password: "password123",
    role: "organiser"
  },
  {
    id: "org_karim",
    name: "Karim Mansour",
    email: "karim@eventhub.eg",
    password: "password123",
    role: "organiser"
  }
];

// 2. EVENTS FOLLOWING PPTX STRUCTURE & CATEGORIES
let events = [
  {
    id: "ev_python_workshop",
    organiserId: "org_salma",
    organiserName: "Salma Hassan",
    title: "Python Workshop",
    category: "Tech",
    venue: "Main Hall • On campus",
    date: "2026-12-12T18:00",
    price: 0,
    capacity: 40,
    bookedCount: 28,
    tags: ["python", "tech", "coding", "workshop", "campus"],
    description: "Hands-on Python session covering core programming concepts, live coding practice, and Q&A.",
    reviews: [
      { author: "Nour El-Din", rating: 5, comment: "Super clear examples and great mentors!" }
    ]
  },
  {
    id: "ev_ai_ml_workshop",
    organiserId: "org_salma",
    organiserName: "Salma Hassan",
    title: "Intro to Machine Learning Lab",
    category: "Tech",
    venue: "Tech Lab 2 • On campus",
    date: "2026-12-14T17:00",
    price: 25,
    capacity: 30,
    bookedCount: 16,
    tags: ["ai", "machine learning", "tech", "data", "python"],
    description: "Practical lab exploring supervised learning workflows, feature preparation, and model evaluation.",
    reviews: []
  },
  {
    id: "ev_career_fair",
    organiserId: "org_salma",
    organiserName: "Salma Hassan",
    title: "Academic & Tech Career Fair",
    category: "Academic",
    venue: "Conference Hall • On campus",
    date: "2026-12-19T11:00",
    price: 0,
    capacity: 120,
    bookedCount: 84,
    tags: ["academic", "career", "networking", "internships", "students"],
    description: "Meet hiring teams, get CV feedback, and discover internships and entry-level opportunities.",
    reviews: [
      { author: "Youssef Tarek", rating: 4, comment: "Helpful portfolio tips and friendly recruiters." }
    ]
  },
  {
    id: "ev_research_showcase",
    organiserId: "org_karim",
    organiserName: "Karim Mansour",
    title: "Student Research & Thesis Showcase",
    category: "Academic",
    venue: "Auditorium B • On campus",
    date: "2026-12-22T14:00",
    price: 0,
    capacity: 80,
    bookedCount: 35,
    tags: ["academic", "research", "seminars", "presentations", "tech"],
    description: "Student project presentations, posters, and open discussion with faculty and peers.",
    reviews: []
  },
  {
    id: "ev_social_mixer",
    organiserId: "org_karim",
    organiserName: "Karim Mansour",
    title: "Campus Social & Networking Mixer",
    category: "Social",
    venue: "Student Commons • On campus",
    date: "2026-12-26T19:00",
    price: 15,
    capacity: 60,
    bookedCount: 38,
    tags: ["social", "community", "networking", "weekend", "music"],
    description: "Relaxed evening meetup with light refreshments, music, and group introductions.",
    reviews: []
  },
  {
    id: "ev_board_game_night",
    organiserId: "org_karim",
    organiserName: "Karim Mansour",
    title: "Board Games & Film Social",
    category: "Social",
    venue: "Lounge Hall • On campus",
    date: "2026-12-28T18:30",
    price: 10,
    capacity: 50,
    bookedCount: 21,
    tags: ["social", "games", "film", "community", "leisure"],
    description: "Casual social evening featuring team board games, short films, and friendly conversation.",
    reviews: []
  },
  {
    id: "ev_arts_studio",
    organiserId: "org_salma",
    organiserName: "Salma Hassan",
    title: "Digital & Visual Arts Studio",
    category: "Arts",
    venue: "Arts Studio • On campus",
    date: "2026-12-30T15:30",
    price: 20,
    capacity: 25,
    bookedCount: 14,
    tags: ["arts", "design", "illustration", "creative", "visual"],
    description: "Guided creative session covering composition, color harmony, and character sketching.",
    reviews: [
      { author: "Omar Farouk", rating: 5, comment: "Welcoming atmosphere and great creative prompts!" }
    ]
  },
  {
    id: "ev_ceramics_exhibition",
    organiserId: "org_karim",
    organiserName: "Karim Mansour",
    title: "Ceramics & Photography Exhibition",
    category: "Arts",
    venue: "Gallery Space • On campus",
    date: "2027-01-05T16:00",
    price: 0,
    capacity: 45,
    bookedCount: 19,
    tags: ["arts", "ceramics", "photography", "exhibition", "social"],
    description: "Explore handmade ceramics and photography works created by students and local artists.",
    reviews: []
  }
];

// Application State (Default: Logged Out)
let currentUser = null;
let activeEventDetailId = null;
let pendingConfirmAction = null;

function findEventById(eventId) {
  return events.find(e => String(e.id) === String(eventId));
}

function normalizeEventRow(ev) {
  const capacity = Number(ev.capacity ?? ev.seats_total ?? 40);
  const bookedCount =
    ev.bookedCount !== undefined
      ? Number(ev.bookedCount)
      : ev.seats_available !== undefined
        ? Math.max(0, capacity - Number(ev.seats_available))
        : 0;

  let parsedTags = [];
  if (Array.isArray(ev.tags)) {
    parsedTags = ev.tags;
  } else if (typeof ev.tags === "string" && ev.tags.trim()) {
    try {
      const jsonTags = JSON.parse(ev.tags);
      parsedTags = Array.isArray(jsonTags) ? jsonTags : ev.tags.split(",").map(t => t.trim());
    } catch {
      parsedTags = ev.tags.split(",").map(t => t.trim());
    }
  } else {
    parsedTags = [String(ev.category || "event").toLowerCase()];
  }

  let parsedReviews = [];
  if (Array.isArray(ev.reviews)) {
    parsedReviews = ev.reviews;
  } else if (typeof ev.reviews === "string" && ev.reviews.trim()) {
    try {
      const jsonReviews = JSON.parse(ev.reviews);
      if (Array.isArray(jsonReviews)) parsedReviews = jsonReviews;
    } catch {
      parsedReviews = [];
    }
  }

  return {
    id: ev.id,
    organiserId: ev.organiserId || ev.organizer_id || "org_salma",
    organiserName: ev.organiserName || ev.organizer_name || "Salma Hassan",
    title: ev.title || "Untitled Event",
    category: ev.category || "Tech",
    venue: ev.venue || "Main Hall • On campus",
    date: ev.date || ev.event_date || "2026-12-18T18:00",
    price: Number(ev.price ?? ev.priceEGP ?? ev.price_egp ?? 0),
    capacity,
    bookedCount,
    tags: parsedTags.filter(Boolean),
    description: ev.description || "",
    reviews: parsedReviews
  };
}

// =========================================================
// 3. MACHINE LEARNING RECOMMENDATION ENGINE (Content-Based)
// =========================================================
function computeMLRecommendations(user) {
  if (!user || user.role !== "attendee") return [];

  const profileWeights = {};
  (user.interests || []).forEach(interest => {
    const key = String(interest).toLowerCase();
    profileWeights[key] = (profileWeights[key] || 0) + 3;
  });

  (user.bookedIds || []).forEach(evId => {
    const bookedEv = findEventById(evId);
    if (bookedEv) {
      const catKey = String(bookedEv.category || "").toLowerCase();
      if (catKey) profileWeights[catKey] = (profileWeights[catKey] || 0) + 2;
      (bookedEv.tags || []).forEach(t => {
        const tagKey = String(t).toLowerCase();
        profileWeights[tagKey] = (profileWeights[tagKey] || 0) + 1;
      });
    }
  });

  const bookedSet = new Set((user.bookedIds || []).map(String));

  return events
    .filter(ev => !bookedSet.has(String(ev.id)))
    .map(ev => {
      let rawScore = 0;
      const evFeatures = [
        String(ev.category || "").toLowerCase(),
        ...(ev.tags || []).map(t => String(t).toLowerCase())
      ];
      evFeatures.forEach(feat => {
        if (profileWeights[feat]) rawScore += profileWeights[feat];
      });
      const matchPercent = Math.min(99, Math.max(55, 55 + rawScore * 7));
      return { event: ev, score: rawScore, matchPercent };
    })
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

// =========================================================
// 4. HELPER UTILITIES & CONFIRMATION MESSAGES
// =========================================================
function showConfirmation(message, isCancel = false) {
  const toast = document.getElementById("toast-banner");
  if (!toast) return;
  toast.textContent = message;
  toast.className = isCancel ? "toast cancel" : "toast";
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.classList.add("hidden");
  }, 4200);
}

function showActionConfirmationBox(title, details, isCancel = false) {
  const box = document.getElementById("confirmation-box");
  if (!box) return;
  document.getElementById("confirmation-title").textContent = title;
  document.getElementById("confirmation-details").textContent = details;
  box.className = isCancel ? "confirmation-box cancel" : "confirmation-box";
}

document.getElementById("close-confirmation-btn")?.addEventListener("click", () => {
  document.getElementById("confirmation-box")?.classList.add("hidden");
});

function formatPrice(price) {
  return Number(price) === 0 ? "Free" : `$${Number(price)}`;
}

function formatDate(isoString) {
  if (!isoString) return "Date TBA";
  const hasTime = String(isoString).includes("T") || String(isoString).includes(":");
  const normalized = hasTime ? isoString : `${isoString}T18:00:00`;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return String(isoString);

  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(hasTime ? { hour: "2-digit", minute: "2-digit" } : {})
  });
}

function matchesDateFilter(isoString, filterVal) {
  if (!filterVal || filterVal === "All") return true;
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return true;

  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  if (filterVal === "Today") {
    return d >= startToday && d <= endToday;
  }
  if (filterVal === "This Weekend") {
    const day = startToday.getDay();
    const daysToFri = (5 - day + 7) % 7;
    const fri = new Date(startToday);
    fri.setDate(startToday.getDate() + daysToFri);
    const sunEnd = new Date(fri);
    sunEnd.setDate(fri.getDate() + 2);
    sunEnd.setHours(23, 59, 59, 999);
    return d >= fri && d <= sunEnd;
  }
  if (filterVal === "This Month") {
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }
  return true;
}

// =========================================================
// 5. RENDERING FUNCTIONS
// =========================================================
function updateNavbar() {
  const authControls = document.getElementById("auth-controls");
  const navMyHub = document.getElementById("nav-my-hub");
  const navOrganiser = document.getElementById("nav-organiser");

  if (!currentUser) {
    navMyHub?.classList.add("hidden");
    navOrganiser?.classList.add("hidden");
    if (authControls) {
      authControls.innerHTML = `<button id="open-login-btn" class="btn btn-primary" type="button">Log In</button>`;
      document.getElementById("open-login-btn")?.addEventListener("click", () => {
        openAuthPage("login");
      });
    }
  } else {
    if (authControls) {
      authControls.innerHTML = `
        <div class="user-pill">
          <span><strong>${currentUser.name}</strong> (${currentUser.role})</span>
          <button id="logout-btn" class="btn btn-outline btn-sm" type="button">Log Out</button>
        </div>
      `;
      document.getElementById("logout-btn")?.addEventListener("click", logoutUser);
    }

    if (currentUser.role === "attendee") {
      navMyHub?.classList.remove("hidden");
      navOrganiser?.classList.add("hidden");
    } else {
      navOrganiser?.classList.remove("hidden");
      navMyHub?.classList.add("hidden");
    }
  }
}

function createEventCardHTML(ev, options = {}) {
  const seatsLeft = Math.max(0, Number(ev.capacity || 0) - Number(ev.bookedCount || 0));
  const isFull = seatsLeft <= 0;
  const bookedIds = (currentUser?.bookedIds || []).map(String);
  const savedIds = (currentUser?.savedIds || []).map(String);
  const isBooked = currentUser?.role === "attendee" && bookedIds.includes(String(ev.id));
  const isSaved = currentUser?.role === "attendee" && savedIds.includes(String(ev.id));
  const reviewsCount = Array.isArray(ev.reviews) ? ev.reviews.length : 0;

  let actionButtons = `<button class="btn btn-outline btn-sm" type="button" onclick="openEventDetails('${ev.id}')">Details &amp; Reviews</button>`;

  
  // Inside createEventCardHTML(ev, options = {}) where options.isOrganiserView is true:
if (options.isOrganiserView) {
  actionButtons = `
    <button class="btn btn-primary btn-sm" type="button" onclick="startEditEvent('${ev.id}')">Edit Event</button>
    <button class="btn btn-outline btn-sm" type="button" onclick="openEventAttendees('${ev.id}')">Attendees</button>
    <button class="btn btn-outline btn-sm" type="button" onclick="openEventDetails('${ev.id}')">Reviews (${reviewsCount})</button>
    <button class="btn btn-danger btn-sm" type="button" onclick="askDeleteEvent('${ev.id}')">Delete</button>
  `;
  } else if (!currentUser) {
    actionButtons += `<button class="btn btn-primary btn-sm" type="button" onclick="openAuthPage('login')">Log in to Book</button>`;
  } else if (currentUser.role === "attendee") {
    if (isBooked) {
      actionButtons += `<button class="btn btn-danger btn-sm" type="button" onclick="askCancelBooking('${ev.id}')">Cancel Booking</button>`;
    } else if (isFull) {
      actionButtons += `<button class="btn btn-primary btn-sm" type="button" disabled>Sold Out</button>`;
    } else {
      actionButtons += `<button class="btn btn-primary btn-sm" type="button" onclick="askJoinEvent('${ev.id}')">Book Seat</button>`;
    }
  }

  return `
    <article class="event-card">
      <div class="card-banner ${ev.category}">
        <span class="tag-chip">${ev.category}</span>
        ${options.matchPercent ? `<span class="ml-score-badge">${options.matchPercent}% Match</span>` : `<span class="tag-chip">${ev.category}</span>`}
      </div>
      <div class="card-body">
        <div class="card-meta">${formatDate(ev.date)}</div>
        <h3 class="card-title">${ev.title}</h3>
        <p class="card-venue">${ev.venue}</p>
        <div class="card-footer-info">
          <span class="price-tag">${formatPrice(ev.price)}</span>
          <span class="${seatsLeft <= 5 ? "seats-low" : ""}">
            ${isFull ? "0 seats left (Full)" : `${seatsLeft} seats left`}
          </span>
        </div>
        <div class="card-actions">
          ${actionButtons}
          ${currentUser?.role === "attendee" && !options.isOrganiserView ? `
            <button class="icon-btn" type="button" title="Save to Watchlist" onclick="toggleSaveEvent('${ev.id}')">
              ${isSaved ? "❤️" : "🤍"}
            </button>
          ` : ""}
        </div>
      </div>
    </article>
  `;
}

function renderDiscoverView() {
  const searchVal = (document.getElementById("search-input")?.value || "").toLowerCase().trim();
  const catVal = document.getElementById("filter-category")?.value || "All";
  const dateVal = document.getElementById("filter-date")?.value || "All";
  const priceVal = document.getElementById("filter-price")?.value || "All";

  const mlSection = document.getElementById("ml-recommendations-section");
  const recGrid = document.getElementById("recommended-grid");
  if (mlSection && recGrid) {
    if (currentUser && currentUser.role === "attendee") {
      const recs = computeMLRecommendations(currentUser);
      mlSection.classList.remove("hidden");
      const mlExplanation = document.getElementById("ml-explanation");
      if (mlExplanation) {
        mlExplanation.textContent =
          `Tailored for ${currentUser.name} based on interests: ${(currentUser.interests || []).join(", ") || "All categories"}.`;
      }
      recGrid.innerHTML = recs.length
        ? recs.map(r => createEventCardHTML(r.event, { matchPercent: r.matchPercent })).join("")
        : `<p class="muted-text">You've booked all matching events! Choose your interests to explore more.</p>`;
    } else {
      mlSection.classList.add("hidden");
    }
  }

  const filtered = events.filter(ev => {
    const tags = Array.isArray(ev.tags) ? ev.tags : [];
    const matchesSearch =
      !searchVal ||
      String(ev.title || "").toLowerCase().includes(searchVal) ||
      String(ev.venue || "").toLowerCase().includes(searchVal) ||
      tags.some(t => String(t).toLowerCase().includes(searchVal));
    const matchesCat = catVal === "All" || ev.category === catVal;
    const matchesDate = matchesDateFilter(ev.date, dateVal);
    const price = Number(ev.price ?? 0);
    const matchesPrice =
      priceVal === "All" ||
      (priceVal === "Free" && price === 0) ||
      (priceVal === "Paid" && price > 0);
    return matchesSearch && matchesCat && matchesDate && matchesPrice;
  });

  const countEl = document.getElementById("events-count");
  if (countEl) {
    countEl.textContent = `Showing ${filtered.length} event(s)`;
  }

  const trendingGrid = document.getElementById("trending-grid");
  if (trendingGrid) {
    const trendingEvents = [...events]
      .sort((a, b) => Number(b.bookedCount || 0) - Number(a.bookedCount || 0))
      .slice(0, 3);
    trendingGrid.innerHTML = trendingEvents.length
      ? trendingEvents.map(ev => createEventCardHTML(ev)).join("")
      : `<p class="muted-text">No trending events right now.</p>`;
  }

  const gridEl = document.getElementById("events-grid");
  if (gridEl) {
    gridEl.innerHTML = filtered.length
      ? filtered.map(ev => createEventCardHTML(ev)).join("")
      : `<div style="display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap;"><p class="muted-text">No events match your current filters.</p><button type="button" class="btn btn-outline btn-sm" onclick="resetDiscoveryFilters()">Reset Filters</button></div>`;
  }
}

function escapeIcsText(str) {
  return String(str || "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function toIcsUtcStamp(dateObj) {
  return dateObj.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function buildIcsCalendar(eventList) {
  const nowStamp = toIcsUtcStamp(new Date());
  const vevents = eventList.map((ev, idx) => {
    const start = new Date(ev.date);
    const validStart = Number.isNaN(start.getTime()) ? new Date(Date.now() + 86400000) : start;
    const end = new Date(validStart.getTime() + 2 * 60 * 60 * 1000);
    const uid = `eventhub-${ev.id || idx}-${validStart.getTime()}@eventhub.app`;

    return [
      "BEGIN:VEVENT",
      `UID:${escapeIcsText(uid)}`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${toIcsUtcStamp(validStart)}`,
      `DTEND:${toIcsUtcStamp(end)}`,
      `SUMMARY:${escapeIcsText(ev.title)}`,
      `LOCATION:${escapeIcsText(ev.venue)}`,
      `DESCRIPTION:${escapeIcsText(`${ev.category} event (${formatPrice(ev.price)}). ${ev.description || ""}`)}`,
      "END:VEVENT"
    ].join("\r\n");
  });

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EventHub//Personal Schedule//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...vevents,
    "END:VCALENDAR"
  ].join("\r\n");
}

function downloadIcsFile(filename, icsContent) {
  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportEventToCalendar(eventId) {
  const ev = findEventById(eventId);
  if (!ev) return;
  const slug = String(ev.title || "event")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  downloadIcsFile(`${slug || "eventhub-event"}.ics`, buildIcsCalendar([ev]));
  showConfirmation(`Exported "${ev.title}" to calendar (.ics).`);
}

function exportAllRegisteredToCalendar() {
  if (!currentUser || currentUser.role !== "attendee") return openAuthPage("login");
  const bookedIds = (currentUser.bookedIds || []).map(String);
  const registeredEvents = events.filter(ev => bookedIds.includes(String(ev.id)));
  if (!registeredEvents.length) {
    return showConfirmation("You have no registered events to export yet.", true);
  }
  downloadIcsFile("eventhub-my-schedule.ics", buildIcsCalendar(registeredEvents));
  showConfirmation(`Exported ${registeredEvents.length} registered event(s) to .ics calendar.`);
}

function populateAccountSettingsForm() {
  if (!currentUser) return;
  const nameEl = document.getElementById("settings-name");
  const emailEl = document.getElementById("settings-email");
  const passEl = document.getElementById("settings-new-password");

  if (nameEl) nameEl.value = currentUser.name || "";
  if (emailEl) emailEl.value = currentUser.email || "";
  if (passEl) passEl.value = "";

  const userInterests = new Set(currentUser.interests || []);
  document.querySelectorAll(".settings-interest").forEach(cb => {
    cb.checked = userInterests.has(cb.value);
  });
}

function renderMyHubView() {
  if (!currentUser || currentUser.role !== "attendee") return;
  const bookedIds = (currentUser.bookedIds || []).map(String);
  const savedIds = (currentUser.savedIds || []).map(String);

  const summaryEl = document.getElementById("hub-user-summary");
  if (summaryEl) {
    summaryEl.textContent =
      `${currentUser.name} • Registered Events: ${bookedIds.length} | Saved Events: ${savedIds.length}`;
  }

  const registeredEvents = events.filter(ev => bookedIds.includes(String(ev.id)));
  const savedEvents = events.filter(ev => savedIds.includes(String(ev.id)));

  const exportAllBtn = document.getElementById("export-all-calendar-btn");
  if (exportAllBtn) {
    exportAllBtn.disabled = registeredEvents.length === 0;
  }

  const regList = document.getElementById("hub-registered-list");
  if (regList) {
    regList.innerHTML = registeredEvents.length
      ? registeredEvents.map(ev => {
          const cardHtml = createEventCardHTML(ev);
          const calBtn = `<button class="btn btn-outline btn-sm" type="button" onclick="exportEventToCalendar('${ev.id}')">Add to Calendar (.ics)</button>`;
          return cardHtml.replace(
            `<div class="card-actions">`,
            `<div class="card-actions">${calBtn}`
          );
        }).join("")
      : `<p class="muted-text">You haven't registered for any events yet. Browse Discover to RSVP!</p>`;
  }

  const savedList = document.getElementById("hub-saved-list");
  if (savedList) {
    savedList.innerHTML = savedEvents.length
      ? savedEvents.map(ev => createEventCardHTML(ev)).join("")
      : `<p class="muted-text">No saved events yet. Bookmark events from Discover.</p>`;
  }

  populateAccountSettingsForm();
}

function renderOrganiserView() {
  if (!currentUser || currentUser.role !== "organiser") return;
  const myEvents = events.filter(ev => String(ev.organiserId) === String(currentUser.id));
  const orgGrid = document.getElementById("organiser-events-grid");
  if (orgGrid) {
    orgGrid.innerHTML = myEvents.length
      ? myEvents.map(ev => createEventCardHTML(ev, { isOrganiserView: true })).join("")
      : `<p class="muted-text">You haven't created any events yet. Click "+ Create New Event" above.</p>`;
  }
}

function refreshAllViews() {
  updateNavbar();
  renderDiscoverView();
  renderMyHubView();
  renderOrganiserView();
}

// =========================================================
// 6. AUTHENTICATION FLOW (LOGIN, REGISTER, FORGOT PASSWORD)
// =========================================================
function setAuthMode(mode) {
  document.querySelectorAll(".auth-tab").forEach(tab => {
    tab.classList.toggle("active", tab.dataset.authMode === mode);
  });
  document.getElementById("auth-panel-login")?.classList.toggle("hidden", mode !== "login");
  document.getElementById("auth-panel-register")?.classList.toggle("hidden", mode !== "register");
  document.getElementById("auth-panel-forgot")?.classList.toggle("hidden", mode !== "forgot");
}

function openAuthPage(mode = "login") {
  setAuthMode(mode);
  switchView("auth");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function syncUserBookings() {
  if (!currentUser || currentUser.role !== "attendee") return;
  try {
    const [bRes, sRes] = await Promise.all([
      fetch(`/api/bookings?user_id=${encodeURIComponent(currentUser.id)}`),
      fetch(`/api/saved?user_id=${encodeURIComponent(currentUser.id)}`)
    ]);
    if (bRes.ok) {
      const bData = await bRes.json();
      if (Array.isArray(bData.bookedIds)) currentUser.bookedIds = bData.bookedIds;
    }
    if (sRes.ok) {
      const sData = await sRes.json();
      if (Array.isArray(sData.savedIds)) currentUser.savedIds = sData.savedIds;
    }
    localStorage.setItem("eventhub_user", JSON.stringify(currentUser));
  } catch (err) {
    console.warn("Could not sync bookings/saved events from API:", err);
  }
}

async function completeLogin(accountObj) {
  currentUser = JSON.parse(JSON.stringify(accountObj));
  localStorage.setItem("eventhub_user", JSON.stringify(currentUser));
  await syncUserBookings();
  showConfirmation(`Logged in as ${currentUser.name} (${currentUser.role})`);
  switchView(currentUser.role === "organiser" ? "organiser" : "discover");
  refreshAllViews();
}

async function loginAsPersona(personaKey) {
  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ persona_id: personaKey })
    });
    if (res.ok) {
      const data = await res.json();
      if (data.user) return completeLogin(data.user);
    }
  } catch (err) {
    console.warn("Falling back to local persona login:", err);
  }
  const persona = accounts.find(acc => acc.id === personaKey);
  if (persona) completeLogin(persona);
}

function logoutUser() {
  currentUser = null;
  localStorage.removeItem("eventhub_user");
  document.getElementById("confirmation-box")?.classList.add("hidden");
  switchView("discover");
  refreshAllViews();
  showConfirmation("Logged out.");
}

document.querySelectorAll(".auth-tab").forEach(tab => {
  tab.addEventListener("click", () => setAuthMode(tab.dataset.authMode));
});
document.getElementById("switch-to-register")?.addEventListener("click", () => setAuthMode("register"));
document.getElementById("switch-to-forgot")?.addEventListener("click", () => setAuthMode("forgot"));
document.getElementById("switch-to-login-from-reg")?.addEventListener("click", () => setAuthMode("login"));
document.getElementById("switch-to-login-from-forgot")?.addEventListener("click", () => setAuthMode("login"));
document.getElementById("back-to-discover-btn")?.addEventListener("click", () => switchView("discover"));
document.getElementById("brand-logo-btn")?.addEventListener("click", e => {
  e.preventDefault();
  switchView("discover");
});

document.querySelectorAll(".persona-card").forEach(btn => {
  btn.addEventListener("click", () => loginAsPersona(btn.dataset.persona));
});

document.getElementById("reg-role")?.addEventListener("change", e => {
  const isAttendee = e.target.value === "attendee";
  document.getElementById("reg-interests-box")?.classList.toggle("hidden", !isAttendee);
});

document.getElementById("login-form")?.addEventListener("submit", async e => {
  e.preventDefault();
  const email = document.getElementById("login-email").value.trim().toLowerCase();
  const password = document.getElementById("login-password").value;

  if (!email || !password) {
    return showConfirmation("Please enter both email and password.", true);
  }

  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) {
      return showConfirmation(data.error || "Invalid email or password.", true);
    }
    if (data.user) return completeLogin(data.user);
  } catch (err) {
    console.warn("Auth API unavailable, checking local accounts:", err);
  }

  const found = accounts.find(acc => acc.email.toLowerCase() === email);
  if (!found) {
    return showConfirmation("No account found with that email.", true);
  }
  if (found.password !== password) {
    return showConfirmation("Incorrect password.", true);
  }

  completeLogin(found);
});

document.getElementById("register-form")?.addEventListener("submit", async e => {
  e.preventDefault();
  const name = document.getElementById("reg-name").value.trim();
  const email = document.getElementById("reg-email").value.trim().toLowerCase();
  const password = document.getElementById("reg-password").value;
  const role = document.getElementById("reg-role").value;

  if (!name || !email || password.length < 6) {
    return showConfirmation("Enter your name, valid email, and a password (6+ chars).", true);
  }

  const selectedInterests = Array.from(document.querySelectorAll(".reg-interest:checked")).map(cb => cb.value);

  try {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email,
        password,
        role,
        interests: selectedInterests.length ? selectedInterests : ["Tech"]
      })
    });
    const data = await res.json();
    if (!res.ok) {
      return showConfirmation(data.error || "Could not create account.", true);
    }
    document.getElementById("register-form").reset();
    await completeLogin(data.user);
    return showConfirmation(`Account created! Welcome to EventHub, ${name}.`);
  } catch (err) {
    console.warn("Register API unavailable, falling back to local:", err);
  }

  if (accounts.some(acc => acc.email.toLowerCase() === email)) {
    return showConfirmation("An account with this email already exists.", true);
  }

  const newAccount = {
    id: "user_" + Date.now(),
    name,
    email,
    password,
    role,
    interests: role === "attendee" ? (selectedInterests.length ? selectedInterests : ["Tech"]) : undefined,
    bookedIds: role === "attendee" ? [] : undefined,
    savedIds: role === "attendee" ? [] : undefined
  };

  accounts.push(newAccount);
  document.getElementById("register-form").reset();
  completeLogin(newAccount);
  showConfirmation(`Account created! Welcome to EventHub, ${name}.`);
});

document.getElementById("forgot-form")?.addEventListener("submit", async e => {
  e.preventDefault();
  const email = document.getElementById("forgot-email").value.trim().toLowerCase();
  const newPass = document.getElementById("forgot-new-password").value;

  if (!email || newPass.length < 6) {
    return showConfirmation("Enter a valid email and a new password (6+ chars).", true);
  }

  try {
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, newPassword: newPass })
    });
    const data = await res.json();
    if (!res.ok) {
      return showConfirmation(data.error || "Could not reset password.", true);
    }
    document.getElementById("forgot-form").reset();
    const loginEmailEl = document.getElementById("login-email");
    if (loginEmailEl) loginEmailEl.value = email;
    setAuthMode("login");
    return showConfirmation(`Password updated for ${email}.`);
  } catch (err) {
    console.warn("Reset password API unavailable, falling back to local:", err);
  }

  const account = accounts.find(acc => acc.email.toLowerCase() === email);
  if (!account) {
    return showConfirmation("No account registered with that email address.", true);
  }

  account.password = newPass;
  document.getElementById("forgot-form").reset();
  const loginEmailEl = document.getElementById("login-email");
  if (loginEmailEl) loginEmailEl.value = email;
  setAuthMode("login");
  showConfirmation(`Password updated for ${email}.`);
});

// =========================================================
// 7. BOOKING, CANCELLATION & WATCHLIST ACTIONS
// =========================================================
function openConfirmPrompt({ title, message, meta, yesText, isDanger, onConfirm }) {
  pendingConfirmAction = onConfirm;
  const titleEl = document.getElementById("confirm-modal-title");
  const msgEl = document.getElementById("confirm-modal-message");
  const metaEl = document.getElementById("confirm-modal-meta");
  const yesBtn = document.getElementById("confirm-yes-btn");
  const modal = document.getElementById("confirm-modal");

  if (!modal || !yesBtn) {
    if (typeof onConfirm === "function") onConfirm();
    return;
  }

  if (titleEl) titleEl.textContent = title;
  if (msgEl) msgEl.textContent = message;
  if (metaEl) metaEl.textContent = meta;

  yesBtn.textContent = yesText;
  yesBtn.className = isDanger ? "btn btn-danger" : "btn btn-primary";
  yesBtn.style.flex = "1";

  modal.classList.remove("hidden");
}

function closeConfirmPrompt() {
  pendingConfirmAction = null;
  document.getElementById("confirm-modal")?.classList.add("hidden");
}

document.getElementById("confirm-yes-btn")?.addEventListener("click", () => {
  const action = pendingConfirmAction;
  closeConfirmPrompt();
  if (typeof action === "function") action();
});

document.getElementById("confirm-no-btn")?.addEventListener("click", closeConfirmPrompt);
document.getElementById("close-confirm-modal-btn")?.addEventListener("click", closeConfirmPrompt);

function getTicketSelectHtml(maxTickets) {
  const safeMax = Math.max(1, Math.min(4, Number(maxTickets) || 1));
  const options = Array.from({ length: safeMax }, (_, idx) => {
    const count = idx + 1;
    return `<option value="${count}">${count} ${count === 1 ? "Ticket" : "Tickets"}</option>`;
  }).join("");

  return `
    <label for="confirm-ticket-count" style="display:block; margin-top:0.65rem; font-weight:600;">
      Number of tickets
    </label>
    <select id="confirm-ticket-count" class="filter-select" style="margin-top:0.35rem; width:100%;">
      ${options}
    </select>
  `;
}

function askJoinEvent(eventId) {
  if (!currentUser || currentUser.role !== "attendee") return openAuthPage("login");
  const ev = findEventById(eventId);
  const bookedIds = (currentUser.bookedIds || []).map(String);
  const seatsLeft = ev ? Math.max(0, Number(ev.capacity || 0) - Number(ev.bookedCount || 0)) : 0;
  if (!ev || seatsLeft <= 0 || bookedIds.includes(String(eventId))) return;

  const baseMeta = `${formatDate(ev.date)} • ${ev.venue} • ${formatPrice(ev.price)} (${seatsLeft} left)`;

  openConfirmPrompt({
    title: "Join Event?",
    message: `Are you sure you want to join "${ev.title}"?`,
    meta: baseMeta,
    yesText: "Yes, Join Event",
    isDanger: false,
    onConfirm: () => {
      const selectedCount = Number(document.getElementById("confirm-ticket-count")?.value || 1);
      bookEvent(eventId, selectedCount);
    }
  });
  const metaEl = document.getElementById("confirm-modal-meta");
if (metaEl) {
  metaEl.innerHTML = `<div>${baseMeta}</div>${getTicketSelectHtml(seatsLeft)}`;
}
};
  

async function bookEvent(eventId, ticketsCount = 1) {
  if (!currentUser || currentUser.role !== "attendee") return openAuthPage("login");
  const ev = findEventById(eventId);
  currentUser.bookedIds = currentUser.bookedIds || [];
  const bookedIds = currentUser.bookedIds.map(String);
  const seatsLeftBefore = ev ? Math.max(0, Number(ev.capacity || 0) - Number(ev.bookedCount || 0)) : 0;
  const tickets = Math.max(1, Math.min(seatsLeftBefore || 1, Number(ticketsCount) || 1));

  if (!ev || seatsLeftBefore <= 0 || bookedIds.includes(String(eventId))) return;

  try {
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_id: ev.id,
        user_id: currentUser.id,
        tickets_count: tickets
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      await loadEventsFromApi();
      return showConfirmation(data.error || "Could not complete booking.", true);
    }
  } catch (err) {
    console.warn("Backend booking request skipped/failed, updating local state:", err);
  }

  ev.bookedCount += tickets;
  currentUser.bookedIds.push(ev.id);
  localStorage.setItem("eventhub_user", JSON.stringify(currentUser));
  const seatsLeft = Math.max(0, ev.capacity - ev.bookedCount);
  const totalCost = Number(ev.price || 0) * tickets;
  const costLabel = totalCost === 0 ? "Free" : `$${totalCost}`;

  showConfirmation(`Booked ${tickets} ticket(s) for "${ev.title}" (${costLabel}).`);
  showActionConfirmationBox(
    `Booking Confirmed for ${currentUser.name}`,
    `Event: "${ev.title}" • ${tickets} ticket(s) • ${costLabel} • ${seatsLeft} seats left`,
    false
  );
  refreshAllViews();
}

function askCancelBooking(eventId) {
  if (!currentUser || currentUser.role !== "attendee") return;
  const ev = findEventById(eventId);
  if (!ev) return;

  openConfirmPrompt({
    title: "Cancel Booking?",
    message: `Are you sure you want to cancel your booking for "${ev.title}"?`,
    meta: `Your seat for "${ev.title}" will be released for others.`,
    yesText: "Yes, Cancel Booking",
    isDanger: true,
    onConfirm: () => cancelBooking(eventId)
  });
}

async function bookEvent(eventId) {
  if (!currentUser || currentUser.role !== "attendee") return openAuthPage("login");
  const ev = findEventById(eventId);
  currentUser.bookedIds = currentUser.bookedIds || [];
  const bookedIds = currentUser.bookedIds.map(String);
  if (!ev || ev.bookedCount >= ev.capacity || bookedIds.includes(String(eventId))) return;

  try {
    await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_id: ev.id,
        user_id: currentUser.id,
        tickets_count: 1
      })
    });
  } catch (err) {
    console.warn("Backend booking request skipped/failed, updating local state:", err);
  }

  ev.bookedCount += 1;
  currentUser.bookedIds.push(ev.id);
  localStorage.setItem("eventhub_user", JSON.stringify(currentUser));
  const seatsLeft = Math.max(0, ev.capacity - ev.bookedCount);

  showConfirmation(`Booking confirmed for "${ev.title}" (${formatPrice(ev.price)}).`);
  showActionConfirmationBox(
    `Booking Confirmed for ${currentUser.name}`,
    `Event: "${ev.title}" • ${ev.venue} • ${formatPrice(ev.price)} • ${seatsLeft} seats left`,
    false
  );
  refreshAllViews();
}

async function cancelBooking(eventId) {
  if (!currentUser || currentUser.role !== "attendee") return;
  const ev = findEventById(eventId);
  if (!ev) return;

  try {
    await fetch(`/api/bookings?event_id=${encodeURIComponent(ev.id)}&user_id=${encodeURIComponent(currentUser.id)}`, {
      method: "DELETE"
    });
  } catch (err) {
    console.warn("Could not delete booking on API:", err);
  }

  ev.bookedCount = Math.max(0, ev.bookedCount - 1);
  currentUser.bookedIds = (currentUser.bookedIds || []).filter(id => String(id) !== String(eventId));
  localStorage.setItem("eventhub_user", JSON.stringify(currentUser));
  const seatsLeft = Math.max(0, ev.capacity - ev.bookedCount);

  showConfirmation(`Booking cancelled for "${ev.title}".`, true);
  showActionConfirmationBox(
    `Booking Cancelled for ${currentUser.name}`,
    `Your registration for "${ev.title}" has been cancelled. ${seatsLeft} seats left`,
    true
  );
  refreshAllViews();
}

async function toggleSaveEvent(eventId) {
  if (!currentUser || currentUser.role !== "attendee") return openAuthPage("login");
  currentUser.savedIds = currentUser.savedIds || [];
  const exists = currentUser.savedIds.map(String).includes(String(eventId));

  try {
    if (exists) {
      await fetch(`/api/saved?event_id=${encodeURIComponent(eventId)}&user_id=${encodeURIComponent(currentUser.id)}`, {
        method: "DELETE"
      });
    } else {
      await fetch("/api/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event_id: eventId, user_id: currentUser.id })
      });
    }
  } catch (err) {
    console.warn("Could not sync saved event with API:", err);
  }

  if (exists) {
    currentUser.savedIds = currentUser.savedIds.filter(id => String(id) !== String(eventId));
    showConfirmation("Removed from Saved Events.");
  } else {
    currentUser.savedIds.push(eventId);
    showConfirmation("Saved to Saved Events in My Hub.");
  }
  localStorage.setItem("eventhub_user", JSON.stringify(currentUser));
  refreshAllViews();
}

// =========================================================
// 8. EVENT DETAILS & REVIEWS MODAL
// =========================================================
function closeEventDetails() {
  activeEventDetailId = null;
  document.getElementById("details-modal")?.classList.add("hidden");
}

["close-details-btn", "close-details-modal", "details-close-btn", "close-modal-btn"].forEach(id => {
  document.getElementById(id)?.addEventListener("click", closeEventDetails);
});

document.getElementById("details-modal")?.addEventListener("click", e => {
  if (e.target.id === "details-modal") {
    closeEventDetails();
  }
});

document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    closeEventDetails();
    closeConfirmPrompt();
    document.getElementById("interests-modal")?.classList.add("hidden");
  }
});

async function openEventDetails(eventId) {
  activeEventDetailId = eventId;
  const ev = findEventById(eventId);
  if (!ev) return;

  const badgeEl = document.getElementById("detail-category-badge");
  if (badgeEl) badgeEl.textContent = ev.category;

  const bannerEl = document.getElementById("details-banner");
  if (bannerEl) {
    bannerEl.innerHTML = `
      <span class="tag-chip">${ev.category} • ${formatDate(ev.date)}</span>
      <span class="map-badge">📍 ${ev.venue}</span>
    `;
  }

  const seatsLeft = Math.max(0, Number(ev.capacity || 0) - Number(ev.bookedCount || 0));
  const bodyEl = document.getElementById("details-body");
  if (bodyEl) {
    bodyEl.innerHTML = `
      <h2>${ev.title}</h2>
      <p class="card-meta" style="margin: 0.4rem 0;">${formatDate(ev.date)} &nbsp;|&nbsp; ${ev.venue}</p>
      <p style="margin: 0.75rem 0;">${ev.description}</p>
      <p class="muted-text">
        <strong>Host:</strong> ${ev.organiserName} &nbsp;&bull;&nbsp;
        <strong>Type:</strong> ${formatPrice(ev.price)} &nbsp;&bull;&nbsp;
        <strong>Seats Remaining:</strong> ${seatsLeft} of ${ev.capacity}
      </p>
    `;
  }

  const stickyBar = document.getElementById("details-sticky-rsvp");
  if (stickyBar) {
    const isBooked = currentUser?.role === "attendee" && (currentUser.bookedIds || []).map(String).includes(String(ev.id));
    let rsvpActionHtml = `<button class="btn btn-primary btn-sm" type="button" onclick="closeEventDetails(); openAuthPage('login')">Log in to RSVP</button>`;
    if (currentUser?.role === "attendee") {
      if (isBooked) {
        rsvpActionHtml = `<button class="btn btn-danger btn-sm" type="button" onclick="closeEventDetails(); askCancelBooking('${ev.id}')">Cancel Booking</button>`;
      } else if (seatsLeft <= 0) {
        rsvpActionHtml = `<button class="btn btn-primary btn-sm" type="button" disabled>Sold Out</button>`;
      } else {
        rsvpActionHtml = `<button class="btn btn-primary btn-sm" type="button" onclick="closeEventDetails(); askJoinEvent('${ev.id}')">RSVP Now</button>`;
      }
    }
    stickyBar.innerHTML = `
      <div>
        <strong>${formatPrice(ev.price)}</strong>
        <span class="muted-text" style="margin-left: 0.45rem;">${seatsLeft} seats left</span>
      </div>
      <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
        <button class="btn btn-outline btn-sm" type="button" onclick="exportEventToCalendar('${ev.id}')">Calendar (.ics)</button>
        ${rsvpActionHtml}
      </div>
    `;
  }

  try {
    const res = await fetch(`/api/events/${encodeURIComponent(ev.id)}/reviews`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.reviews) && data.reviews.length > 0) {
        ev.reviews = data.reviews;
      }
    }
  } catch (err) {
    console.warn("Could not load reviews from API:", err);
  }

  if (!Array.isArray(ev.reviews)) ev.reviews = [];
  renderReviewsList(ev);
  document.getElementById("details-modal")?.classList.remove("hidden");
}

function renderReviewsList(ev) {
  const reviews = Array.isArray(ev.reviews) ? ev.reviews : [];
  const countEl = document.getElementById("review-count");
  if (countEl) countEl.textContent = reviews.length;

  const list = document.getElementById("reviews-list");
  if (!list) return;

  list.innerHTML = reviews.length
    ? reviews.map(r => {
        const rating = Math.min(5, Math.max(1, Number(r.rating) || 5));
        return `
          <div class="review-item">
            <div class="review-header">
              <strong>${r.author}</strong>
              <span>${"★".repeat(rating)}${"☆".repeat(5 - rating)}</span>
            </div>
            <p class="muted-text">${r.comment}</p>
          </div>
        `;
      }).join("")
    : `<p class="muted-text">No reviews yet. Be the first to share feedback!</p>`;
}

document.getElementById("review-form")?.addEventListener("submit", async e => {
  e.preventDefault();
  if (!currentUser) {
    closeEventDetails();
    return openAuthPage("login");
  }
  const ev = findEventById(activeEventDetailId);
  if (!ev) return;

  const rating = Number(document.getElementById("review-rating")?.value || 5);
  const comment = (document.getElementById("review-comment")?.value || "").trim();
  if (!comment) return;

  const reviewObj = {
    author: `${currentUser.name} (${currentUser.role})`,
    rating,
    comment
  };

  try {
    await fetch(`/api/events/${encodeURIComponent(ev.id)}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reviewObj)
    });
  } catch (err) {
    console.warn("Could not persist review to API:", err);
  }

  if (!Array.isArray(ev.reviews)) ev.reviews = [];
  ev.reviews.unshift(reviewObj);

  const commentInput = document.getElementById("review-comment");
  if (commentInput) commentInput.value = "";
  renderReviewsList(ev);
  showConfirmation("Review posted.");
});

let eventVenueMapInstance = null;

function getVenueQuery(ev) {
  const rawVenue = String(ev?.venue || "").trim();
  if (!rawVenue) return "Campus Event Venue";
  const lower = rawVenue.toLowerCase();
  if (lower.includes("campus") || lower.includes("hall") || lower.includes("gallery") || lower.includes("lab")) {
    return `${rawVenue}, Cairo, Egypt`;
  }
  return rawVenue;
}

function getGoogleMapsDirectionsUrl(ev) {
  const query = encodeURIComponent(getVenueQuery(ev));
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

function renderVenueMapSection(ev) {
  const directionsUrl = getGoogleMapsDirectionsUrl(ev);
  return `
    <div class="venue-map-box" style="margin-top: 1rem; padding: 0.9rem; border-radius: 12px; border: 1px solid rgba(255,255,255,0.12); background: rgba(255,255,255,0.03);">
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap; margin-bottom: 0.65rem;">
        <div>
          <strong>Venue Location</strong>
          <div class="muted-text" style="font-size: 0.9rem;">${ev.venue || "TBA"}</div>
        </div>
        <a
          class="btn btn-outline btn-sm"
          href="${directionsUrl}"
          target="_blank"
          rel="noopener noreferrer"
        >
          Get Directions
        </a>
      </div>
      <div
        id="eventhub-venue-map"
        style="height: 190px; width: 100%; border-radius: 10px; overflow: hidden; background: rgba(15, 23, 42, 0.65); display: flex; align-items: center; justify-content: center;"
      >
        <span class="muted-text" style="font-size: 0.85rem;">Loading map preview...</span>
      </div>
    </div>
  `;
}

async function initEventVenueMap(ev) {
  const mapEl = document.getElementById("eventhub-venue-map");
  if (!mapEl) return;

  if (eventVenueMapInstance) {
    eventVenueMapInstance.remove();
    eventVenueMapInstance = null;
  }

  const query = getVenueQuery(ev);
  let coords = [30.0444, 31.2357]; // Default fallback (Cairo)

  try {
    const geoRes = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`
    );
    if (geoRes.ok) {
      const results = await geoRes.json();
      if (Array.isArray(results) && results.length > 0) {
        coords = [Number(results[0].lat), Number(results[0].lon)];
      }
    }
  } catch (err) {
    console.warn("Geocoding lookup skipped, using fallback coordinates:", err);
  }

  if (typeof window.L !== "undefined" && navigator.onLine) {
    mapEl.innerHTML = "";
    const map = window.L.map("eventhub-venue-map", { scrollWheelZoom: false }).setView(coords, 15);
    window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19
    }).addTo(map);
    window.L.marker(coords).addTo(map).bindPopup(ev.venue || "Event Venue").openPopup();
    eventVenueMapInstance = map;
  } else {
    mapEl.innerHTML = `
      <div style="text-align: center; padding: 0.75rem;">
        <div class="muted-text" style="font-size: 0.88rem; margin-bottom: 0.5rem;">
          Interactive map unavailable offline — open Google Maps for directions.
        </div>
        <a
          class="btn btn-primary btn-sm"
          href="${getGoogleMapsDirectionsUrl(ev)}"
          target="_blank"
          rel="noopener noreferrer"
        >
          Open in Google Maps
        </a>
      </div>
    `;
  }
};

if (eventVenueMapInstance) {
  eventVenueMapInstance.remove();
  eventVenueMapInstance = null;
};

// =========================================================
// 9. ORGANISER CREATE & EDIT EVENT WORKFLOW
// =========================================================
document.getElementById("new-event-btn")?.addEventListener("click", () => {
  const titleEl = document.getElementById("form-card-title");
  if (titleEl) titleEl.textContent = "Create New Event";
  document.getElementById("organiser-event-form")?.reset();
  const editIdEl = document.getElementById("edit-event-id");
  if (editIdEl) editIdEl.value = "";
  document.getElementById("event-form-card")?.classList.remove("hidden");
});

document.getElementById("cancel-event-form")?.addEventListener("click", () => {
  document.getElementById("event-form-card")?.classList.add("hidden");
});

function escapeCsvValue(val) {
  const str = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function buildRosterCsv(ev, attendees) {
  const headers = [
    "Event Title",
    "Category",
    "Event Date",
    "Venue",
    "Attendee Name",
    "Email",
    "Role",
    "Tickets",
    "Booking ID",
    "Booked At"
  ];

  const rows = (attendees || []).map((a) => [
    ev.title,
    ev.category,
    ev.date,
    ev.venue,
    a.name || a.user_id || "Attendee",
    a.email || "",
    a.role || "attendee",
    Number(a.tickets_count) || 1,
    a.booking_id ?? "",
    a.created_at ?? ""
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvValue).join(","))
    .join("\r\n");
}

function downloadCsvFile(filename, csvContent) {
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function exportEventRosterCsv(eventId) {
  const ev = findEventById(eventId);
  if (!ev) return;

  let attendees = [];
  try {
    const res = await fetch(`/api/events/${encodeURIComponent(ev.id)}/attendees`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.attendees)) attendees = data.attendees;
    }
  } catch (err) {
    console.warn("Could not fetch attendees for CSV export:", err);
  }

  if (!attendees.length) {
    return showConfirmation(`No bookings to export for "${ev.title}".`, true);
  }

  const slug = String(ev.title || "event-roster")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  downloadCsvFile(`${slug || "event"}-attendees.csv`, buildRosterCsv(ev, attendees));
  showConfirmation(`Exported ${attendees.length} booking row(s) for "${ev.title}" as CSV.`);
}

async function openEventAttendees(eventId) {
  const ev = findEventById(eventId);
  if (!ev) return;

  activeEventDetailId = eventId;
  const badgeEl = document.getElementById("detail-category-badge");
  if (badgeEl) badgeEl.textContent = "Attendee Roster";

  const bannerEl = document.getElementById("details-banner");
  if (bannerEl) {
    bannerEl.innerHTML = `
      <span class="tag-chip">${ev.category} • ${formatDate(ev.date)}</span>
      <span class="map-badge">📍 ${ev.venue}</span>
    `;
  }

  let attendees = [];
  try {
    const res = await fetch(`/api/events/${encodeURIComponent(ev.id)}/attendees`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.attendees)) attendees = data.attendees;
    }
  } catch (err) {
    console.warn("Could not fetch attendee roster:", err);
  }

  const totalTickets = attendees.reduce((sum, a) => sum + (Number(a.tickets_count) || 1), 0);
  const bodyEl = document.getElementById("details-body");
  if (bodyEl) {
    const rosterHtml = attendees.length
      ? attendees
          .map(
            (a) => `
          <div class="review-item">
            <div class="review-header">
              <strong>${a.name}</strong>
              <span>${a.tickets_count} ticket(s)</span>
            </div>
            <p class="muted-text">${a.email}</p>
          </div>
        `
          )
          .join("")
      : `<p class="muted-text">No bookings recorded for this event yet.</p>`;

    bodyEl.innerHTML = `
      <h2>${ev.title} — Attendee Roster</h2>
      <p class="muted-text" style="margin: 0.4rem 0 0.9rem;">
        Bookings: <strong>${attendees.length}</strong> &bull; Tickets Reserved: <strong>${totalTickets}</strong> of <strong>${ev.capacity}</strong>
      </p>
      <div>${rosterHtml}</div>
    `;
  }

  const stickyBar = document.getElementById("details-sticky-rsvp");
if (stickyBar) {
  stickyBar.innerHTML = `
    <span class="muted-text">Organiser view for ${ev.title}</span>
    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
      <button class="btn btn-primary btn-sm" type="button" onclick="exportEventRosterCsv('${ev.id}')" ${attendees.length ? "" : "disabled"}>Download CSV</button>
      <button class="btn btn-outline btn-sm" type="button" onclick="closeEventDetails()">Close</button>
    </div>
  `;
}

  renderReviewsList(ev);
  document.getElementById("details-modal")?.classList.remove("hidden");
}

function askDeleteEvent(eventId) {
  if (!currentUser || currentUser.role !== "organiser") return;
  const ev = findEventById(eventId);
  if (!ev) return;

  openConfirmPrompt({
    title: "Delete Event?",
    message: `Are you sure you want to delete "${ev.title}"?`,
    meta: "This removes the event and its associated bookings, saved items, and reviews.",
    yesText: "Yes, Delete Event",
    isDanger: true,
    onConfirm: () => deleteEvent(eventId)
  });
}

async function deleteEvent(eventId) {
  if (!currentUser || currentUser.role !== "organiser") return;
  const ev = findEventById(eventId);
  if (!ev) return;

  try {
    await fetch(`/api/events/${encodeURIComponent(ev.id)}`, {
      method: "DELETE"
    });
  } catch (err) {
    console.warn("Could not delete event on API:", err);
  }

  events = events.filter((item) => String(item.id) !== String(eventId));
  if (currentUser.bookedIds) {
    currentUser.bookedIds = currentUser.bookedIds.filter((id) => String(id) !== String(eventId));
  }
  if (currentUser.savedIds) {
    currentUser.savedIds = currentUser.savedIds.filter((id) => String(id) !== String(eventId));
  }
  showConfirmation(`Deleted "${ev.title}".`, true);
  refreshAllViews();
}

function startEditEvent(eventId) {
  const ev = findEventById(eventId);
  if (!ev) return;

  const titleCard = document.getElementById("form-card-title");
  if (titleCard) titleCard.textContent = `Edit Event: ${ev.title}`;

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val ?? "";
  };

  setVal("edit-event-id", ev.id);
  setVal("ev-title", ev.title);
  setVal("ev-category", ev.category);
  setVal("ev-venue", ev.venue);
  setVal("ev-date", ev.date);
  setVal("ev-price", ev.price);
  setVal("ev-capacity", ev.capacity);
  setVal("ev-tags", (ev.tags || []).join(", "));
  setVal("ev-desc", ev.description);

  const formCard = document.getElementById("event-form-card");
  formCard?.classList.remove("hidden");
  formCard?.scrollIntoView({ behavior: "smooth" });
}

document.getElementById("organiser-event-form")?.addEventListener("submit", e => {
  e.preventDefault();
  if (!currentUser || currentUser.role !== "organiser") return;

  const editId = (document.getElementById("edit-event-id")?.value || "").trim();
  const title = (document.getElementById("ev-title")?.value || "").trim();
  const category = document.getElementById("ev-category")?.value || "Tech";
  const venue = (document.getElementById("ev-venue")?.value || "").trim();
  const date = document.getElementById("ev-date")?.value || "";
  const price = Number(document.getElementById("ev-price")?.value || 0);
  const capacity = Number(document.getElementById("ev-capacity")?.value || 30);
  const tagsRaw = document.getElementById("ev-tags")?.value || "";
  const description = (document.getElementById("ev-desc")?.value || "").trim();

  if (!title || !venue || !date || !description) {
    return showConfirmation("Please fill in all required event fields.", true);
  }

  const tags = tagsRaw
    ? tagsRaw.split(",").map(t => t.trim().toLowerCase()).filter(Boolean)
    : [category.toLowerCase()];

  if (editId) {
    const existing = findEventById(editId);
    if (existing) {
      Object.assign(existing, { title, category, venue, date, price, capacity, tags, description });
      fetch(`/api/events/${encodeURIComponent(existing.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, category, venue, date, price, capacity, tags, description })
      }).catch(err => console.warn("Could not sync event update:", err));
      showConfirmation(`Updated "${title}".`);
    }
  } else {
    const newEv = {
      id: "ev_" + Date.now(),
      organiserId: currentUser.id,
      organiserName: currentUser.name,
      title,
      category,
      venue,
      date,
      price,
      capacity,
      bookedCount: 0,
      tags,
      description,
      reviews: []
    };
    events.unshift(newEv);
    fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, category, venue, date, price, capacity, tags, description })
    })
      .then(r => r.ok ? r.json() : null)
      .then(created => {
        if (created && created.id) newEv.id = created.id;
      })
      .catch(err => console.warn("Could not sync new event:", err));
    showConfirmation(`Created "${title}".`);
  }

  document.getElementById("event-form-card")?.classList.add("hidden");
  refreshAllViews();
});

// =========================================================
// 10. INTERESTS MODAL, FILTERS, API SYNC & NAVIGATION
// =========================================================
const ALL_CATEGORIES = ["Tech", "Academic", "Social", "Arts"];

function openInterestsModal() {
  if (!currentUser || currentUser.role !== "attendee") return;
  const container = document.getElementById("interests-checkboxes");
  if (!container) return;
  container.innerHTML = ALL_CATEGORIES.map(cat => `
    <label>
      <input type="checkbox" value="${cat}" ${(currentUser.interests || []).includes(cat) ? "checked" : ""} />
      ${cat}
    </label>
  `).join("");
  document.getElementById("interests-modal")?.classList.remove("hidden");
}

function closeInterestsModal() {
  document.getElementById("interests-modal")?.classList.add("hidden");
}

document.getElementById("edit-interests-btn")?.addEventListener("click", openInterestsModal);
document.getElementById("hub-interests-btn")?.addEventListener("click", openInterestsModal);
document.getElementById("close-interests-btn")?.addEventListener("click", closeInterestsModal);
document.getElementById("cancel-interests-btn")?.addEventListener("click", closeInterestsModal);

document.getElementById("save-interests-btn")?.addEventListener("click", () => {
  if (!currentUser) return;
  const checked = Array.from(document.querySelectorAll("#interests-checkboxes input:checked")).map(cb => cb.value);
  currentUser.interests = checked;
  localStorage.setItem("eventhub_user", JSON.stringify(currentUser));
  closeInterestsModal();
  showConfirmation("Recommendations updated for your selected interests.");
  renderDiscoverView();
});

function switchView(viewName) {
  document.querySelectorAll(".view-section").forEach(sec => sec.classList.add("hidden"));
  document.getElementById(`view-${viewName}`)?.classList.remove("hidden");

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });
}

document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

document.querySelectorAll("[data-hub-tab]").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll("[data-hub-tab]").forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    const target = tab.dataset.hubTab;
    document.getElementById("hub-panel-registered")?.classList.toggle("hidden", target !== "registered");
    document.getElementById("hub-panel-saved")?.classList.toggle("hidden", target !== "saved");
    document.getElementById("hub-panel-settings")?.classList.toggle("hidden", target !== "settings");
    if (target === "settings") populateAccountSettingsForm();
  });
});

document.getElementById("export-all-calendar-btn")?.addEventListener("click", exportAllRegisteredToCalendar);

document.getElementById("account-settings-form")?.addEventListener("submit", async e => {
  e.preventDefault();
  if (!currentUser) return;

  const newName = (document.getElementById("settings-name")?.value || "").trim();
  const newEmail = (document.getElementById("settings-email")?.value || "").trim().toLowerCase();
  const newPassword = document.getElementById("settings-new-password")?.value || "";
  const selectedInterests = Array.from(document.querySelectorAll(".settings-interest:checked")).map(cb => cb.value);

  if (!newName || !newEmail) {
    return showConfirmation("Name and email are required.", true);
  }
  if (newPassword && newPassword.length < 6) {
    return showConfirmation("New password must be at least 6 characters.", true);
  }
  if (accounts.some(acc => acc.id !== currentUser.id && acc.email.toLowerCase() === newEmail)) {
    return showConfirmation("Another account already uses that email.", true);
  }

  try {
    const res = await fetch("/api/auth/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: currentUser.id,
        name: newName,
        email: newEmail,
        interests: selectedInterests,
        newPassword
      })
    });
    const data = await res.json();
    if (!res.ok) {
      return showConfirmation(data.error || "Could not update profile.", true);
    }
  } catch (err) {
    console.warn("Profile API unavailable, saving locally:", err);
  }

  currentUser.name = newName;
  currentUser.email = newEmail;
  currentUser.interests = selectedInterests;
  if (newPassword) currentUser.password = newPassword;

  const backingAcc = accounts.find(acc => acc.id === currentUser.id);
  if (backingAcc) {
    backingAcc.name = newName;
    backingAcc.email = newEmail;
    backingAcc.interests = [...selectedInterests];
    if (newPassword) backingAcc.password = newPassword;
  }

  localStorage.setItem("eventhub_user", JSON.stringify(currentUser));
  const passInput = document.getElementById("settings-new-password");
  if (passInput) passInput.value = "";

  showConfirmation("Account settings saved.");
  refreshAllViews();
});

["search-input", "filter-category", "filter-date", "filter-price"].forEach(id => {
  const el = document.getElementById(id);
  el?.addEventListener("input", renderDiscoverView);
  el?.addEventListener("change", renderDiscoverView);
});

async function loadEventsFromApi() {
  const savedUser = localStorage.getItem("eventhub_user");
  if (savedUser && !currentUser) {
    try {
      currentUser = JSON.parse(savedUser);
    } catch {
      localStorage.removeItem("eventhub_user");
    }
  }

  try {
    const res = await fetch("/api/events");
    if (res.ok) {
      const data = await res.json();
      const rows = Array.isArray(data) ? data : (data.events || []);
      if (rows.length > 0) {
        events = rows.map(normalizeEventRow);
      }
    }
  } catch (err) {
    console.warn("Could not fetch /api/events, keeping local events:", err);
  }

  await syncUserBookings();
  refreshAllViews();
}

refreshAllViews();
loadEventsFromApi();

function resetDiscoveryFilters() {
  const s = document.getElementById("search-input");
  const c = document.getElementById("filter-category");
  const d = document.getElementById("filter-date");
  const p = document.getElementById("filter-price");
  if (s) s.value = "";
  if (c) c.value = "All";
  if (d) d.value = "All";
  if (p) p.value = "All";
  renderDiscoverView();
}