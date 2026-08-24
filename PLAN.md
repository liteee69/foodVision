# What it is

AI Restaurant Operations Manager is a Lithuanian-market MVP that combines synthetic restaurant financial and operational data with real one-table iPhone computer vision to explain performance problems and recommend measurable actions. It demonstrates the full product thesis at home before seeking a restaurant pilot.

# How it works

Historical Demo generates eight repeatable weeks of POS, staffing, kitchen, bar, review, and table-event data. Live Shift turns iPhone camera detections into the same canonical event stream. Deterministic analytics compare similar weekdays, identify likely operational factors, estimate financial impact, and produce Lithuanian recommendations through templates or a later AI narrative provider.

# Tech stack

- Next.js App Router + TypeScript — one codebase for the dashboard, detail view, iPhone camera page, event rules, and demo generator.
- Vercel — supplies the HTTPS origin required for iPhone browser camera access and a simple demo deployment.
- Supabase Postgres — normalized storage for configuration, events, synthetic operations, metrics, insights, and recommendations.
- Supabase Realtime — low-latency event synchronization between the iPhone camera page and Mac dashboard without transmitting video.
- TensorFlow.js with a browser-compatible pretrained object detector — simplest replaceable person/object detector for the home proof of concept.
- shadcn/ui preset `b78kTyma9Y` — fixed MVP design contract with standard accessible dashboard primitives and no bespoke visual system.
- Vitest and Playwright — deterministic unit/integration coverage and owner-flow browser verification.

# Key tools

- `getUserMedia` — obtains the iPhone rear-camera stream on the HTTPS camera page.
- Visible employee marker — separates staff from guests without faces, biometrics, or custom training data.
- `VisionAdapter` — keeps the operational event contract independent of the initial browser detector and enables a later edge/Python replacement.
- Table state machine — debounces detections and produces seated, absent, returned, left, contact, delivery, cleaning, ready, and potential-walkout events.
- Seeded synthetic generator — produces repeatable eight-week Lithuanian restaurant data and known anomalies for demos and tests.
- Deterministic analytics engine — owns metrics, evidence, comparison baselines, confidence, and EUR estimates so an LLM never invents business facts.
- `NarrativeProvider` — renders Lithuanian recommendations through local templates first and an evaluated OpenAI model later.

# Critical decisions

- The MVP implements all brief capabilities in the product experience, but validates real CV on one household table; multi-table restaurant footage is deferred until a pilot exists.
- Browser-side iPhone inference is simpler than WebRTC or a Python video server: only stable structured events cross the network, reducing HTTPS, latency, privacy, and infrastructure complexity.
- Camera access requires a secure context, so the demo is deployed over HTTPS rather than depending on a local LAN HTTP address ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)).
- Supabase Realtime carries small event payloads between clients and Postgres persists canonical facts; raw frames and video are never stored ([Supabase Broadcast](https://supabase.com/docs/guides/realtime/broadcast)).
- Supabase browser access uses publishable keys and RLS on exposed tables; secret/service-role credentials stay server-side.
- Ultralytics YOLO is excluded from the initial closed-product stack because its default AGPL terms introduce commercial licensing obligations; the adapter boundary preserves future model choice ([Ultralytics licensing](https://www.ultralytics.com/license)).
- A three-operational-minute absence confirms departure automatically; Demo Speed maps this to 15 real seconds for home testing. Returning within the window continues the same anonymous visit.
- Employee detection uses a visible color marker during the home demo. Restaurant uniform classification or staff-system correlation requires real pilot data.
- Historical and live producers share one append-only operational event contract, preventing the dashboard and analytics from becoming demo-specific.
- Analytics explicitly label facts, correlations, likely causes, and estimates. Recommendations never state unsupported causality.
- OpenAI model selection is deliberately deferred until a small Lithuanian recommendation eval compares quality, latency, and cost. The MVP remains complete through deterministic Lithuanian templates.
- All internal code and data identifiers are English. All visible product copy uses Lithuanian with `lt-LT`, EUR, and `Europe/Vilnius`.
- The UI uses only the shadcn preset and standard components for MVP speed; advanced branding and motion are post-MVP work.
