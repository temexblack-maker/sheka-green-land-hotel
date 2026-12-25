import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite({ extensions: { btree_gist } });
await db.exec(
  "create role anon; create role authenticated; create schema auth; create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$;",
);
await db.exec(readFileSync("supabase/migrations/001_booking.sql", "utf8"));
await db.exec(
  "insert into rooms(name,price,capacity,photo,description) values('Test',100,2,'',''); set role anon",
);
const book = (i) =>
  db.query(
    "select reserve(id,current_date+$1::int,current_date+$1::int+2,2,'Test','1234567','','',100) from rooms",
    [i],
  );
await book(2);
await assert.rejects(book(3), { code: "23P01" });
await book(4);
await assert.rejects(db.query("select * from bookings"), { code: "42501" });
assert.equal(
  (await db.query("select * from available(current_date+2,current_date+3,1)"))
    .rows.length,
  0,
);
await db.close();
console.log("Reservation checks passed");
