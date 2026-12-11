// Dalbit Express — the page's own state and rendering.
//
// The page's forms, buttons and the assistant all call the methods on App.page, so one
// set of rules decides every price, booking and look-up. Prices come from js/dalbit-data.js,
// which the action bridge also uses, and are never worked out by a model. site-actions.js
// wraps these methods as website_* tools and site.js mounts the assistant.
import {
  ZONES, SIZES, WINDOWS, DEMO_PARCELS, PAGE_FACTS,
  won, dateParts, clockText, zone, size, windowEntry, days, checkPhone, lastFour, priceQuote,
} from "./js/dalbit-data.js";

/**
 * The Dalbit Express page object: one instance, created at load, exported as App.page.
 */
export class App {
  /** The single page object. The forms, the actions module and site.js share it. */
  static page = null;

  /** The site's zones, sizes and windows, for the actions module's schemas. */
  static ZONES = ZONES;
  static SIZES = SIZES;
  static WINDOWS = WINDOWS;

  /** A clock the tests can pin. The page reads the time through App.now(). */
  static clock = () => new Date();

  /**
   * :return: The page's current time.
   */
  static now() {
    return App.clock();
  }

  /**
   * :return: The zone ids, for a schema enum.
   */
  static zoneIds() {
    return ZONES.map((entry) => entry.id);
  }

  /**
   * :return: The size ids, for a schema enum.
   */
  static sizeIds() {
    return SIZES.map((entry) => entry.id);
  }

  /**
   * :return: The window ids, for a schema enum.
   */
  static windowIds() {
    return WINDOWS.map((entry) => entry.id);
  }

  static won = won;
  static dateParts = dateParts;
  static clockText = clockText;
  static checkPhone = checkPhone;
  static lastFour = lastFour;

  constructor() {
    // Bookings made in this tab, newest last. A phone number never leaves the tab except
    // through a matching code and last four digits.
    this.bookings = [];
    // The next code to give out, so every booking in the tab is distinct.
    this.nextCodeNumber = 6001;
    this.latestQuote = null;
    this.renderFacts();
    this.renderChoices();
    this.renderTables();
    this.wireForms();
  }

  /**
   * :param windowId: A window id, such as "asap".
   * :return: How many collections are still free in that window, from this tab's bookings.
   */
  remainingSlots(windowId) {
    const entry = windowEntry(windowId);
    const used = this.bookings.filter((booking) => booking.window === windowId).length;
    return entry.capacity - used;
  }

  /**
   * :return: Collections already booked in this tab, by window id.
   */
  usedWindows() {
    const used = {};
    for (const booking of this.bookings) {
      used[booking.window] = (used[booking.window] || 0) + 1;
    }
    return used;
  }

  /**
   * Render the facts that the page and the state reader share.
   */
  renderFacts() {
    document.getElementById("service-note").textContent = PAGE_FACTS.service;
    document.getElementById("price-note").textContent = PAGE_FACTS.priceRule;
    document.getElementById("hours-note").textContent = PAGE_FACTS.hours;
    document.getElementById("phone-note").textContent =
      `Depot: ${PAGE_FACTS.address}. Phone ${PAGE_FACTS.phone}.`;
    document.getElementById("policy-note").textContent = PAGE_FACTS.policy;
    document.getElementById("agents-note").textContent =
      `The public files carry CORS headers. ${PAGE_FACTS.sharedWithCallers}`;
    document.getElementById("network-url").textContent = PAGE_FACTS.networkPath;
    const before = document.createElement("span");
    before.textContent = `Sending something you bought from a shop? Our pickup partner ${PAGE_FACTS.partnerName} `;
    const after = document.createElement("span");
    after.textContent = " tells its own agent when an order is packed and ready, so a courier can collect it without a phone call.";
    document.getElementById("partner-note").replaceChildren(
      before,
      App.link(PAGE_FACTS.partnerUrl, PAGE_FACTS.partnerName),
      after,
    );
  }

  /**
   * :param href: The address.
   * :param text: The link's text.
   * :return: An anchor element, as the browser makes it.
   */
  static link(href, text) {
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.textContent = text;
    return anchor;
  }

