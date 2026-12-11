// The actions this site shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. Only the names the calling site's bridge manifest lists reach its agents.
//
// This frame has no page, so it imports only the module that holds the prices and rules.
import { priceQuote } from "../js/dalbit-data.js";

/**
 * Shares Dalbit Express's public price list with any agentic website that calls it.
 *
 * A price depends only on what the caller asks for and the clock: areas, parcel size,
 * weight and window are all public on the page. Nothing here reads the page, a visitor's
 * booking or a name, so every site may use it.
 */
class BridgeActions {
  /**
   * Every site on the web: the price list is on the public page.
   */
  static EVERY_SITE = ["*"];

  /**
   * Register the shared read.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.quoteDeliveryAction());
  }

  /**
   * Describe the shared price read.
   *
   * :return: The action definition.
   */
  static quoteDeliveryAction() {
    return {
      // The page's own action has the same name and arguments, so the network's
      // instructions fit both.
      name: "quote_delivery",
      description: "Price one parcel from its pickup area, delivery area, size, weight and time window, using an id from this site's get_delivery_state. Changes nothing. Returns the breakdown and total in won and the delivery promise, or ok false with a reason and the field to fix. It does not book: the visitor books on Dalbit Express's own page.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["pickupZone", "dropoffZone", "size", "weightKg", "window"],
        properties: {
          pickupZone: {type: "string", enum: ["central", "riverside", "hillcrest", "airport"], description: "Pickup area id."},
          dropoffZone: {type: "string", enum: ["central", "riverside", "hillcrest", "airport"], description: "Delivery area id."},
          size: {type: "string", enum: ["envelope", "box", "large"], description: "Parcel size id."},
          weightKg: {type: "number", minimum: 0, maximum: 100, description: "Parcel weight in kilograms."},
          window: {type: "string", enum: ["asap", "evening", "morning"], description: "Time window id."},
        },
      },
      execute: BridgeActions.quote,
    };
  }

  /**
   * :param args: The validated quote arguments.
   * :return: {ok: true, quote} or {ok: false, reason, field}.
   */
  static quote(args) {
    // The frame keeps no bookings, so the window shows its full capacity.
    return priceQuote(args, {now: new Date()});
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
