// Dalbit Express's prices and rules, with no page around them.
//
// The page (script.js) and the action bridge (bridge/bridge-actions.js, which runs in a
// hidden frame with no page) both import this module, so a price quoted to a visitor and
// a price quoted to another site's agent come from the same code.

export const ZONES = [
  {id: "central", name: "Central", step: 0, coverage: "Old town, City Hall, the market streets"},
  {id: "riverside", name: "Riverside", step: 1, coverage: "Riverside apartments and the west bank"},
  {id: "hillcrest", name: "Hillcrest", step: 2, coverage: "Hillcrest, the university and the north slopes"},
  {id: "airport", name: "Airport", step: 3, coverage: "Airport district, cargo village and the hotels beside it"},
];

export const SIZES = [
  {id: "envelope", name: "Envelope or documents", surchargeKrw: 0, includedKg: 2, maxWeightKg: 2,
    note: "Up to 35 × 25 × 3 cm, 2 kg."},
  {id: "box", name: "Small box", surchargeKrw: 1000, includedKg: 5, maxWeightKg: 10,
    note: "Up to 40 × 30 × 30 cm, 5 kg included, 10 kg maximum."},
  {id: "large", name: "Large box", surchargeKrw: 2500, includedKg: 10, maxWeightKg: 25,
    note: "Up to 80 × 50 × 50 cm, 10 kg included, 25 kg maximum."},
];

export const WINDOWS = [
  {id: "asap", name: "ASAP — within 2 hours", surchargeKrw: 2000, capacity: 6, cutOffHour: 19,
    eta: "a courier collects within the hour and delivers within about two hours"},
  {id: "evening", name: "Evening — 18:00 to 20:00 today", surchargeKrw: 1000, capacity: 8, cutOffHour: 18,
    eta: "we collect from 18:00 and deliver between 18:00 and 20:00"},
  {id: "morning", name: "Tomorrow — 09:00 to 11:00", surchargeKrw: 0, capacity: 8, cutOffHour: 24,
    eta: "we collect and deliver tomorrow between 09:00 and 11:00"},
];

export const BASE_KRW = 4000;
export const STEP_KRW = 1200;
export const EXTRA_KG_KRW = 1500;

/** Facts that also appear in the page's HTML. */
export const PAGE_FACTS = {
  service: "We collect and deliver inside Hanbit City: Central, Riverside, Hillcrest and Airport.",
  priceRule: "Every quote is a ₩4,000 base, plus ₩1,200 for each step between areas (Central 0, Riverside 1, Hillcrest 2, Airport 3), plus the parcel size and time window. Weight over the size's included weight is ₩1,500 per extra kilogram, rounded up to the next kilogram.",
  hours: "Collections Monday to Saturday, 08:00 to 20:00. The ASAP window closes at 19:00 and the evening window closes at 18:00, so a courier can still reach the door.",
  phone: "02-555-0142",
  address: "41 Dalbit-ro, Hanbit City",
  policy: "Cash, jewellery and documents of value, live animals, human remains, hazardous or flammable goods, lithium batteries shipped loose, alcohol, tobacco, medicines and anything illegal are not carried. Food must be sealed and chilled if it needs it. Glass and liquids must be double-boxed.",
  partnerName: "Bandal Market",
  partnerUrl: "https://piaryyoon-ux.github.io/bandal-market/",
  networkPath: "dalbit_dispatch",
  sharedWithCallers: "Price quotes by area, parcel size, weight and time window. No addresses, names or bookings leave this page.",
};

/** The two simulated parcels anyone may look up, with the phone check each needs. */
export const DEMO_PARCELS = [
  {
    code: "DX-4821",
    phoneLast4: "0134",
    status: "Delivered",
    detail: "Delivered to the recipient at the door. Signed for by the building's front desk.",
    windowLabel: "Today, 09:00 to 11:00",
    route: "Central to Riverside",
    updatedLabel: "today at 10:42",
  },
  {
    code: "DX-5190",
    phoneLast4: "7788",
    status: "Out for delivery",
    detail: "On the courier's van, two stops away. The recipient gets a call when the van arrives.",
    windowLabel: "Today, 18:00 to 20:00",
    route: "Hillcrest to Airport",
    updatedLabel: "today at 17:55",
  },
];

/**
 * Format an amount the way the page shows it.
 *
 * :param amountKrw: Whole won.
 * :return: The text, such as "₩9,700".
 */
export function won(amountKrw) {
  return `₩${Number(amountKrw).toLocaleString("en-US")}`;
}

/**
 * :param date: A Date.
 * :return: The local date as YYYY-MM-DD and a readable label, such as "Fri, Dec 11, 2026".
 */
export function dateParts(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return {
    iso: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    label: date.toLocaleDateString("en-US", {
      weekday: "short", month: "short", day: "numeric", year: "numeric",
    }),
  };
}

/**
 * :param date: A Date.
 * :return: The local time as HH:MM on a 24-hour clock.
 */