  /**
   * Fill the location and option selects from the site's own data.
   */
  renderChoices() {
    for (const id of ["pickup-zone", "dropoff-zone"]) {
      document.getElementById(id).replaceChildren(...ZONES.map((entry) => new Option(entry.name, entry.id)));
    }
    document.getElementById("dropoff-zone").value = "riverside";
    document.getElementById("parcel-size").replaceChildren(
      ...SIZES.map((entry) => new Option(`${entry.name} · ${won(entry.surchargeKrw)}`, entry.id)),
    );
    document.getElementById("time-window").replaceChildren(
      ...WINDOWS.map((entry) => new Option(`${entry.name} · ${won(entry.surchargeKrw)}`, entry.id)),
    );
    this.renderSizeNote();
    this.renderWindowNote();
  }

  /**
   * Show the note for the size the visitor picked.
   */
  renderSizeNote() {
    const parcel = size(document.getElementById("parcel-size").value) || SIZES[0];
    document.getElementById("size-note").textContent = parcel.note;
  }

  /**
   * Show what is left in the window the visitor picked, and when it closes.
   */
  renderWindowNote() {
    const entry = windowEntry(document.getElementById("time-window").value) || WINDOWS[0];
    const left = this.remainingSlots(entry.id);
    const closes = entry.cutOffHour >= 24
      ? "This window is always open."
      : `This window closes at ${String(entry.cutOffHour).padStart(2, "0")}:00.`;
    document.getElementById("window-note").textContent =
      `${left} of ${entry.capacity} collections left. ${closes}`;
  }

  /**
   * Fill the three price tables from the site's own data.
   */
  renderTables() {
    const zones = document.getElementById("zone-rows");
    zones.replaceChildren();
    for (const entry of ZONES) {
      const row = zones.insertRow();
      row.insertCell().textContent = entry.name;
      row.insertCell().textContent = String(entry.step);
      row.insertCell().textContent = entry.coverage;
    }
    const sizes = document.getElementById("size-rows");
    sizes.replaceChildren();
    for (const entry of SIZES) {
      const row = sizes.insertRow();
      row.insertCell().textContent = entry.name;
      row.insertCell().textContent = won(entry.surchargeKrw);
      row.insertCell().textContent = `${entry.maxWeightKg} kg`;
    }
    const windows = document.getElementById("window-rows");
    windows.replaceChildren();
    for (const entry of WINDOWS) {
      const row = windows.insertRow();
      row.insertCell().textContent = entry.name;
      row.insertCell().textContent = won(entry.surchargeKrw);
      row.insertCell().textContent = entry.cutOffHour >= 24
        ? "always open"
        : `${String(entry.cutOffHour).padStart(2, "0")}:00`;
      row.insertCell().textContent = String(this.remainingSlots(entry.id));
    }
  }

  /**
   * Connect the page's own forms to the same operations the assistant calls.
   */
  wireForms() {
    document.getElementById("parcel-size").addEventListener("change", this.renderSizeNote.bind(this));
    document.getElementById("time-window").addEventListener("change", this.renderWindowNote.bind(this));
    document.getElementById("quote-form").addEventListener("submit", this.onQuoteSubmit.bind(this));
    document.getElementById("booking-form").addEventListener("submit", this.onBookSubmit.bind(this));
    document.getElementById("track-form").addEventListener("submit", this.onTrackSubmit.bind(this));
  }

  /**
   * Handle the quote form: price it, and show the booking form.
   *
   * :param event: The submit event.
   */
  onQuoteSubmit(event) {
    event.preventDefault();
    const args = {
      pickupZone: document.getElementById("pickup-zone").value,
      dropoffZone: document.getElementById("dropoff-zone").value,
      size: document.getElementById("parcel-size").value,
      weightKg: Number(document.getElementById("weight-kg").value),
      window: document.getElementById("time-window").value,
    };
    const result = this.quote(args);
    document.getElementById("quote-status").textContent = "";
    if (!result.ok) {
      document.getElementById("quote-panel").hidden = true;
      document.getElementById("booking-form").hidden = true;
      document.getElementById("book-button").disabled = true;
      document.getElementById("booking-hint").textContent =
        "Get a price first, then tell us who we collect from and deliver to.";
      document.getElementById("quote-status").textContent = result.reason;
      return;
    }
    this.latestQuote = result.quote;
    this.renderQuote(result.quote);
    document.getElementById("quote-panel").hidden = false;
    document.getElementById("booking-form").hidden = false;
    document.getElementById("book-button").disabled = false;
    document.getElementById("booking-hint").textContent =
      "This price is held for this page. Fill in the two addresses and we will book it.";
  }

