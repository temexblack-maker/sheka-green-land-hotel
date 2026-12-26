import { RoomCard, Gallery, Features, birr } from "./Rooms";
import HotelMark, { hotelName } from "./Brand";
import React, { useState as state, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Users,
  Menu,
  X,
  Wifi,
  Car,
  Utensils,
  Shirt,
  Landmark,
  Presentation,
  BedDouble,
  ChevronDown,
} from "lucide-react";
import { db, today, next } from "./data";
import { previewRooms, savePreview } from "./desk";
import Admin from "./Admin";
import "./style.css";
const address = "Masha, Sheka Zone, Ethiopia";
function Site() {
  const [menu, toggle] = state(false),
    [rooms, setRooms] = state([]),
    [message, msg] = state(db ? "Loading rooms…" : ""),
    [stay, setStay] = state({ a: "", d: "", g: 2 }),
    [chosen, choose] = state(null),
    [searched, mark] = state(false);
  const seq = useRef(0);
  const searchDialog = useRef(null);
  function openSearch() {
    toggle(false);
    searchDialog.current.showModal();
  }
  function update(v) {
    setStay({ ...stay, ...v });
    if (searched) load();
  }
  async function load(filter = false) {
    const id = ++seq.current;
    mark(filter);
    msg("Loading rooms…");
    setRooms([]);
    const { data, error } = db
      ? await (filter
          ? db.rpc("available", stay)
          : db.from("rooms").select("*").eq("published", true))
      : { data: previewRooms(filter ? stay : null) };
    if (seq.current !== id) return;
    setRooms(data || []);
    msg(
      error
        ? "Unable to load rooms. Please try again."
        : data.length
          ? ""
          : "No rooms available. Try different dates or guest numbers.",
    );
  }
  useEffect(() => {
    load();
  }, []);
  return (
    <>
      <section id="home" className="hero">
        <video
          className="scene"
          src="/hotel-tour.mp4"
          aria-hidden="true"
          muted
          playsInline
          loop
          autoPlay={
            !window.matchMedia("(prefers-reduced-motion: reduce)").matches
          }
          onLoadedMetadata={({ currentTarget }) => {
            currentTarget.defaultPlaybackRate = 0.25;
            currentTarget.playbackRate = 0.25;
          }}
        />
        <header>
          <a href="#home" className="brand">
            <HotelMark />
          </a>
          <nav className={menu ? "open" : ""}>
            {["Home", "Rooms", "Facilities", "About", "Contact"].map((n) => (
              <a
                key={n}
                onClick={() => toggle(false)}
                href={"#" + n.toLowerCase()}
              >
                {n}
              </a>
            ))}
          </nav>
          <button
            className="gold btn"
            aria-haspopup="dialog"
            onClick={openSearch}
          >
            Book Now <ArrowRight size={17} />
          </button>
          <button
            className="mobile"
            aria-label="Toggle navigation"
            onClick={() => toggle(!menu)}
          >
            <Menu />
          </button>
        </header>
        <div className="intro">
          <div className="eyebrow">Masha, Ethiopia</div>
          <h1>
            Experience Comfort
            <br />
            in the Heart of <i>Sheka.</i>
          </h1>
          <div className="flex justify-center gap-4">
            <button
              className="btn green"
              aria-haspopup="dialog"
              onClick={openSearch}
            >
              Book Your Stay <ArrowRight size={18} />
            </button>
            <a className="btn outlineBtn" href="#about">
              Explore Our Hotel
            </a>
          </div>
        </div>
      </section>
      <dialog
        ref={searchDialog}
        className="availability"
        aria-labelledby="search-title"
      >
        <div className="flex items-center justify-between px-6 pt-5">
          <h3 id="search-title">Book Your Stay</h3>
          <button
            aria-label="Close availability search"
            onClick={() => searchDialog.current.close()}
          >
            <X />
          </button>
        </div>
        <form
          id="search"
          onSubmit={(e) => {
            e.preventDefault();
            searchDialog.current.close();
            load(true);
            document.querySelector("#rooms").scrollIntoView();
          }}
        >
          {["a", "d"].map((k, i) => (
            <label key={k}>
              <CalendarDays />
              {i ? "Check-out" : "Check-in"}
              <span>
                {stay[k]
                  ? new Date(stay[k] + "T00:00").toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "Select date"}
                <ChevronDown size={16} />
              </span>
              <input
                aria-label={i ? "Check-out" : "Check-in"}
                type="date"
                required
                min={i ? next(stay.a || today()) : today()}
                value={stay[k]}
                onClick={(e) => e.target.showPicker?.()}
                onChange={(e) =>
                  update({
                    [k]: e.target.value,
                    ...(!i && stay.d <= e.target.value ? { d: "" } : {}),
                  })
                }
              />
            </label>
          ))}
          <label>
            <Users />
            Guests
            <span>
              {stay.g} Guest{stay.g > 1 ? "s" : ""}
              <ChevronDown size={16} />
            </span>
            <select
              aria-label="Guests"
              value={stay.g}
              onChange={(e) => update({ g: +e.target.value })}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1} {i === 0 ? "Guest" : "Guests"}
                </option>
              ))}
            </select>
          </label>
          <button className="green btn">
            Check Availability <ArrowRight size={18} />
          </button>
        </form>
      </dialog>
      <main>
        <section id="rooms">
          <div className="eyebrow">Accommodation</div>
          <h2>{searched ? "Available Rooms" : "Our Rooms"}</h2>
          {searched && (
            <button className="change-stay" onClick={openSearch}>
              {formatDate(stay.a)} – {formatDate(stay.d)} · {stay.g}{" "}
              {stay.g === 1 ? "guest" : "guests"} · <u>Change dates</u>
            </button>
          )}
          {!db && <p>Preview only · Sample rooms, rates and photography</p>}
          <p role="status">{message}</p>
          <div className="room-grid">
            {rooms.map((r) => (
              <RoomCard
                key={r.id}
                room={r}
                choose={(room, direct = false) => choose({ room, direct })}
              />
            ))}
          </div>
        </section>
        <section id="facilities">
          <h2>Hotel Facilities</h2>
          <div className="flex justify-center gap-8 flex-wrap">
            {[
              BedDouble,
              Utensils,
              Presentation,
              Shirt,
              Wifi,
              Car,
              Landmark,
            ].map((I, i) => (
              <div key={i}>
                <I className="mx-auto mb-3" />
                {
                  [
                    "Accommodation",
                    "Restaurant & beverages",
                    "Event hall (up to 500)",
                    "Laundry",
                    "Wi-Fi",
                    "Parking",
                    "On-site banking",
                  ][i]
                }
              </div>
            ))}
          </div>
        </section>
        <section id="about">
          <h2>About the Hotel</h2>
          <p>
            Welcome to {hotelName} in {address}. Stay with us, share a meal or
            bring people together in our conference and event hall.
          </p>
        </section>
      </main>
      <footer id="contact">
        <HotelMark />

        {address}
        <br />
        {import.meta.env.VITE_HOTEL_CONTACT}
        <div className="flex justify-center gap-6 mt-4 underline">
          <a href="https://www.google.com/maps/search/Masha+Sheka+Ethiopia">
            View Masha on map
          </a>
          <Link to="/admin">Admin</Link>
        </div>
      </footer>
      {chosen && (
        <Booking
          room={chosen.room}
          direct={chosen.direct}
          initial={stay}
          home={() => {
            choose(null);
            setStay({ a: "", d: "", g: 2 });
            load();
            window.location.hash = "home";
            document.getElementById("home").scrollIntoView();
          }}
          close={() => {
            choose(null);
            load(searched);
          }}
        />
      )}
    </>
  );
}
function formatDate(date) {
  return new Date(date + "T00:00").toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}