export function clockText(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * :param id: A zone id.
 * :return: The zone, or undefined.
 */
export function zone(id) {
  return ZONES.find((entry) => entry.id === id);
}

/**
 * :param id: A size id.
 * :return: The size, or undefined.
 */
export function size(id) {
  return SIZES.find((entry) => entry.id === id);
}

/**
 * :param id: A window id.
 * :return: The window, or undefined.
 */
export function windowEntry(id) {
  return WINDOWS.find((entry) => entry.id === id);
}

/**
 * :param now: The current Date.
 * :return: Today and tomorrow, each with its ISO date and a readable label.
 */
export function days(now) {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return {today: dateParts(now), tomorrow: dateParts(tomorrow)};
}

/**
 * Check a phone number the way the depot does.
 *
 * :param phone: The contact number as the visitor typed it.
 * :return: A problem to show, or an empty string when the number is usable.
 */
export function checkPhone(phone) {
  const digits = String(phone || "").replace(/[\s-]/g, "");
  if (!/^0\d{8,10}$/.test(digits)) {
    return "Give a phone number the courier can call, with digits and dashes only, such as 010-1234-5678.";
  }
  return "";
}

/**
 * :param phone: A contact number.
 * :return: Its last four digits.
 */
export function lastFour(phone) {
  return String(phone || "").replace(/\D/g, "").slice(-4);
}

/**
 * Price one parcel. Changes nothing anywhere.
 *
 * :param args: pickupZone, dropoffZone, size, weightKg and window.
 * :param options: now (a Date) and used, a window id to the collections already booked.
 * :return: {ok: true, quote}, or {ok: false, reason, field}.
 */
export function priceQuote(args, options = {}) {
  const now = options.now || new Date();
  const used = options.used || {};
  const pickup = zone(args.pickupZone);
  if (!pickup) {
    return {ok: false, field: "pickupZone", reason: "Choose a pickup area from Central, Riverside, Hillcrest or Airport."};
  }
  const dropoff = zone(args.dropoffZone);
  if (!dropoff) {
    return {ok: false, field: "dropoffZone", reason: "Choose a delivery area from Central, Riverside, Hillcrest or Airport."};
  }
  const parcel = size(args.size);
  if (!parcel) {
    return {ok: false, field: "size", reason: "Choose a parcel size: envelope, small box or large box."};
  }
  const weightKg = Number(args.weightKg);
  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    return {ok: false, field: "weightKg", reason: "Give the parcel's weight in kilograms, more than 0."};
  }
  if (weightKg > parcel.maxWeightKg) {
    return {
      ok: false,
      field: "weightKg",
      reason: `${Math.round(weightKg * 10) / 10} kg is too heavy for ${parcel.name.toLowerCase()}; that size takes up to ${parcel.maxWeightKg} kg. Choose a larger size.`,
    };
  }
  const entry = windowEntry(args.window);
  if (!entry) {
    return {ok: false, field: "window", reason: "Choose a time window: ASAP, evening or tomorrow morning."};
  }
  if (entry.cutOffHour < 24 && now.getHours() >= entry.cutOffHour) {
    return {
      ok: false,
      field: "window",
      reason: `${entry.name} closed at ${String(entry.cutOffHour).padStart(2, "0")}:00 today. Choose tomorrow morning, or call ${PAGE_FACTS.phone} for a special collection.`,
    };
  }
  const left = entry.capacity - (used[entry.id] || 0);
  if (left <= 0) {
    return {ok: false, field: "window", reason: `${entry.name} is full today. Choose another window.`};
  }
  const steps = Math.abs(pickup.step - dropoff.step);
  const extraKg = Math.max(0, Math.ceil(weightKg - parcel.includedKg));
  const lines = [
    {label: "Base", amountKrw: BASE_KRW},
    {label: `Area · ${steps} step${steps === 1 ? "" : "s"}`, amountKrw: steps * STEP_KRW},
    {label: `Size · ${parcel.name}`, amountKrw: parcel.surchargeKrw},
    {label: `Window · ${entry.name}`, amountKrw: entry.surchargeKrw},
  ];
  if (extraKg > 0) {
    lines.push({label: `Extra weight · ${extraKg} kg over ${parcel.includedKg} kg`, amountKrw: extraKg * EXTRA_KG_KRW});
  }
  const totalKrw = lines.reduce((sum, line) => sum + line.amountKrw, 0);
  const dated = days(now);
  const windowLabel = entry.id === "morning"
    ? `Tomorrow (${dated.tomorrow.label}), 09:00 to 11:00`
    : `Today, ${entry.name}`;
  return {
    ok: true,
    quote: {
      request: {
        pickupZone: pickup.id,
        dropoffZone: dropoff.id,
        size: parcel.id,
        weightKg: weightKg,
        window: entry.id,
      },
      pickup: pickup.name,
      dropoff: dropoff.name,
      sizeName: parcel.name,
      windowId: entry.id,
      windowLabel: windowLabel,
      eta: entry.eta,
      leftInWindow: left,
      lines: lines.map((line) => ({label: line.label, amountKrw: line.amountKrw, amount: won(line.amountKrw)})),
      totalKrw: totalKrw,
      total: won(totalKrw),
      today: dated.today,
      tomorrow: dated.tomorrow,
    },
  };
}