  /**
   * Handle the booking form: book the quote shown on the page.
   *
   * :param event: The submit event.
   */
  onBookSubmit(event) {
    event.preventDefault();
    if (!this.latestQuote) {
      document.getElementById("booking-status").textContent = "Get a price first.";
      return;
    }
    const result = this.book({
      ...this.latestQuote.request,
      customerName: document.getElementById("customer-name").value,
      phone: document.getElementById("customer-phone").value,
      pickupAddress: document.getElementById("pickup-address").value,
      dropoffAddress: document.getElementById("dropoff-address").value,
      notes: document.getElementById("parcel-notes").value,
      expectedQuoteKrw: this.latestQuote.totalKrw,
    });
    document.getElementById("booking-status").textContent = result.ok ? "" : result.reason;
  }

  /**
   * Handle the tracking form.
   *
   * :param event: The submit event.
   */
  onTrackSubmit(event) {
    event.preventDefault();
    const result = this.track({
      code: document.getElementById("tracking-code").value,
      phoneLast4: document.getElementById("phone-last4").value,
    });
    if (!result.ok) {
      document.getElementById("track-result").hidden = true;
      document.getElementById("track-status").textContent = result.reason;
      return;
    }
    document.getElementById("track-status").textContent = "";
    this.renderTrackResult(result.parcel);
  }

  /**
   * Price one parcel without changing anything.
   *
   * :param args: pickupZone, dropoffZone, size, weightKg and window.
   * :return: {ok: true, quote} with the breakdown, or {ok: false, reason, field}.
   */
  quote(args) {
    return this.checkQuote(args);
  }

  /**
   * Validate a quote request and work out its price, using this tab's bookings for the
   * window capacity. Changes nothing, so the confirmation dialog uses it too.
   *
   * :param args: pickupZone, dropoffZone, size, weightKg and window.
   * :return: {ok: true, quote}, or {ok: false, reason, field}.
   */
  checkQuote(args) {
    return priceQuote(args, {now: App.now(), used: this.usedWindows()});
  }

  /**
   * Check a booking request without changing anything. The confirmation dialog calls this
   * first, so a dialog never offers a booking the site would refuse.
   *
   * :param args: The booking arguments, including the total the visitor saw.
   * :return: {ok: true, quote, details}, or {ok: false, reason, field}.
   */
  checkBooking(args) {
    const price = this.checkQuote(args);
    if (!price.ok) {
      return price;
    }
    const quote = price.quote;
    const name = String(args.customerName || "").trim();
    if (name.length < 2) {
      return {ok: false, field: "customerName", reason: "Give the name the courier should ask for, at least two letters."};
    }
    if (name.length > 80) {
      return {ok: false, field: "customerName", reason: "Keep the name to 80 characters or fewer."};
    }
    const phoneProblem = checkPhone(args.phone);
    if (phoneProblem) {
      return {ok: false, field: "phone", reason: phoneProblem};
    }
    for (const [field, label] of [["pickupAddress", "pickup address"], ["dropoffAddress", "delivery address"]]) {
      const value = String(args[field] || "").trim();
      if (value.length < 5) {
        return {ok: false, field: field, reason: `Give the ${label}: a building, street and unit, at least five characters.`};
      }
      if (value.length > 200) {
        return {ok: false, field: field, reason: `Keep the ${label} to 200 characters or fewer.`};
      }
    }
    if (String(args.notes || "").length > 200) {
      return {ok: false, field: "notes", reason: "Keep the note for the courier to 200 characters or fewer."};
    }
    const expected = Number(args.expectedQuoteKrw);
    if (!Number.isFinite(expected)) {
      return {ok: false, field: "expectedQuoteKrw", reason: "Read the price again and pass the total the visitor saw."};
    }
    if (expected !== quote.totalKrw) {
      return {
        ok: false,
        field: "expectedQuoteKrw",
        reason: `The price is now ${quote.total}, not ${won(expected)}. Show the visitor the new price before booking.`,
      };
    }
    return {
      ok: true,
      quote: quote,
      details: {
        "Parcel": `${quote.sizeName}, ${Math.round(quote.request.weightKg * 10) / 10} kg`,
        "Route": `${quote.pickup} to ${quote.dropoff}`,
        "Window": quote.windowLabel,
        "Pickup": String(args.pickupAddress).trim(),
        "Deliver to": String(args.dropoffAddress).trim(),
        "Name and phone": `${name}, ${String(args.phone).trim()}`,
        "Total": quote.total,
      },
    };
  }

