# SRS: Agent Trio (AI Event Planner)

## 1. Idea and user
**One line:** three AI agents draft your event plan, and every objection the Devil's Advocate raises is either
*proven by code* (with the numbers) or clearly labelled as *AI opinion*, so the plan you get is checked, dated to
your event, and ready to hand to your team.

**User:** Riya, a 2nd-year student and the lead organiser of a 1-day college tech fest: 300 guests, ₹50,000, 5
volunteers, 3 weeks to go. Also works for a 40-person workshop or a 15-guest birthday party.

## 2. Problem today
She plans in a group chat and a spreadsheet. Overspending is noticed after vendors are booked, timings clash on the
day, and items (water, extension boards, permissions) are forgotten. A single chatbot drafts a plan fast but its
totals don't add up, its times overlap, and it never says what it is unsure about.

## 3. Requirements (phrase → requirement)
| Brief phrase | R | Requirement |
|---|---|---|
| "enters event type, date, budget, number of guests" | R1 | Form: event type (fest, workshop, birthday, other), date, budget ₹, guests; optional start time, duration, venue indoor/outdoor, team size. Zod-validated in UI and API with specific messages. |
| "Mastermind breaks the task into steps and assigns them" | R2 | Mastermind returns an ordered step list (schedule, budget, checklist, + event-specific steps), each assigned to Workhorse, with the assumptions it made. Shown as a step board. |
| "Workhorse completes each step" | R3 | Workhorse drafts each step's output; the user watches steps complete live. |
| "schedule" | R4 | Timed schedule of segments for the event day. |
| "budget split" | R5 | Category split in ₹ with per-guest cost and a contingency line. |
| "checklist" | R6 | Checklist with a due date per task, owner (volunteer slot) and category. |
| "Devil's Advocate checks for mistakes and risks" | R7 | Two lanes: **Checked by code** (rule id, numbers, pass/fail) and **AI concerns** (labelled opinion, quoted to a plan item). |
| "sends work back to be fixed" | R8 | Failed code checks become fix tickets → Workhorse revises → re-check. Max 2 rounds; then code applies a labelled repair. A visible trail shows each round: what failed, what changed. |
| "practical, checked and ready to use" | R9 | Final plan shows check status per section, exports (.ics checklist deadlines, CSV budget, print view), and survives refresh. |
| "single AI may not catch its own mistakes" | R10 | AI down or invalid output → deterministic template planner + the same code checks, clearly labelled. |

## 4. Unique features (chosen from gap analysis)
| # | Feature | Why it matters | Verified by |
|---|---|---|---|
| U1 | **Proven vs opinion critique**: every Devil's Advocate finding is either a code check with numbers ("₹52,400 > ₹50,000 by ₹2,400") or tagged "AI concern, not verified" | Research: LLM self-critique without an external verifier is unreliable; we make the verifier explicit | domain tests per rule; UI test shows two lanes |
| U2 | **Backward-dated checklist**: due dates computed from the event date using lead times per task; tasks that no longer fit ("permission needs 14 days, you have 9") flagged Risky; .ics export | Turns "forgotten items" into dated, owned tasks; context = date | `it.each` on lead-time scheduler incl. past dates, today, leap year |
| U3 | **Per-guest quantity sheet** (code only): water, food portions, chairs, dustbins, volunteers, first-aid, with the formula shown ("300 × 0.5 L/hr × 6 h = 900 L") | Practical numbers a chatbot guesses; ratios are named constants with a source/why | `it.each` on quantities by guests, duration, outdoor |
| U4 | **Feasibility gate before planning**: if budget per guest is below the floor for the event type, code says so and offers trade-offs (fewer guests to N, or cut to essentials) instead of a fake plan | No fake certainty; honest about impossible inputs | tests on ₹5,000/500 guests |
| U5 | **What-if diff**: change guests/budget/date → re-check and show what changed and why | Context awareness visible in one click | domain diff test |

