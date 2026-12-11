# Dalbit Express

An open agentic website for same-day parcel delivery, built for the
[Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/).

**Live site:** https://piaryyoon-ux.github.io/dalbit-express/

Dalbit Express is a fictional courier in the fictional city of Hanbit. The site does three
things on a normal web page — price a parcel, book a pickup, track a parcel — and every
price comes from code in the browser, never from a language model. Then it does the thing
that makes it an *agentic* website: it publishes its prices as an agent network that any
other agentic website can call, and it can itself ask a shop's agent whether an order is
packed and ready for collection.

## What is in the page

| Section | What it does |
| --- | --- |
| Send a parcel | Pick two areas, a parcel size, a weight and a time window, and get an itemised price. Then book it. |
| Track a parcel | Look up a parcel by tracking code and the last four digits of the phone on the booking. Two demo parcels are published on the page. |
| Prices and rules | Areas and their distance steps, parcel sizes with weight limits, windows with cut-offs and what is left, restricted goods, hours. |
| For agent sites | The network URL, the manifest, and what another site gets when it calls this one. |
| Ask Dalbit Express | The in-page assistant: the same actions, on the visitor's own model key. |

## The agent network

`dalbit_dispatch.network.json` follows the
[Minimum Viable Specification for a Worldwide Agentic Web](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md)
(MVP Profile 0.3), in Neuro SAN HOCON built by the official
`skills/agentify-website` build script.

Two agents:

- **`dalbit_dispatcher`** — the front agent. Prices, books, tracks and answers page
  questions, with the page's four `website_*` tools.
- **`parcel_guard`** — a specialist with one body of knowledge: the courier's restricted
  goods and packing rules. It has no tools, prices nothing and books nothing, so a
  question such as "can I send a sealed birthday cake?" is answered from the rules rather
  than improvised.

### Site actions

| Action | Effect | What it does |
| --- | --- | --- |
| `get_delivery_state` | read | Areas with their step, sizes and limits, windows with what is left and when they close, the price rule, page facts, today's and tomorrow's dates, demo codes, this tab's bookings. |
| `quote_delivery` | read | Itemised price for one parcel: base + area steps + size + window + overweight. Changes nothing. |
| `book_pickup` | irreversible | Books the pickup. The browser asks the visitor to confirm, and the dialog shows parcel, route, window, both addresses, name and phone, and the total, all read from the booking's own read-only check. Refuses a total that changed, a full window, a closed window, a bad phone and a too-heavy parcel. |
| `track_parcel` | read | One parcel, only with the matching code and the last four digits of its phone. |

### What another agentic site gets

The action bridge (`bridge/bridge-actions.js`) shares **`quote_delivery`** with every site
(`callerOrigins: ["*"]`), because a price returns only what the public page shows. Nothing
about a booking, an address, a name or a phone number is shared. A calling site's visitor
still sees a consent card naming the origin and the first 140 characters of the request.

Dalbit Express itself calls **Bandal Market**, a shop on a second agentic website
(https://piaryyoon-ux.github.io/bandal-market/): the front agent can ask it whether a shop
order is packed and ready for collection, so a courier can be sent without a phone call.

## Why this is useful

A courier is a natural *public capability* on an agentic web. Today a shop that wants
delivery has to integrate each carrier's private API; on the open agentic web the shop's
agent asks the courier's published network for a price, with its own visitor's consent and
key, and the price is computed by the courier's own code. The courier pays for no model
call and needs no central registry.

## Run it locally

The site is static: no build step and no server code.

```shell
python3 -m http.server 8080 --directory .
```

or, so the public files also carry the CORS header another site needs:

```shell
node skills/agentify-website/scripts/serve_site.mjs . --port 8080
```

Open http://127.0.0.1:8080/, expand **⚙ AI model settings**, and paste your own provider
key (hosted Otari with `alibaba/qwen3.8-flash` is the default; an OpenAI-compatible
endpoint works too). The page works without a key — the assistant is the only part that
needs one.

## Check and test it

From a clone of [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (the
official repository), with Node.js 22 or newer:

```shell
node skills/agentify-website/scripts/build_network.mjs \
  <this folder>/dalbit_dispatch.hocon --manifest <this folder>/agent-manifest.json --check
node --test "<this folder>/tests/*.test.mjs"
node skills/agentify-website/scripts/check_partner.mjs \
  https://piaryyoon-ux.github.io/dalbit-express/dalbit_dispatch
```

The 21 tests drive the real runtime with a scripted model: hand-worked prices at each
pricing boundary, window cut-offs and capacity, schema refusals, the confirmation dialog
and its refusals, tracking privacy, the page's own forms against the same records, and the
per-call token budget.

## Public files

| File | Purpose |
| --- | --- |
| `agent-manifest.json` | The site's public index of its agent networks and actions. |
| `dalbit_dispatch.network.json` | The resolved, data-only network the browser runs. |
| `agent-mcp.json`, `.well-known/nsdeploy*.json` | Discovery files, written by the build. |
| `bridge/action-bridge.html`, `bridge/bridge-actions.js` | What another agentic website loads to call this network. |

## Limits, said plainly

- The runtime runs for the life of the page; nothing is scheduled or stored server-side.
  Bookings live in the tab and vanish on reload; the tracking codes are demo data.
- `write` actions in this runtime run without a dialog. Dalbit Express has no `write`
  actions: the only change to this site is `book_pickup`, which is `irreversible` and
  always asks first.
- The network file, instructions included, is public by design.
- The visitor's model provider must allow browser (CORS) requests.
- For this demo both Dalbit Express and Bandal Market are hosted on the same GitHub
  origin (`piaryyoon-ux.github.io`, two subpaths). The runtime asks for consent only when
  the peer's origin differs, so a call between them shows no consent card here; on two
  separate domains it does. The call itself, the bridge and the shared reads are the same.

## License

MIT. The browser runtime in `runtime/` is the nsdeploy runtime (Apache-2.0) as shipped in
the official agentify-website skill; see `runtime/LICENSE.txt`.
