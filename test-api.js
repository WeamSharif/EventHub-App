const test = require("node:test");
const assert = require("node:assert/strict");

const BASE_URL = process.env.EVENTHUB_URL || "http://localhost:3000";

test("GET /api/events returns list of events", async () => {
const res = await fetch(`${BASE_URL}/api/events`);
assert.equal(res.status, 200);
const data = await res.json();
const events = Array.isArray(data) ? data : data.events;
assert.ok(Array.isArray(events) && events.length > 0, "Expected at least one event");
});

test("Booking flow: create booking, view attendees, and clean up", async () => {
const eventsRes = await fetch(`${BASE_URL}/api/events`);
assert.equal(eventsRes.status, 200);
const eventsPayload = await eventsRes.json();
const events = Array.isArray(eventsPayload) ? eventsPayload : eventsPayload.events;
const targetEvent =
    events.find((e) => Number(e.capacity || 0) - Number(e.booked_count ?? e.bookedCount ?? 0) >= 2) ||
    events[0];

assert.ok(targetEvent, "No target event found");
const testUserId = "att_nour";

const createRes = await fetch(`${BASE_URL}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
    event_id: targetEvent.id,
    user_id: testUserId,
    tickets_count: 2
    })
});
assert.ok([200, 201].includes(createRes.status), `Expected 200/201, got ${createRes.status}`);

const attendeesRes = await fetch(
    `${BASE_URL}/api/events/${encodeURIComponent(targetEvent.id)}/attendees`
);
assert.equal(attendeesRes.status, 200);
const attendeesData = await attendeesRes.json();
assert.ok(Array.isArray(attendeesData.attendees), "Expected attendees array");

const cleanupRes = await fetch(
    `${BASE_URL}/api/bookings?event_id=${encodeURIComponent(targetEvent.id)}&user_id=${encodeURIComponent(testUserId)}`,
    { method: "DELETE" }
);
assert.equal(cleanupRes.status, 200);
});