## 5. Agent design
| Agent | LLM does | Code does (tested, decides) |
|---|---|---|
| Mastermind | Picks steps from an allowed list + adds event-specific segment ideas; states assumptions | Validates step ids, order, caps count; fallback template per event type |
| Workhorse | Drafts schedule segments, budget categories with proposed ₹, checklist items | Normalises times, computes per-guest cost, totals, contingency, due dates, quantities |
| Devil's Advocate | Lists qualitative risks, each tied to a plan item id | Runs named checks: total ≤ budget, contingency ≥ 5%, no time overlaps, fits duration, per-guest floor, lead-time fit, mandatory items per event type (water, first aid, permissions for > 100 guests, rain plan if outdoor in Jun–Sep) |

**Orchestration: LangGraph JS `StateGraph`** (API checked against installed type definitions before coding).
- State: event input, plan steps, schedule, budget split, checklist, issues, revision count, agent trace.
- Nodes (each a small, documented, unit-tested function): `mastermind` → `workhorse` (3 sections in parallel) →
  `devilsAdvocate` (code checks + code repair every round) → `finalize` (one LLM soft-risk review of the final plan).
- Conditional edge after `devilsAdvocate`: issues code cannot repair and revisions < **2** → back to `workhorse` with
  only the failing item ids + rule messages (patch, not redraft); otherwise → `finalize`, which lists any remaining
  issues honestly. Call budget and caching: section 11.
- Each LLM call: versioned prompt module, untrusted-input fence, zod validation, grounding (ids must exist), labelled
  deterministic fallback. No number reaches the user unless code computed or checked it.
- Node events are streamed to the UI (graph stream → NDJSON), so the user watches each agent and every "sent back"
  reason.
- Observability: Langfuse cloud traces each node and revision with prompt id/version, model, latency, tokens and
  verdict, never raw user text. Tracing is optional: missing keys disable it, they never break planning.

## 6. Context-aware behaviour
| Input | Changes |
|---|---|
| Event type | Step list, schedule template, budget weights, mandatory items (fest: permissions, security; birthday: cake, return gifts) |
| Guests | Quantities, per-guest cost, volunteer count, crowd checks at > 100 |
| Budget | Feasibility gate, category ₹, contingency size, trade-offs |
| Date | Due dates, lead-time risks, weekday vs weekend note, monsoon (Jun–Sep) rain plan if outdoor, past date rejected |
| Venue outdoor | Rain/shade + extra water ratio |
| Team size | Task owners balanced across volunteers |

