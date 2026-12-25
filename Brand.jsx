import React from "react";

export const hotelName = "SHEKA Green Land Hotel";

export default function HotelMark() {

  return (
    <strong className="hotel-mark">
      <img className="hotel-emblem" src="/sgl.png" alt="" />
      <span className="hotel-name">
        <span lang="am">ሸካ ግሪን ላንድ ሆቴል</span>
        <span>{hotelName}</span>
      </span>
    </strong>
  );
}


