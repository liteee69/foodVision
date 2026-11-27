# What it is

AI Restaurant Operations Manager is a Lithuanian-market MVP that combines synthetic restaurant financial and operational data with real one-table iPhone computer vision to explain performance problems and recommend measurable actions. It is validated at home but keeps camera ingestion, vision processing, operational events, and analytics separable so a restaurant deployment does not require rebuilding the product.

# How it works

Historical Demo generates eight repeatable weeks of POS, staffing, kitchen, bar, review, and table-event data. The owner selects a date, compares seven core metrics and hourly revenue with prior matching weekdays, then opens a recommendation to inspect its evidence, confidence, baseline, action, cost, and estimated impact. Live Shift sends a home camera source through object detection, anonymous tracking, calibrated table zones, and a deterministic state machine into the same canonical event stream; restaurant sources later enter through RTSP/ONVIF, smart-camera metadata, or an edge appliance. Deterministic analytics join camera events with POS and operational facts, while optional VLM review handles only unresolved short clips and an LLM turns already-calculated findings into Lithuanian narratives.

# Tech stack

- Next.js App Router + TypeScript — one codebase for the dashboard, detail view, iPhone camera page, event rules, and demo generator.
- Vercel — supplies the HTTPS origin required for iPhone browser camera access and a simple demo deployment.
- Supabase Postgres — normalized storage for configuration, events, synthetic operations, metrics, insights, and recommendations.
- Supabase Realtime — low-latency event synchronization between the iPhone camera page and Mac dashboard without transmitting video.
- MediaPipe Tasks Vision behind a portable adapter — the simplest Apache-licensed on-device browser runtime for the home MVP; normalized contracts preserve a path to ONNX/OpenVINO/TensorRT on restaurant edge hardware, and the chosen model artifact's distribution terms are recorded separately.
- shadcn/ui preset `b78kTyma9Y` — fixed MVP design contract with standard accessible dashboard primitives and no bespoke visual system.
- Vitest and Playwright — deterministic unit/integration coverage and owner-flow browser verification.

# Key tools

- `getUserMedia` — provides the first home camera source without defining the production transport.
- Visible employee marker — separates staff from guests without faces, biometrics, or custom training data.
- `CameraSource` and `VisionAdapter` — separate frame/event ingestion from inference so iPhone, RTSP/ONVIF, smart-camera metadata, and edge processing can share one operational contract.
- Detection, tracking, and later pose/action recognition — specialized CV owns continuous visual measurement; complex models are added only when labeled restaurant footage proves they are needed.
- Table state machine — debounces detections and produces seated, absent, returned, left, contact, delivery, cleaning, ready, and potential-walkout events.
- Seeded synthetic generator — produces repeatable eight-week Lithuanian restaurant data and known anomalies for demos and tests.
- Deterministic analytics engine — owns metrics, evidence, comparison baselines, confidence, and EUR estimates so an LLM never invents business facts.
- `AmbiguityReviewer` — optional VLM boundary for short uncertain clips; it supplies evidence but never replaces deterministic event validation.
- `NarrativeProvider` — renders Lithuanian recommendations from calculated facts through local templates first and an evaluated LLM later.

# Critical decisions

- The MVP implements all brief capabilities in the product experience, but validates real CV on one household table; multi-table restaurant footage is deferred until a pilot exists.
- The home adapter may infer in the browser for MVP speed, but no downstream component depends on browser detections. Restaurant deployment defaults to existing CCTV/NVR substreams processed by a dedicated edge appliance; compatible smart-camera/NVR metadata can bypass frame inference, and cloud video processing remains optional.
- Camera access requires a secure context, so the demo is deployed over HTTPS rather than depending on a local LAN HTTP address ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)).
- Home UI testing may use the Next.js dev server over the current LAN IPv4; the config discovers non-loopback IPv4 interfaces for `allowedDevOrigins` so iPhone Safari receives client resources and hydrates. This does not replace HTTPS for the later camera page.
- Supabase Realtime carries small event payloads between clients and Postgres persists canonical facts; raw frames and video are never stored ([Supabase Broadcast](https://supabase.com/docs/guides/realtime/broadcast)).
- Supabase browser access uses publishable keys and RLS on exposed tables; secret/service-role credentials stay server-side.
- Supabase migrations explicitly grant read-only Data API access to `anon`/`authenticated`, because new projects no longer auto-expose public tables; RLS limits those reads to the fixed demo restaurant, while an atomic `security invoker` RPC is executable only by the server secret role ([Supabase Data API change](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically)).
- Persisted demo entities use deterministic UUIDs scoped by seed. Replaying a seed performs transactional upserts without duplicates, while a different seed cannot overwrite its visits, orders, shifts, reviews, tickets, or events.
- Ultralytics YOLO is excluded from the initial closed-product stack because its default AGPL terms introduce commercial licensing obligations; the adapter boundary preserves future model choice ([Ultralytics licensing](https://www.ultralytics.com/license)).
- MediaPipe Tasks is the home MVP runtime because it supports live on-device media processing across web and edge targets under Apache-2.0; EfficientDet-Lite0 is loaded from its official URL, while the model artifact's redistribution terms remain a separate pre-commercial check ([MediaPipe](https://github.com/google-ai-edge/mediapipe)).
- Specialized CV plus deterministic rules is the production decision: detection, tracking, zones, and later pose/action recognition handle visual facts continuously. A VLM is optional for ambiguous clips, while the narrative LLM sees only structured metrics and evidence.
- Departure is confirmed automatically from sustained absence plus available visit/POS evidence; the grace period is configurable and accelerated in Demo Speed. A returning anonymous track within the window continues the same visit, and the system must not claim certainty that video cannot support.
- Employee detection uses a visible color marker during the home demo. Restaurant uniform classification or staff-system correlation requires real pilot data.
- Historical and live producers share one append-only operational event contract, preventing the dashboard and analytics from becoming demo-specific.
- Historical pages receive display-ready Lithuanian view models; React components do not recalculate business metrics, preserving one deterministic analytics source of truth.
- Analytics explicitly label facts, correlations, likely causes, and estimates. Recommendations never state unsupported causality.
- Historical comparisons are offered only after three prior matching weekdays exist. The primary anomalous demo day carries four prioritized recommendations; ordinary days may correctly show none rather than fabricated advice.
- VLM and narrative-LLM selection is deferred until labeled restaurant clips and Lithuanian recommendation cases can compare event accuracy, false departures, latency, structured-output reliability, privacy, and cost. Neither external model is required for the deterministic MVP core.
- All internal code and data identifiers are English. All visible product copy uses Lithuanian with `lt-LT`, EUR, and `Europe/Vilnius`.
- The UI uses only the shadcn preset and standard components for MVP speed; advanced branding and motion are post-MVP work.
