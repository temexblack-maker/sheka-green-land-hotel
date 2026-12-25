import { createClient } from "@supabase/supabase-js";
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } =
  import.meta.env;
export const db = url && key ? createClient(url, key) : null;
export const sample = ["Standard Room", "Deluxe Room", "Executive Suite"].map(
  (name, i) => ({
    id: i,
    name,
    price: 1500 + i * 700,
    capacity: i + 2,
    photo: "/" + (i + 1) + ".jpg",
    description: [
      "A simple, comfortable space for two.",
      "A spacious retreat with a sitting area.",
      "Extra space for a family stay.",
    ][i],
  }),
);
export const today = () =>
  new Date(Date.now() + 10800000).toISOString().slice(0, 10);
export const next = (a) =>
  new Date(Date.parse(a) + 86400000).toISOString().slice(0, 10);