  /**
   * Book a pickup through the same check the page's form uses. Changes the page state and
   * shows the receipt.
   *
   * :param args: The booking arguments.
   * :return: {ok: true, booking} with the tracking code, or {ok: false, reason, field}.
   */
  book(args) {
    const checked = this.checkBooking(args);
    if (!checked.ok) {
      return checked;
    }
    const quote = checked.quote;
    const now = App.now();
    const booking = {
      code: `DX-${this.nextCodeNumber}`,
      customerName: String(args.customerName).trim(),
      phone: String(args.phone).trim(),
      pickupAddress: String(args.pickupAddress).trim(),
      dropoffAddress: String(args.dropoffAddress).trim(),
      notes: String(args.notes || "").trim(),
      pickupZone: quote.request.pickupZone,
      dropoffZone: quote.request.dropoffZone,
      size: quote.request.size,
      weightKg: quote.request.weightKg,
      window: quote.request.window,
      windowLabel: quote.windowLabel,
      totalKrw: quote.totalKrw,
      total: quote.total,
      route: `${quote.pickup} to ${quote.dropoff}`,
      createdAt: dateParts(now).label,
      createdAtClock: clockText(now),
    };
    this.nextCodeNumber += 1;
    this.bookings.push(booking);
    this.renderWindowNote();
    this.renderTables();
    if (this.latestQuote) {
      // The price stands, but fewer collections are left than when the quote was shown.
      this.renderQuote({...this.latestQuote, leftInWindow: this.remainingSlots(booking.window)});
    }
    this.renderReceipt(booking);
    return {ok: true, booking: booking};
  }

  /**
   * Look up one parcel by its code and the last four digits of the phone on the booking.
   *
   * :param args: code and phoneLast4.
   * :return: {ok: true, parcel}, or {ok: false, reason, field}.
   */
  track(args) {
    const code = String(args.code || "").trim().toUpperCase();
    const ending = String(args.phoneLast4 || "").replace(/\D/g, "");
    if (!/^DX-\d{4}$/.test(code)) {
      return {ok: false, field: "code", reason: "Give the tracking code as it appears on the receipt, such as DX-4821."};
    }
    if (ending.length !== 4) {
      return {ok: false, field: "phoneLast4", reason: "Give the last four digits of the phone number on the booking."};
    }
    const own = this.bookings.find((booking) => booking.code === code);
    if (own && lastFour(own.phone) === ending) {
      return {
        ok: true,
        parcel: {
          code: own.code,
          status: "Pickup scheduled",
          detail: `${own.windowLabel}. The courier collects at ${own.pickupAddress}.`,
          windowLabel: own.windowLabel,
          route: own.route,
          updatedLabel: `booked ${own.createdAt} at ${own.createdAtClock}`,
          demo: false,
        },
      };
    }
    const demo = DEMO_PARCELS.find((parcel) => parcel.code === code && parcel.phoneLast4 === ending);
    if (demo) {
      return {
        ok: true,
        parcel: {
          code: demo.code,
          status: demo.status,
          detail: demo.detail,
          windowLabel: demo.windowLabel,
          route: demo.route,
          updatedLabel: demo.updatedLabel,
          demo: true,
        },
      };
    }
    return {
      ok: false,
      field: "code",
      reason: `No parcel matches that code and phone ending. Check both, or call ${PAGE_FACTS.phone}.`,
    };
  }

