import { db, sample, today } from "./data.js";
export const conditions = [
  "Ready",
  "Cleaning",
  "Maintenance",
  "Out of Service",
];
export const actions = {
  Pending: { Confirmed: "Confirm", Rejected: "Reject" },
  Confirmed: { "Checked In": "Check in", Cancelled: "Cancel booking" },
  "Checked In": { "Checked Out": "Check out" },
};
export const active = (b) => Object.hasOwn(actions, b.status);
export const nights = (a, d) => (Date.parse(d) - Date.parse(a)) / 86400000;
export function free(r, rows, a, d, g) {
  return (
    r.published &&
    r.capacity >= g &&
    (r.condition === "Ready" || (r.condition === "Cleaning" && a > today())) &&
    d > a &&
    !rows.some(
      (b) => b.room === r.id && active(b) && b.arrival < d && b.departure > a,
    )
  );
}
export const previewKey = "sheka.hotel.preview.v1";
export function demoData() {
  const saved = localStorage.getItem(previewKey);
  if (saved) {
    const record = JSON.parse(saved);
    if (record.date === today()) return record;
    localStorage.removeItem(previewKey);
  }
  const rooms = sample.map((r, i) => ({
    ...r,
    id: String(i),
    room_number: String(101 + i),
    published: true,
    condition: "Ready",
  }));
  return { rooms, rows: [] };
}
export function previewRooms(stay) {
  const { rooms, rows } = demoData();
  return rooms.filter(
    (r) => r.published && (!stay || free(r, rows, stay.a, stay.d, stay.g)),
  );
}
export async function savePreview(change) {
  if (db) throw Error("Preview unavailable in live mode.");
  const write = () => {
    const data = demoData();
    const { kind, id, value, previous, rate } = change;
    if (kind === "walk" || kind === "online") {
      const room = data.rooms.find((r) => r.id === value.room);
      if (
        !room ||
        room.price !== rate ||
        value.arrival < today() ||
        !free(room, data.rows, value.arrival, value.departure, value.guests)
      )
        throw Error(
          "Room unavailable or price changed. Check your dates and try again.",
        );
    }
    if (
      kind === "status" &&
      data.rows.find((b) => b.reference === id)?.status !== previous
    )
      throw Error(
        "Booking changed. Close and reopen it to see the latest status.",
      );
    const updated = simulate(data, change);
    localStorage.setItem(
      previewKey,
      JSON.stringify({ ...updated, date: today() }),
    );
    return updated;
  };
  return typeof window !== "undefined" && navigator.locks
    ? navigator.locks.request(previewKey, write)
    : write();
}
export async function checked(query) {
  const { data, error } = await query;
  if (error)
    throw new Error(
      error.code === "23P01"
        ? "That room is already reserved for these dates."
        : error.code === "23505"
          ? "Room number or occupancy conflict. Check your rooms."
          : error.message,
    );
  return data;
}
async function all(table, sort) {
  const items = [];
  while (true) {
    const part = await checked(
      db
        .from(table)
        .select("*")
        .order(sort, { ascending: table === "rooms" })
        .order(table === "rooms" ? "id" : "reference")
        .range(items.length, items.length + 499),
    );
    items.push(...part);
    if (part.length < 500) return items;
  }
}
export async function readDesk() {
  const [rooms, rows] = await Promise.all([
    all("rooms", "room_number"),
    all("bookings", "created_at"),
  ]);
  return { rooms, rows };
}
export async function persist(change) {
  const { kind, id, value, previous } = change;
  if (kind === "room")
    return checked(
      id
        ? db.from("rooms").update(value).eq("id", id).select().single()
        : db.from("rooms").insert(value).select().single(),
    );
  if (kind === "ready")
    return checked(
      db.rpc("set_readiness", { rid: id, readiness: value.condition }),
    );
  if (kind === "status")
    return checked(
      db
        .from("bookings")
        .update(value)
        .eq("reference", id)
        .eq("status", previous)
        .select()
        .single(),
    );
  return checked(
    db.rpc("reserve_with_receipt", {
      rid: value.room,
      a: value.arrival,
      d: value.departure,
      g: value.guests,
      n: value.customer,
      p: value.phone,
      e: value.email || null,
      q: value.requests || null,
      rate: change.rate,
    }),
  );
}
export function simulate({ rooms, rows }, { kind, id, value }) {
  if (kind === "walk" || kind === "online")
    return {
      rooms,
      rows: [
        {
          ...value,
          reference: crypto.randomUUID(),
          booking_id:
            "SGL-" +
            today().slice(0, 4) +
            "-" +
            String(rows.length + 1).padStart(5, "0"),
          source: kind,
          status: "Pending",
        },
        ...rows,
      ],
    };
  if (kind === "status") {
    const room = rows.find((b) => b.reference === id).room;
    return {
      rows: rows.map((b) => (b.reference === id ? { ...b, ...value } : b)),
      rooms: rooms.map((r) =>
        r.id === room &&
        value.status === "Checked Out" &&
        r.condition === "Ready"
          ? { ...r, condition: "Cleaning" }
          : r,
      ),
    };
  }
  if (
    value.room_number &&
    rooms.some((r) => r.id !== id && r.room_number === value.room_number)
  )
    throw Error("Room number already in use.");
  return {
    rows,
    rooms: id
      ? rooms.map((r) => (r.id === id ? { ...r, ...value } : r))
      : [...rooms, { id: crypto.randomUUID(), ...value }],
  };
}
