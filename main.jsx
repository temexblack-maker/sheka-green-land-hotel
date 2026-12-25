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
import { db, today, next, sample } from "./data";
import Admin from "./Admin";
import "./style.css";
const address = "Masha, Sheka Zone, Ethiopia";
function Site() {
  const [menu, toggle] = state(false),
    [rooms, setRooms] = state(db ? [] : sample),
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
      : { data: sample.filter((r) => !filter || r.capacity >= stay.g) };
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
          <h3 id="search-title">Book your stay</h3>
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
              value={stay.g}
              onChange={(e) => update({ g: +e.target.value })}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i}>{i + 1}</option>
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
          {!db && <p>Preview only · Sample rooms, rates and photography</p>}
          <p role="status">{message}</p>
          <div className="grid md:grid-cols-3 gap-6 mt-8">
            {rooms.map((r) => (
              <article key={r.id}>
                <img loading="lazy" src={r.photo} alt={r.name} />
                <div className="p-6">
                  <h3>{r.name}</h3>
                  <p>
                    {r.capacity} guests · ETB {r.price.toLocaleString()} / night
                  </p>
                  <button className="btn green mt-4" onClick={() => choose(r)}>
                    View & Book <ArrowRight size={16} />
                  </button>
                </div>
              </article>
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
          room={chosen}
          initial={stay}
          close={() => {
            choose(null);
            load(searched);
          }}
        />
      )}
    </>
  );
}
function Booking({ room: r, initial, close }) {
  const ref = useRef(),
    [v, set] = state({ ...initial, g: Math.min(initial.g, r.capacity) }),
    [step, go] = state(0),
    [error, msg] = state(""),
    [busy, wait] = state(false),
    [code, done] = state("");
  useEffect(() => {
    ref.current.showModal();
  }, []);
  const total = ((Date.parse(v.d) - Date.parse(v.a)) / 86400000) * r.price;
  async function submit(e) {
    e.preventDefault();
    msg("");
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
    if (!db) return done("DEMO-" + crypto.randomUUID());
    wait(true);
    const { data, error } = await db.rpc("reserve", {
      ...v,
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
    <dialog ref={ref} onCancel={(e) => (busy ? e.preventDefault() : close())}>
      <form onSubmit={submit} className="grid gap-4">
        <button
          className="justify-self-end"
          disabled={busy}
          type="button"
          aria-label="Close"
          onClick={close}
        >
          <X />
        </button>
        <h3>{r.name}</h3>
        {!db && <b>Preview only · No reservation will be sent</b>}
        {step === 0 ? (
          <>
            <img src={r.photo} className="w-full h-44 object-cover" />
            {r.description} · ETB {r.price} / night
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
                      [k]: i === 2 ? +e.target.value : e.target.value,
                    })
                  }
                />
              </label>
            ))}
          </>
        ) : (
          <p>
            {v.a} → {v.d} · {v.g} guests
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
        {code ? (
          <>
            <b>
              {db ? "Pending hotel confirmation" : "Simulated pending request"}
            </b>
            Reference {code}
            <p>
              {address} {import.meta.env.VITE_HOTEL_CONTACT}
            </p>
          </>
        ) : (
          <>
            {step === 2 && (
              <p>{[v.n, v.p, v.e, v.q].filter(Boolean).join(" · ")}</p>
            )}
            {error && <p role="alert">{error}</p>}
            <button disabled={busy} className="green btn">
              {busy
                ? "Please wait…"
                : ["Check availability", "Review stay", "Submit reservation"][
                    step
                  ]}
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
          </>
        )}
      </form>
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
