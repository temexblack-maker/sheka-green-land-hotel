import HotelMark from "./Brand";
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { db } from "./data";
export default function Admin() {
  const [admin, set] = useState(false),
    [rows, list] = useState([]),
    [rooms, show] = useState([]),
    [error, msg] = useState(""),
    nav = useNavigate();
  async function refresh() {
    const { data, error } = await db
      .from("bookings")
      .select("*,rooms(name)")
      .order("created_at", { ascending: false });
    const result = await db.from("rooms").select("*");
    msg(error?.message || result.error?.message || "");
    list(data || []);
    show(result.data || []);
  }
  useEffect(() => {
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((event, session) => {
      const ok = session?.user.app_metadata.role === "admin";
      set(ok);
      nav(ok ? "/admin" : "/admin/login", { replace: true });
      if (ok) setTimeout(refresh, 0);
      else if (session) msg("Administrator access required.");
    });
    return () => data.subscription.unsubscribe();
  }, []);
  async function save(query) {
    const { error } = await query;
    if (error) msg(error.message);
    else refresh();
  }
  return (
    <main className="py-12">
      <Link to="/">← Hotel website</Link>

      <h2>
        <HotelMark />
      </h2>
      <h3>Administration</h3>
      <p role="alert">{error}</p>
      {!db ? (
        "Connect Supabase to enable admin access."
      ) : !admin ? (
        <form
          className="max-w-sm mx-auto grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const { error } = await db.auth.signInWithPassword(
              Object.fromEntries(new FormData(e.target)),
            );
            if (error) msg(error.message);
          }}
        >
          <input
            name="email"
            aria-label="Email"
            placeholder="Email"
            type="email"
            required
          />
          <input
            name="password"
            placeholder="Password"
            aria-label="Password"
            type="password"
            required
          />
          <button className="btn green">Sign in</button>
        </form>
      ) : (
        <>
          <button onClick={refresh}>Refresh</button> ·{" "}
          <button onClick={() => db.auth.signOut()}>Log out</button>
          <h3>Reservations ({rows.length})</h3>
          {rows.map((b) => (
            <article className="p-5 my-4" key={b.reference}>
              <b>
                {b.status} · {b.rooms.name} · ETB {b.total}
              </b>
              <p>
                {b.arrival} → {b.departure} · {b.guests} guests
              </p>
              {b.customer} · {b.phone} {b.email}
              <p>{b.requests}</p>
              {b.reference}
              <br />
              {(b.status === "Pending"
                ? ["Confirmed", "Rejected"]
                : b.status === "Confirmed"
                  ? ["Cancelled"]
                  : []
              ).map((s) => (
                <button
                  key={s}
                  className="btn green m-2"
                  onClick={() =>
                    save(
                      db
                        .from("bookings")
                        .update({ status: s })
                        .eq("reference", b.reference)
                        .eq("status", b.status)
                        .select()
                        .single(),
                    )
                  }
                >
                  {s === "Confirmed"
                    ? "Confirm"
                    : s === "Rejected"
                      ? "Reject"
                      : "Cancel stay"}
                </button>
              ))}
            </article>
          ))}
          <h3>Rooms</h3>
          {rooms.map((r) => (
            <p key={r.id}>
              {r.name} · ETB {r.price}{" "}
              <button
                className="underline"
                onClick={() =>
                  save(
                    db
                      .from("rooms")
                      .update({ published: !r.published })
                      .eq("id", r.id),
                  )
                }
              >
                {r.published ? "Archive" : "Publish"}
              </button>
            </p>
          ))}
          <form
            className="max-w-md mx-auto grid gap-3 mt-6"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.target;
              const { error } = await db
                .from("rooms")
                .insert(Object.fromEntries(new FormData(form)));
              if (error) return msg(error.message);
              form.reset();
              refresh();
            }}
          >
            {["name", "price", "capacity", "description", "photo"].map(
              (k, i) => (
                <input
                  key={k}
                  name={k}
                  required
                  aria-label={k}
                  placeholder={
                    [
                      "Room name",
                      "Nightly price (ETB)",
                      "Guest capacity",
                      "Description",
                      "Photo URL",
                    ][i]
                  }
                  min="1"
                  type={["text", "number", "number", "text", "url"][i]}
                />
              ),
            )}
            <button className="btn green">Add room</button>
          </form>
        </>
      )}
    </main>
  );
}
