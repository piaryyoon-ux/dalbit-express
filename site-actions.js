// Registers Dalbit Express's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps a method on App.page, the page object script.js exports, so the
// assistant and the page's own forms share one set of rules. Prices are worked out by
// script.js, never by the model.
import { App } from "./script.js";

/**
 * Describes the courier page's operations as actions the agents can call.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readState());
    actions.register(SiteActions.quoteDelivery());
    actions.register(SiteActions.bookPickup());
    actions.register(SiteActions.trackParcel());
  }

  /**
   * Describe the read that returns the page's prices, rules and current state.
   *
   * :return: The action definition.
   */
  static readState() {
    return {
      name: "get_delivery_state",
      description: "Read this page's own data: areas with their distance step, parcel sizes and weight limits, time windows with the collections left and when they close, the exact price rule, the page's facts (hours, phone, depot, what is not carried, the pickup partner's link), today's and tomorrow's dates and clock, the demo tracking codes, and this tab's bookings. Call it before answering any price, area, timing, policy or booking question, and again in each turn that needs a current number or the current time.",
      effect: "read",
      inputSchema: {type: "object", properties: {}, additionalProperties: false},
      execute: SiteActions.readStatePage,
    };
  }

  /**
   * :return: A fresh copy of the page state.
   */
  static readStatePage() {
    return App.page.getState();
  }

  /**
   * Describe the read that prices one parcel.
   *
   * :return: The action definition.
   */
  static quoteDelivery() {
    return {
      name: "quote_delivery",
      description: "Price one parcel from its pickup area, delivery area, size, weight and time window, using an id from website_get_delivery_state for each. Changes nothing on the page. Returns the breakdown and total in won, the delivery promise, and how many collections are left in that window, or ok false with a reason and the field to fix. Call it before telling a price and before booking; the same arguments book for the same total.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["pickupZone", "dropoffZone", "size", "weightKg", "window"],
        properties: {
          pickupZone: {type: "string", enum: App.zoneIds(), description: "Pickup area id."},
          dropoffZone: {type: "string", enum: App.zoneIds(), description: "Delivery area id."},
          size: {type: "string", enum: App.sizeIds(), description: "Parcel size id."},
          weightKg: {type: "number", minimum: 0, maximum: 100, description: "Parcel weight in kilograms, as the visitor says it."},
          window: {type: "string", enum: App.windowIds(), description: "Time window id."},
        },
      },
      execute: SiteActions.quote,
    };
  }

  /**
   * :param args: The validated quote arguments.
   * :return: {ok: true, ...quote} or {ok: false, reason, field}.
   */
  static quote(args) {
    return App.page.quote(args);
  }

  /**
   * Describe the irreversible booking the visitor must confirm.
   *
   * :return: The action definition.
   */
  static bookPickup() {
    return {
      name: "book_pickup",
      description: "Book one pickup. Ask for the visitor's name, a contact phone, the pickup address, the delivery address and any note for the courier; ask for the other details only if they have not said them. In the turn you call it, first call website_get_delivery_state and website_quote_delivery and wait for their results: pass the total from that quote as expectedQuoteKrw, because results from earlier turns are not kept. The browser asks the visitor to confirm before anything is booked. The site refuses a total that no longer matches, a full window and a window that has closed. Returns the tracking code and the booking; no payment is taken.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: [
          "pickupZone", "dropoffZone", "size", "weightKg", "window",
          "customerName", "phone", "pickupAddress", "dropoffAddress", "expectedQuoteKrw",
        ],
        properties: {
          pickupZone: {type: "string", enum: App.zoneIds(), description: "Pickup area id."},
          dropoffZone: {type: "string", enum: App.zoneIds(), description: "Delivery area id."},
          size: {type: "string", enum: App.sizeIds(), description: "Parcel size id."},
          weightKg: {type: "number", minimum: 0, maximum: 100, description: "Parcel weight in kilograms."},
          window: {type: "string", enum: App.windowIds(), description: "Time window id."},
          customerName: {type: "string", maxLength: 120, description: "The name the courier should ask for."},
          phone: {type: "string", maxLength: 30, description: "The contact phone the visitor gave, digits and dashes."},
          pickupAddress: {type: "string", maxLength: 300, description: "Where we collect, as the visitor gave it."},
          dropoffAddress: {type: "string", maxLength: 300, description: "Where we deliver, as the visitor gave it."},
          notes: {type: "string", maxLength: 300, description: "An optional note for the courier, such as a door code or a fragile item."},
          expectedQuoteKrw: {type: "integer", minimum: 0, description: "The total in won that website_quote_delivery returned in this turn and the visitor saw."},
        },
      },
      execute: SiteActions.book,
    };
  }

  /**
   * :param args: The validated, visitor-confirmed booking arguments.
   * :return: The booking with its tracking code, or a refusal.
   */
  static book(args) {
    return App.page.book(args);
  }

  /**
   * Describe the read that looks up one parcel.
   *
   * :return: The action definition.
   */
  static trackParcel() {
    return {
      name: "track_parcel",
      description: "Look up one parcel by its tracking code and the last four digits of the phone number on the booking. Returns the status, the route, the time window and when it was last updated, or ok false when nothing matches. The demo codes are in website_get_delivery_state; a booking made in this tab can be looked up too. Never guess a code or a phone ending.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["code", "phoneLast4"],
        properties: {
          code: {type: "string", maxLength: 12, description: "The tracking code, such as DX-4821."},
          phoneLast4: {type: "string", maxLength: 4, description: "The last four digits of the phone number on the booking."},
        },
      },
      execute: SiteActions.track,
    };
  }

  /**
   * :param args: The validated code and phone ending.
   * :return: {ok: true, parcel} or {ok: false, reason, field}.
   */
  static track(args) {
    return App.page.track(args);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