## 7. Screens and flow
1. **Plan form** with 3 one-click examples (300-guest fest ₹50k, 40-person workshop ₹15k, 15-guest birthday ₹8k).
2. **Agents at work**: live step board (Mastermind → Workhorse → Devil's Advocate rounds), cancel button.
3. **Plan**: tabs Schedule / Budget / Checklist / Checks & fixes / Quantities; export; edit inputs → re-plan.
States: empty (examples), loading (live steps, "usually 10–30 s"), infeasible (trade-offs), AI down (labelled template
plan), network/rate-limit error (retry + keep inputs), corrupted storage (ignored, fresh start).

## 8. Data, privacy, security
No accounts. Inputs and the last plan live only in the browser (localStorage, zod-validated; Delete button). Server
is stateless; Gemini keys only in Vercel env; logs hold request id + hashes, no user text. Free-text fields capped and
fenced against prompt injection; rate limit and body limit from the foundation.

## 9. Out of scope
Accounts, collaboration, vendor booking/payments, real vendor prices, maps, multi-day events, guest RSVP, languages
other than English.

## 10. Acceptance criteria
- R1: invalid budget/guests/past date show field-level messages; API rejects with 400 and the same messages.
- R2–R3: step board shows each step with agent and status; ≥ 3 steps for every event type.
- R4: no overlapping segments; all inside the event window (code-tested).
- R5: categories sum exactly to ≤ budget; contingency shown; per-guest ₹ shown.
- R6: every task has a due date ≤ event date and an owner; late tasks flagged.
- R7: each finding shows lane, rule id or AI label, and the plan item it refers to.
- R8: a seeded failing draft (fake transport) produces a ticket, a revision and a passing re-check; round cap holds.
- R9: export files open (ics validates, CSV sums match); refresh keeps the plan; Delete clears it.
- R10: with no key or invalid JSON, a labelled template plan appears and all code checks still pass.
- All: axe clean, keyboard path, 320 px, both themes, zero console errors.

## 11. Cost-optimised Gemini design (binding; overrides any conflicting detail above)
Target: a typical plan in 6 Gemini calls, at most 8 with revisions, ≤ 15 s, every call measured in Langfuse.

| Step | Calls | How |
|---|---|---|
| Feasibility gate, quantities, totals, due dates, all code checks | 0 | deterministic code |
| Mastermind | 1 (0 on cache hit) | picks step ids from an allowed list + short assumptions; ids, not prose |
| Workhorse | 4, in parallel | one call per section (schedule, budget, checklist, shopping ideas), all items in one structured reply; UI streams each section with a preview of its items |
| Devil's Advocate | 0 per round + 1 total | code checks every round; LLM soft-risk review once on the final plan |
| Revision | ≤ 1 per failing section | code repairs first (scale budget lines, shift overlapping slots, add missing mandatory items); only unfixable issues go back as failing item ids + rule message, asking for a patch |
| Hard cap | 8 per request | then finalize with labelled code repair |

**Tokens:** short system prompts; ids, numbers and enums instead of prose; compact zod → JSON schema with enums and
max lengths. maxOutputTokens: Mastermind ~400, schedule ~1400, other Workhorse sections ~800–900, DA review ~400, revision patch ~300.
temperature 0.2, JSON mode with responseJsonSchema, thinking disabled where the installed SDK types allow it. User free
text capped at 800 chars and fenced as untrusted.

**Models:** gemini-*-flash-lite for every agent; retry once on the next model in GEMINI_MODELS only on schema failure
or overload. Key pool rotation across GEMINI_API_KEYS with cooldown on 429.

**Caching:** full-plan cache by hash of normalised inputs (24 h, in-memory LRU, 0 calls on hit). Mastermind cache by
(event type, guest bucket, budget bucket, indoor/outdoor). What-if (U5): guests/budget changes recompute quantities,
budget scaling and checks in code with 0 calls; only event type or date changes re-run agents, affected sections only.

**Guards:** AI_DAILY_CALL_LIMIT per instance, per-IP rate limit on /api/plan, 8 s per attempt, 25 s whole-plan deadline,
then labelled template fallback (R10). docs/EVALUATION_EVIDENCE.md reports measured calls, tokens and seconds per plan
for the 3 demo examples.

**Deployment:** vercel.json `functions."api/index.ts".maxDuration = 60`; NDJSON streaming. No key, quota exhausted or
invalid JSON → template plan + all code checks; optional LLM features never block planning.

## 12. UI/UX direction (binding; premium, not generic)
Personality: "mission control for your event". Calm, confident, editorial; the three agents feel like a real team.
Avoid: purple-gradient hero, chat-bubble UI, generic card grids, emoji confetti, stock "AI sparkle" icons.

**Signature moments**
1. Agent theatre: three lanes (Mastermind, Workhorse, Devil's Advocate) with a live timeline; steps slide in (≤ 280 ms);
   Devil's Advocate stamps "Sent back: catering ₹2,400 over" as a red margin note, then the fix appears as a diff
   (struck-through old → new). The revision trail is the hero.
2. Proven vs opinion: solid "Checked by code" seal with numbers; dashed outline "AI opinion, not verified".
3. Plan as a document: schedule as a vertical timeline (time rail + blocks); budget as a stacked bar summing to 100%
   with hatched contingency; checklist as a countdown ("D-21 Permission letter").
4. What-if sliders (guests, budget): numbers tick (≤ 200 ms), changed rows highlight briefly.
5. Landing: one-line promise + three example events as tactile tickets; inline form, not a wizard.

**System:** CSS-variable tokens, light + dark, contrast-tested; one display font for headings (Latin subset,
preloaded) + system UI body; fluid clamp() type scale. Motion ≤ 300 ms from motion.ts, transform only, never fade text
from 0, off under prefers-reduced-motion, space reserved for streamed content. Radix Tabs/Dialog/Tooltip; lucide icons
with visible text; status = icon + word. Every state designed (empty, streaming "usually 10–15 s", infeasible, AI down,
error with retry and inputs kept). Mobile first: lanes stack at 320 px, sticky summary bar, targets ≥ 44 px.
Accessibility: aria-live agent progress, table/list alternative for timeline and charts, full keyboard path, axe clean
in both themes. Performance: static landing, heavy views lazy-loaded, initial JS within budget.
