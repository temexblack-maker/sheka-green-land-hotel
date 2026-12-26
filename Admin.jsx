import React, { useState as useS, useEffect, useRef } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  BedDouble,
  CalendarDays,
  LogOut,
  Plus,
  RefreshCw,
  ArrowUpRight,
  DoorOpen,
  Clock,
  CheckCircle,
  Users,
  LogIn,
  X,
  Menu,
} from "lucide-react";
import HotelMark from "./Brand";
import { db, today, next } from "./data";
import { birr } from "./Rooms";
import {
  actions,
  conditions,
  free,
  nights,
  checked,
  readDesk,
  persist,
  previewKey,
  savePreview,
  demoData,
} from "./desk";
import "./admin.css";
const pages = [
  ["Dashboard", "", LayoutDashboard],
  ["Rooms", "/rooms", BedDouble],
  ["Bookings", "/bookings", CalendarDays],
];
const date = (d) =>
  new Date(d + "T12:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export default function Admin() {
  const path = useLocation().pathname,
    nav = useNavigate();
  const [user, setUser] = useS(db ? undefined : null),
    [error, msg] = useS(""),
    [busy, wait] = useS(false),
    [reset, setReset] = useS(false);
  useEffect(() => {
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setReset(true);
      setUser(session?.user || null);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const role = user?.app_metadata?.role;
  async function login(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    wait(true);
    msg("");
    try {
      if (reset) {
        await checked(db.auth.updateUser({ password: values.password }));
        setReset(false);
        nav("/admin", { replace: true });
      } else if (e.nativeEvent.submitter?.name === "forgot") {
        if (!values.email) throw Error("Enter your staff email first.");
        await checked(
          db.auth.resetPasswordForEmail(values.email, {
            redirectTo: location.origin + "/admin/login",
          }),
        );
        msg("Check your email for a reset link.");
      } else await checked(db.auth.signInWithPassword(values));
    } catch (err) {
      msg(err.message);
    } finally {
      wait(false);
    }
  }
  async function logout() {
    if (db) {
      const { error } = await db.auth.signOut({ scope: "local" });
      if (error) return window.alert(error.message);
    }
    setUser(null);
    msg("");
    nav("/admin/login", { replace: true });
  }
  if (user === undefined) return <p className="p-8">Checking staff access…</p>;
  if (!reset && ["admin", "receptionist"].includes(role)) {
    if (path === "/admin/login") return <Navigate replace to="/admin" />;
    return (
      <Desk
        key={user.id + role}
        role={role}
        account={user.email}
        path={path}
        logout={logout}
      />
    );
  }
  if (!reset && path !== "/admin/login")
    return <Navigate replace to="/admin/login" />;
  return (
    <div className="staff login-screen">
      <div className="login-box">
        <HotelMark />
        <h2>{reset ? "New password" : "Staff sign in"}</h2>
        {!db ? (
          <>
            <p>
              Local preview · Customer and staff bookings share this browser.
              Use test details only. Preview data resets daily.
            </p>
            {["admin", "receptionist"].map((r) => (
              <button
                className="btn green"
                key={r}
                onClick={() => setUser({ id: r, app_metadata: { role: r } })}
              >
                Preview as {r === "admin" ? "owner" : "receptionist"}
              </button>
            ))}
          </>
        ) : user && !reset ? (
          <>
            <p>This account has no staff access.</p>
            <button onClick={logout}>Sign out</button>
          </>
        ) : (
          <form onSubmit={login}>
            {!reset && (
              <label>
                Staff email
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  required
                />
              </label>
            )}
            <label>
              Password
              <input
                type="password"
                name="password"
                autoComplete={reset ? "new-password" : "current-password"}
                required
                minLength={reset ? 8 : 1}
              />
            </label>
            <button className="btn green" disabled={busy}>
              {reset ? "Update password" : "Sign in"}
            </button>
            {!reset && (
              <button name="forgot" formNoValidate disabled={busy}>
                Forgot password?
              </button>
            )}
          </form>
        )}
        <Notice error={error} />
        <Link to="/">← Hotel website</Link>
      </div>
    </div>
  );
}
function Notice({ error }) {
  return error ? <p role="alert">{error}</p> : null;
}
function Badge({ text }) {
  return (
    <span className="desk-badge" data-state={text}>
      {text}
    </span>
  );
}
function Desk({ role, path, logout, account }) {
  const owner = role === "admin",
    nav = useNavigate(),
    day = today();
  const [data, setData] = useS(() =>
      db ? { rooms: [], rows: [] } : demoData(),
    ),
    [busy, wait] = useS(!!db),
    [error, msg] = useS(""),
    [note, notify] = useS(""),
    [modal, open] = useS(null),
    [query, search] = useS(""),
    [filter, select] = useS(""),
    [menu, toggle] = useS(false);
  const { rooms, rows } = data;
  const page = pages.findIndex(([, suffix]) => path === "/admin" + suffix);
  const roomFor = (b) => rooms.find((r) => r.id === b.room);
  const matches = (...fields) =>
    fields.join(" ").toLowerCase().includes(query.trim().toLowerCase());
  function visit(i, status = "") {
    nav("/admin" + pages[i][1]);
    search("");
    select(status);
    toggle(false);
  }
  function edit(kind, item) {
    msg("");
    notify("");
    open({ kind, item });
  }
  async function run(change) {
    wait(true);
    msg("");
    notify("");
    try {
      if (change) {
        if (db) await persist(change);
        else setData(await savePreview(change));
        open(null);
        notify(
          change.kind === "walk"
            ? "Booking added as pending. Confirm it in Bookings."
            : "Changes saved.",
        );
      }
      if (db) setData(await readDesk());
      else if (!change) setData(demoData());
    } catch (err) {
      msg(err.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (db) run();
  }, []);
  useEffect(() => {
    if (busy) return;
    let disposed = false,
      loading = false;
    async function refresh() {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const latest = db ? await readDesk() : demoData();
        if (!disposed) setData(latest);
      } catch (err) {
        if (!disposed) msg(err.message);
      } finally {
        loading = false;
      }
    }
    function changed(event) {
      if (!db && event.key === previewKey) refresh();
    }
    window.addEventListener("storage", changed);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = setInterval(refresh, db ? 15000 : 60000);
    return () => {
      disposed = true;
      clearInterval(timer);
      window.removeEventListener("storage", changed);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [busy]);
  const count = (status) => rows.filter((b) => b.status === status).length;
  const stats = [
    ["Total rooms", rooms.length, BedDouble, 1],
    [
      "Available today",
      rooms.filter(
        (r) =>
          free(r, rows, day, next(day), 1) &&
          !rows.some((b) => b.room === r.id && b.status === "Checked In"),
      ).length,
      DoorOpen,
    ],
    ["Occupied", count("Checked In"), Users, 2, "Checked In"],
    ["Pending", count("Pending"), Clock, 2, "Pending"],
    ["Confirmed", count("Confirmed"), CheckCircle, 2, "Confirmed"],
    [
      "Arrivals today",
      rows.filter(
        (b) =>
          b.arrival === day && ["Confirmed", "Checked In"].includes(b.status),
      ).length,
      LogIn,
    ],
    [
      "Departures today",
      rows.filter(
        (b) =>
          b.departure === day &&
          ["Checked In", "Confirmed", "Checked Out"].includes(b.status),
      ).length,
      LogOut,
    ],
  ];
  const filtered = rows.filter(
    (b) =>
      (!filter || b.status === filter) &&
      matches(
        b.customer,
        b.phone,
        b.booking_id,
        roomFor(b)?.name,
        roomFor(b)?.room_number,
      ),
  );
  const list = page === 2 ? filtered : rows.slice(0, 6);
  return (
    <div className="staff desk">
      <aside className={menu ? "expanded" : ""}>
        <HotelMark />
        {pages.map(([label, suffix, Icon], i) => (
          <button
            key={label}
            className={page === i ? "selected" : ""}
            onClick={() => visit(i)}
          >
            <Icon size={19} />
            {label}
          </button>
        ))}
        <Link to="/">
          Hotel website <ArrowUpRight size={18} />
        </Link>
        <button onClick={logout}>
          <LogOut size={18} />
          Sign out
        </button>
      </aside>
      <div className="workspace">
        <div className="desk-top">
          <button
            className="desk-toggle"
            aria-label="Menu"
            onClick={() => toggle(!menu)}
          >
            <Menu />
          </button>
          <span>
            {db ? account : "Sample data · Preview only"} ·{" "}
            {owner ? "Owner" : "Receptionist"}
          </span>
          <button
            disabled={busy}
            aria-label="Refresh dashboard"
            onClick={() => run()}
          >
            <RefreshCw size={18} />
          </button>
        </div>
        <div className="desk-head">
          <div>
            <small>MASHA · {date(day)}</small>
            <h2>{pages[page]?.[0] || "Dashboard"}</h2>
          </div>
          {page === 1 ? (
            owner && (
              <button className="btn green" onClick={() => edit("room", {})}>
                <Plus size={17} />
                Add room
              </button>
            )
          ) : (
            <button
              disabled={busy || !rooms.length}
              className="btn green"
              onClick={() => edit("walk")}
            >
              <Plus size={17} />
              New booking
            </button>
          )}
        </div>
        {!modal && <Notice error={error} />}
        <p role="status">{busy ? "Updating…" : note}</p>
        {page < 1 && (
          <div className="metrics">
            {stats.map(([label, value, Icon, target, status]) => {
              const Tag = target ? "button" : "div";
              return (
                <Tag
                  key={label}
                  onClick={target ? () => visit(target, status) : undefined}
                >
                  <Icon size={20} />
                  <strong>{value}</strong>
                  {label}
                </Tag>
              );
            })}
          </div>
        )}
        <div className="desk-panel">
          {page < 1 ? (
            <div className="desk-head">
              <h3>Recent reservations</h3>
              <button onClick={() => visit(2)}>View all →</button>
            </div>
          ) : (
            <div className="desk-filters">
              <input
                type="search"
                aria-label="Search"
                placeholder={
                  page === 1
                    ? "Search room name or number"
                    : "Guest, phone, room or booking ID"
                }
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              {page === 2 && (
                <select
                  aria-label="Booking status"
                  value={filter}
                  onChange={(e) => select(e.target.value)}
                >
                  <option value="">All statuses</option>
                  {[
                    ...Object.keys(actions),
                    "Checked Out",
                    "Rejected",
                    "Cancelled",
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              )}
            </div>
          )}
          {page === 1 ? (
            <div className="units">
              {rooms
                .filter((r) => matches(r.name, r.room_number))
                .map((r) => (
                  <div className="unit" key={r.id}>
                    <img src={r.photo} alt="" />
                    <div>
                      <Badge text={r.condition} />
                      <h3>
                        {r.room_number} {r.name}
                      </h3>
                      <p>
                        {birr(r.price)} · {r.capacity} guests ·{" "}
                        {r.published ? "Published" : "Archived"}
                      </p>
                      <button
                        className="btn details"
                        onClick={() => edit("room", r)}
                      >
                        {owner ? "Edit room" : "Room readiness"}
                      </button>
                    </div>
                  </div>
                ))}
              {!rooms.some((r) => matches(r.name, r.room_number)) && !busy && (
                <p>No matching rooms.</p>
              )}
            </div>
          ) : (
            <div className="desk-scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "Guest",
                      "Room",
                      "Arrival",
                      "Departure",
                      "Total",
                      "Status",
                      "",
                    ].map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {list.map((b) => (
                    <tr key={b.reference}>
                      <td>
                        <strong>{b.customer}</strong>
                        <br />
                        <small>{b.booking_id}</small>
                      </td>
                      <td>{roomFor(b)?.room_number || roomFor(b)?.name}</td>
                      <td>{date(b.arrival)}</td>
                      <td>{date(b.departure)}</td>
                      <td>{birr(b.total)}</td>
                      <td>
                        <Badge text={b.status} />
                      </td>
                      <td>
                        <button onClick={() => edit("booking", b)}>
                          View →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!list.length && !busy && (
                <p className="p-6">No matching bookings.</p>
              )}
            </div>
          )}
        </div>
      </div>
      {modal && (
        <Panel
          {...modal}
          close={() => {
            open(null);
            msg("");
          }}
          busy={busy}
          error={error}
          rooms={rooms}
          rows={rows}
          owner={owner}
          save={run}
        />
      )}
    </div>
  );
}
function Panel({
  kind,
  item = {},
  close,
  busy,
  error,
  rooms,
  rows,
  owner,
  save,
}) {
  const ref = useRef(null),
    day = today();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  const room = rooms.find((r) => r.id === item.room);
  const [stay, set] = useS({
    arrival: day,
    departure: next(day),
    guests: 1,
    room: "",
  });
  const options = rooms.filter(
    (r) =>
      free(r, rows, stay.arrival, stay.departure, stay.guests) &&
      !rows.some(
        (b) =>
          b.room === r.id && b.status === "Checked In" && stay.arrival === day,
      ),
  );
  const chosen = options.find((r) => r.id === stay.room);
  const total = chosen
    ? nights(stay.arrival, stay.departure) * chosen.price
    : 0;
  function submit(e) {
    e.preventDefault();
    const value = Object.fromEntries(new FormData(e.currentTarget));
    if (kind === "walk") {
      if (chosen)
        save({ kind, rate: chosen.price, value: { ...value, ...stay, total } });
      return;
    }
    if (!owner)
      return save({
        kind: "ready",
        id: item.id,
        value: { condition: value.condition },
      });
    value.published = value.published === "on";
    if (
      item.published &&
      !value.published &&
      !confirm("Archive this room? Existing reservations will remain.")
    )
      return;
    for (const key of ["price", "capacity"]) value[key] = Number(value[key]);
    for (const key of ["amenities", "gallery"])
      value[key] = value[key]
        .split(key === "gallery" ? "\n" : ",")
        .map((s) => s.trim())
        .filter(Boolean);
    if (value.gallery.some((url) => !/^https:\/\/\S+$/i.test(url)))
      return alert("Enter one HTTPS URL per line.");
    save({ kind, id: item.id, value });
  }
  const blocked = !owner && !conditions.slice(0, 2).includes(item.condition);
  return (
    <dialog
      className="staff desk-dialog"
      ref={ref}
      aria-labelledby="desk-title"
      onCancel={(e) => (busy ? e.preventDefault() : close())}
    >
      <div className="desk-head">
        <h3 id="desk-title">
          {kind === "walk"
            ? "New booking"
            : kind === "booking"
              ? item.booking_id
              : item.id
                ? owner
                  ? "Edit room"
                  : "Room readiness"
                : "Add room"}
        </h3>
        <button disabled={busy} aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {kind === "booking" ? (
        <>
          <Badge text={item.status} />
          <dl className="booking-summary my-5">
            {Object.entries({
              Guest: item.customer,
              Phone: item.phone,
              Email: item.email,
              Room: [room?.room_number, room?.name].join(" "),
              Arrival: date(item.arrival),
              Departure: date(item.departure),
              Guests: item.guests,
              Requests: item.requests,
              Total: birr(item.total),
            }).map(([label, value]) =>
              value ? (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ) : null,
            )}
          </dl>
          <div className="flex flex-wrap gap-3">
            {Object.entries(actions[item.status] || {}).map(
              ([status, label]) => (
                <button
                  key={status}
                  disabled={busy}
                  className={
                    "btn " +
                    (["Rejected", "Cancelled"].includes(status)
                      ? "details"
                      : "green")
                  }
                  onClick={() => {
                    if (
                      ["Confirmed", "Checked In"].includes(status) &&
                      (!room?.published ||
                        room.capacity < item.guests ||
                        item.departure <= day ||
                        (room.condition !== "Ready" &&
                          !(
                            room.condition === "Cleaning" && item.arrival > day
                          )))
                    )
                      return alert(
                        "Check the room condition, capacity and dates.",
                      );
                    if (
                      status === "Checked In" &&
                      (item.arrival > day ||
                        rows.some(
                          (b) =>
                            b.room === item.room && b.status === "Checked In",
                        ))
                    )
                      return alert(
                        "Check the arrival date and current occupancy.",
                      );
                    if (confirm(label + " · " + item.booking_id + "?"))
                      save({
                        kind: "status",
                        id: item.reference,
                        value: { status },
                        previous: item.status,
                      });
                  }}
                >
                  {label}
                </button>
              ),
            )}
            <button onClick={() => window.print()}>Print</button>
          </div>
        </>
      ) : (
        <form onSubmit={submit}>
          <fieldset disabled={busy}>
            {kind === "room" ? (
              <>
                {owner && (
                  <>
                    {[
                      ["room_number", "Room number"],
                      ["name", "Room name / type"],
                      ["price", "Nightly rate (ETB)", "number"],
                      ["capacity", "Maximum guests", "number"],
                      ["bed_type", "Bed type"],
                      ["photo", "Main photo URL", db ? "url" : "text"],
                      ["amenities", "Amenities, comma separated"],
                    ].map(([key, label, type]) => (
                      <label key={key}>
                        {label}
                        <input
                          required={key !== "amenities"}
                          name={key}
                          type={type || "text"}
                          min="1"
                          defaultValue={
                            key === "amenities"
                              ? item[key]?.join(", ")
                              : item[key]
                          }
                        />
                      </label>
                    ))}
                    <label>
                      Description
                      <textarea
                        required
                        name="description"
                        defaultValue={item.description}
                      />
                    </label>
                    <label>
                      More photos · one HTTPS URL per line
                      <textarea
                        name="gallery"
                        defaultValue={item.gallery?.join("\n")}
                      />
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        name="published"
                        defaultChecked={item.published ?? true}
                      />{" "}
                      Published on website
                    </label>
                  </>
                )}
                {blocked ? (
                  <p>
                    Only the owner can release a room from maintenance or
                    service restrictions.
                  </p>
                ) : (
                  <label>
                    Condition
                    <select name="condition" defaultValue={item.condition}>
                      {conditions.slice(0, owner ? 4 : 2).map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                )}
              </>
            ) : (
              <>
                <label>
                  Full name
                  <input required name="customer" maxLength={120} />
                </label>
                <label>
                  Phone
                  <input
                    required
                    type="tel"
                    name="phone"
                    minLength={7}
                    maxLength={40}
                  />
                </label>
                <label>
                  Email (optional)
                  <input type="email" name="email" />
                </label>
                {["arrival", "departure", "guests"].map((key, i) => (
                  <label key={key}>
                    {["Check-in", "Check-out", "Guests"][i]}
                    <input
                      required
                      type={i === 2 ? "number" : "date"}
                      min={[day, next(stay.arrival || day), 1][i]}
                      value={stay[key]}
                      onChange={(e) =>
                        set({
                          ...stay,
                          room: "",
                          [key]:
                            i === 2 ? Number(e.target.value) : e.target.value,
                        })
                      }
                    />
                  </label>
                ))}
                <label>
                  Available room
                  <select
                    required
                    value={chosen?.id || ""}
                    onChange={(e) => set({ ...stay, room: e.target.value })}
                  >
                    <option value="">
                      {options.length ? "Choose room" : "No available rooms"}
                    </option>
                    {options.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.room_number} {r.name} · {birr(r.price)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Requests
                  <textarea name="requests" />
                </label>
                {chosen && <strong>{birr(total)} · Pay at hotel</strong>}
              </>
            )}
            {!(kind === "room" && blocked) && (
              <button className="btn green">
                {kind === "walk" ? "Create pending booking" : "Save room"}
              </button>
            )}
          </fieldset>
        </form>
      )}
      <Notice error={error} />
    </dialog>
  );
}