function BookingSummary({ room, stay, nights, total }) {
  const rows = [
    ["Room", room.name],
    ["Check-in", formatDate(stay.a)],
    ["Check-out", formatDate(stay.d)],
    ["Guests", stay.g + (stay.g === 1 ? " Adult" : " Adults")],
    ["Duration", nights + (nights === 1 ? " Night" : " Nights")],
    ["Room price", birr(room.price) + " × " + nights],
    ["Total", birr(total)],
    ["Payment", "Pay at Hotel"],
  ];
  return (
    <dl className="booking-summary">
      {rows.map(([label, value]) => (
        <div key={label} className={label === "Total" ? "summary-total" : ""}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
function Receipt({ code, room, stay, total, home }) {
  const notice = "Your reservation is awaiting confirmation from the hotel.";
  const rows = [
    ["Booking ID", code],
    ["Status", "Pending"],
    ["Room", room.name],
    ["Total", birr(total)],
  ];
  const preview = "Preview only · Saved to this browser’s admin dashboard";
  const text = [
    hotelName,
    address,
    import.meta.env.VITE_HOTEL_CONTACT || "",
    db ? "" : preview,
    "Reservation Submitted",
    "",
    ...rows.map((row) => row.join(": ")),
    "Check-in: " + formatDate(stay.a),
    "Check-out: " + formatDate(stay.d),
    "Guests: " + stay.g,
    "Payment: Pay at Hotel",
    "",
    notice,
  ].join("\r\n");
  const heading = useRef(null);
  useEffect(() => {
    heading.current.focus();
  }, []);
  return (
    <div className="receipt">
      <div className="receipt-check" aria-hidden="true">
        ✓
      </div>
      <h3 ref={heading} tabIndex={-1}>
        Reservation Submitted
      </h3>
      {!db && <small>{preview}</small>}
      <dl className="booking-summary">
        {rows.map(([label, value]) => (
          <div key={label} className={label === "Total" ? "summary-total" : ""}>
            <dt>{label}</dt>
            <dd className={label === "Status" ? "pending" : ""}>{value}</dd>
          </div>
        ))}
      </dl>
      <p>{notice}</p>
      <div className="actions">
        <a
          className="btn details"
          download={(db ? "" : "PREVIEW-") + code + ".txt"}
          href={"data:text/plain;charset=utf-8," + encodeURIComponent(text)}
        >
          Save Receipt
        </a>
        <button className="btn green" onClick={home}>
          Back Home
        </button>
      </div>
    </div>
  );
}
function Booking({ room: r, initial, close, direct, home }) {
  const ref = useRef(),
    [v, set] = state({ ...initial, g: Math.min(initial.g, r.capacity) }),
    [step, go] = state(0),
    [error, msg] = state(""),
    [busy, wait] = state(false),
    [code, done] = state("");
  useEffect(() => {
    ref.current.showModal();
    if (direct) ref.current.querySelector("input").focus();
  }, []);
  const nights = (Date.parse(v.d) - Date.parse(v.a)) / 86400000;
  const total = nights * r.price;
  async function submit(e) {
    e.preventDefault();
    if (busy || code) return;
    msg("");
    if (
      step === 0 &&
      !db &&
      !previewRooms(v).some(
        (room) => room.id === r.id && room.price === r.price,
      )
    )
      return msg("Room unavailable or rate changed. Try another search.");
    if (step === 0 && db) {
      wait(true);
      const { data, error } = await db.rpc("available", {
        a: v.a,
        d: v.d,
        g: v.g,
      });
      wait(false);
      if (!data?.some((x) => x.id === r.id && x.price === r.price))
        return msg(
          error
            ? "Availability check failed"
            : "Room unavailable or rate changed. Try another search.",
        );
    }
    if (step < 2) return go(step + 1);
    if (!db) {
      wait(true);
      try {
        const result = await savePreview({
          kind: "online",
          rate: r.price,
          value: {
            room: r.id,
            customer: v.n,
            phone: v.p,
            email: v.e,
            requests: v.q,
            arrival: v.a,
            departure: v.d,
            guests: v.g,
            total,
          },
        });
        done(result.rows[0].booking_id);
      } catch (err) {
        msg(err.message);
      } finally {
        wait(false);
      }
      return;
    }
    wait(true);
    const { data, error } = await db.rpc("reserve_with_receipt", {
      ...v,
      e: v.e || null,
      q: v.q || null,
      rid: r.id,
      rate: r.price,
    });
    wait(false);
    if (error)
      return msg(
        error.code === "23P01"
          ? "These dates are taken. Please change dates."
          : "Unable to reserve. Check details and availability.",
      );
    done(data);
  }
  return (
    <dialog
      aria-label={
        code ? "Reservation Submitted" : step === 2 ? "Booking Summary" : r.name
      }
      className={step === 0 && !direct ? "room-view" : "booking-view"}
      ref={ref}
      onCancel={(e) => (busy ? e.preventDefault() : close())}
    >
      {code ? (
        <Receipt code={code} room={r} stay={v} total={total} home={home} />
      ) : (
        <form onSubmit={submit} className="stay-form">
          {step === 0 && !direct && <Gallery room={r} />}
          <div className="stay-body grid gap-4">
            <button
              className="justify-self-end"
              disabled={busy}
              type="button"
              aria-label="Close"
              onClick={close}
            >
              <X />
            </button>
            <h3>{step === 2 ? "Booking Summary" : r.name}</h3>
            {!db && (
              <small>
                Preview only · Use test details. Anyone using this browser can
                see them in the admin preview.
              </small>
            )}
            {step === 0 ? (
              <>
                {!direct && (
                  <>
                    <p>{r.description}</p>
                    <Features room={r} />
                  </>
                )}
                <div className="rate">
                  <strong>{birr(r.price)}</strong> / night
                </div>
                <div className="date-fields">
                  {["a", "d", "g"].map((k, i) => (
                    <label key={k}>
                      {["Check-in", "Check-out", "Guests"][i]}
                      <input
                        required
                        type={i === 2 ? "number" : "date"}
                        min={[today(), next(v.a || today()), 1][i]}
                        max={i === 2 ? r.capacity : undefined}
                        value={v[k]}
                        onChange={(e) =>
                          set({
                            ...v,
                            ...(i === 0 && v.d <= e.target.value
                              ? { d: "" }
                              : {}),
                            [k]: i === 2 ? +e.target.value : e.target.value,
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
                <div className="estimate" aria-live="polite">
                  <span>
                    Estimated total
                    {nights > 0 && v.a >= today()
                      ? " · " + nights + (nights === 1 ? " night" : " nights")
                      : ""}
                  </span>
                  <strong>
                    {nights > 0 && v.a >= today()
                      ? birr(total)
                      : "Select dates"}
                  </strong>
                </div>
              </>
            ) : step === 2 ? (
              <BookingSummary room={r} stay={v} nights={nights} total={total} />
            ) : (
              <p>
                {formatDate(v.a)} → {formatDate(v.d)} · {v.g}{" "}
                {v.g === 1 ? "guest" : "guests"}
                <br />
                ETB {total.toLocaleString()} total · Pay at hotel
              </p>
            )}
            {step === 1 &&
              ["n", "p", "e", "q"].map((k, i) => (
                <label key={k}>
                  {
                    [
                      "Full name",
                      "Phone number",
                      "Email (optional)",
                      "Special requests (optional)",
                    ][i]
                  }
                  <input
                    type={["text", "tel", "email", "text"][i]}
                    required={i < 2}
                    minLength={i === 1 ? 7 : 1}
                    maxLength={[120, 40, 254, 1000][i]}
                    value={v[k] || ""}
                    onChange={(e) => set({ ...v, [k]: e.target.value })}
                  />
                </label>
              ))}
            {step === 2 && (
              <div className="guest-review">
                <strong>{v.n}</strong>
                <br />
                {[v.p, v.e, v.q].filter(Boolean).join(" · ")}
              </div>
            )}
            {error && <p role="alert">{error}</p>}
            <button disabled={busy} className="green btn">
              {busy
                ? "Please wait…"
                : ["Book Now", "Review Booking", "Submit Reservation"][step]}
            </button>
            {step > 0 && (
              <button
                disabled={busy}
                type="button"
                onClick={() => {
                  msg("");
                  go(step - 1);
                }}
              >
                Back
              </button>
            )}
          </div>
        </form>
      )}
    </dialog>
  );
}
createRoot(document.querySelector("#root")).render(
  <BrowserRouter>
    <Routes>
      <Route path="/admin/*" element={<Admin />} />
      <Route path="*" element={<Site />} />
    </Routes>
  </BrowserRouter>,
);
