import React, { useState } from "react";
import {
  Users,
  BedDouble,
  Wifi,
  ShowerHead,
  Check,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export const birr = (price) => "ETB " + price.toLocaleString("en-US");

export function Features({ room }) {
  const features = [
    [Users, room.capacity + " " + (room.capacity === 1 ? "Guest" : "Guests")],
  ];
  if (room.bed_type) features.push([BedDouble, room.bed_type]);
  for (const label of room.amenities || []) {
    const Icon = /wi-?fi/i.test(label)
      ? Wifi
      : /bath|shower/i.test(label)
        ? ShowerHead
        : Check;
    features.push([Icon, label]);
  }
  return (
    <ul className="features">
      {features.map(([Icon, label], i) => (
        <li key={i}>
          <Icon size={18} aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  );
}

export function RoomCard({ room, choose }) {
  return (
    <article className="room-card">
      <button
        className="cover"
        aria-label={"View " + room.name}
        onClick={() => choose(room)}
      >
        <img src={room.photo} alt={room.name} loading="lazy" />
      </button>
      <div className="room-copy">
        <h3>{room.name}</h3>
        <p>{room.description}</p>
        <Features room={room} />
        <div className="rate">
          <strong>{birr(room.price)}</strong> / night
        </div>
        <div className="actions">
          <button className="btn details" onClick={() => choose(room)}>
            View Details
          </button>
          <button className="btn green" onClick={() => choose(room, true)}>
            Book Now
          </button>
        </div>
      </div>
    </article>
  );
}

export function Gallery({ room }) {
  const photos = [...new Set([room.photo, ...(room.gallery || [])])];
  const [index, show] = useState(0);
  return (
    <div className="gallery" aria-label="Room photos" role="group">
      <div className="main-photo">
        <img src={photos[index]} alt={room.name + " – photo " + (index + 1)} />
        {photos.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => show((index + photos.length - 1) % photos.length)}
            >
              <ChevronLeft />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => show((index + 1) % photos.length)}
            >
              <ChevronRight />
            </button>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div className="thumbnails">
          {photos.map((url, i) => (
            <button
              key={url}
              type="button"
              aria-label={"Show photo " + (i + 1)}
              aria-pressed={index === i}
              onClick={() => show(i)}
            >
              <img src={url} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