  /**
   * Show a quote in the page's quote panel.
   *
   * :param quote: The quote from checkQuote.
   */
  renderQuote(quote) {
    const rows = [];
    for (const line of quote.lines) {
      const term = document.createElement("dt");
      term.textContent = line.label;
      const amount = document.createElement("dd");
      amount.textContent = line.amount;
      rows.push(term, amount);
    }
    document.getElementById("quote-lines").replaceChildren(...rows);
    document.getElementById("quote-total").textContent = quote.total;
    document.getElementById("quote-meta").textContent =
      `${quote.pickup} to ${quote.dropoff} · ${quote.windowLabel} · ${quote.leftInWindow} collections left in this window.`;
  }

  /**
   * Show a booking receipt.
   *
   * :param booking: The booking from book().
   */
  renderReceipt(booking) {
    document.getElementById("receipt-code").textContent = booking.code;
    const rows = [];
    for (const [label, value] of [
      ["Window", booking.windowLabel],
      ["Route", booking.route],
      ["Pickup", booking.pickupAddress],
      ["Deliver to", booking.dropoffAddress],
      ["Total", booking.total],
    ]) {
      const term = document.createElement("dt");
      term.textContent = label;
      const detail = document.createElement("dd");
      detail.textContent = value;
      rows.push(term, detail);
    }
    document.getElementById("receipt-details").replaceChildren(...rows);
    document.getElementById("receipt").hidden = false;
  }

  /**
   * Show a parcel's status in the tracking panel.
   *
   * :param parcel: The parcel from track().
   */
  renderTrackResult(parcel) {
    document.getElementById("track-heading-result").textContent = `${parcel.code} · ${parcel.status}`;
    document.getElementById("track-detail").textContent = parcel.detail;
    document.getElementById("track-meta").textContent =
      `${parcel.route} · ${parcel.windowLabel} · updated ${parcel.updatedLabel}`;
    document.getElementById("track-result").hidden = false;
  }

  /**
   * Describe the page's data and current state for the assistant.
   *
   * :return: Plain JSON: the areas, sizes, windows with what is left, the price rule, the
   *   page's facts, today's and tomorrow's dates, the demo codes, and this tab's bookings.
   */
  getState() {
    const now = App.now();
    const dated = days(now);
    return {
      now: {clock: clockText(now), today: dated.today, tomorrow: dated.tomorrow},
      zones: ZONES.map((entry) => ({id: entry.id, name: entry.name, step: entry.step, coverage: entry.coverage})),
      sizes: SIZES.map((entry) => ({
        id: entry.id,
        name: entry.name,
        addedFee: won(entry.surchargeKrw),
        addedFeeKrw: entry.surchargeKrw,
        includedKg: entry.includedKg,
        maxWeightKg: entry.maxWeightKg,
        note: entry.note,
      })),
      windows: WINDOWS.map((entry) => ({
        id: entry.id,
        name: entry.name,
        addedFee: won(entry.surchargeKrw),
        addedFeeKrw: entry.surchargeKrw,
        closesAt: entry.cutOffHour >= 24 ? "always open" : `${String(entry.cutOffHour).padStart(2, "0")}:00 today`,
        left: this.remainingSlots(entry.id),
        eta: entry.eta,
      })),
      priceRule: PAGE_FACTS.priceRule,
      facts: {
        service: PAGE_FACTS.service,
        hours: PAGE_FACTS.hours,
        phone: PAGE_FACTS.phone,
        depot: PAGE_FACTS.address,
        policy: PAGE_FACTS.policy,
        partner: {name: PAGE_FACTS.partnerName, url: PAGE_FACTS.partnerUrl},
        sharedWithCallers: PAGE_FACTS.sharedWithCallers,
      },
      demoParcels: DEMO_PARCELS.map((parcel) => `${parcel.code} with phone ending ${parcel.phoneLast4}`),
      bookingsInThisTab: this.bookings.map((booking) => ({
        code: booking.code,
        window: booking.windowLabel,
        route: booking.route,
        total: booking.total,
        createdAt: `${booking.createdAt} ${booking.createdAtClock}`,
      })),
    };
  }
}

App.page = new App();
