import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite({ extensions: { btree_gist } });
await db.exec(
  "create role anon; create role authenticated; create schema auth; create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$;",
);
await db.exec(readFileSync("supabase/migrations/001_booking.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/002_room_details.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/003_receipts.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/004_dashboard.sql", "utf8"));
await db.exec(
  "insert into rooms(name,price,capacity,photo,description) values('Test',100,2,'',''); set role anon",
);
const book = (i) =>
  db.query(
    "select reserve_with_receipt(id,current_date+$1::int,current_date+$1::int+2,2,'Test','1234567','','',100) as id from rooms",
    [i],
  );
const first = (await book(2)).rows[0].id;
assert.match(first, /^SGL-\d{4}-\d{5}$/);
await assert.rejects(book(3), { code: "23P01" });
assert.notEqual((await book(4)).rows[0].id, first);
await assert.rejects(db.query("select * from bookings"), { code: "42501" });
assert.equal(
  (await db.query("select * from available(current_date+2,current_date+3,1)"))
    .rows.length,
  0,
);
await db.exec(`reset role;
grant usage on schema auth to authenticated;
create or replace function auth.jwt() returns jsonb language sql as $$ select '{"app_metadata":{"role":"receptionist"}}'::jsonb $$;
set role authenticated;`);
assert.equal((await db.query("select * from bookings")).rows.length, 2);
assert.equal(
  (await db.query("update rooms set price=1 returning id")).rows.length,
  0,
);
await assert.rejects(db.query("update bookings set status='Checked In'"));
await db.exec(`select reserve_with_receipt(id,(now() at time zone 'Africa/Addis_Ababa')::date,(now() at time zone 'Africa/Addis_Ababa')::date+1,1,'Walk in','0000000','','',100) from rooms;
update bookings set status='Confirmed' where customer='Walk in';
update bookings set status='Checked In' where customer='Walk in';
update bookings set status='Checked Out' where customer='Walk in';`);
assert.equal(
  (await db.query("select condition from rooms")).rows[0].condition,
  "Cleaning",
);
await db.exec("select set_readiness(id,'Ready') from rooms");
assert.equal(
  (await db.query("select condition from rooms")).rows[0].condition,
  "Ready",
);
await db.close();
const { demoData, previewRooms, savePreview } = await import("./desk.js");
const { today, next } = await import("./data.js");
const store = new Map();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (key) => store.get(key),
    setItem: (key, value) => store.set(key, value),
    removeItem: (key) => store.delete(key),
  },
});
const a = next(today()),
  d = next(next(next(a)));
const request = {
  kind: "online",
  rate: 2500,
  value: {
    room: "1",
    arrival: a,
    departure: d,
    guests: 2,
    customer: "Test Guest",
    phone: "0000000",
    total: 7500,
  },
};
const receipt = (await savePreview(request)).rows[0];
const pending = demoData().rows[0];
assert.equal(pending.status, "Pending");
assert.equal(pending.booking_id, receipt.booking_id);
assert.equal(pending.customer, "Test Guest");
assert.equal(pending.total, 7500);
assert.equal(
  previewRooms({ a, d, g: 2 }).some((r) => r.id === "1"),
  false,
);
await assert.rejects(savePreview(request), /unavailable/);
await savePreview({
  kind: "status",
  id: pending.reference,
  previous: "Pending",
  value: { status: "Confirmed" },
});
assert.equal(demoData().rows[0].status, "Confirmed");
console.log("Customer to admin preview checks passed");
console.log("Reservation checks passed");
