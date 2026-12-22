# Hackathon log

- **Project:** Toolbox Talk
- **Event:** Build Break
- **What it does:** Turns a photo of a job-site hazard into a one-minute safety talk in each worker's language, and signs workers off when they answer two questions about it out loud.
- **Live app:** https://avid-peacock-443.convex.site
- **Repo:** https://github.com/chinesepowered/hack-buildbreak2
- **Frontend:** Convex static hosting
- **Convex deployment:** https://avid-peacock-443.convex.cloud
- **Components:** @convex-dev/rate-limiter, @convex-dev/static-hosting
- **Partner stack:** convex, assemblyai, entire, hedra
- **Convex features:** schema, indexes, realtime queries, mutations, actions, HTTP actions, scheduled functions, crons, file storage
- **Auth:** none
- **AI models:** assemblyai-stt-3-7-realtime-agent; with the visitor's own Hedra key: glm-5.3, deepseek-v4.1-flash-1017-fast, flux-3-image-klein, elevenlabs-v3, hedra-avatar
- **Started:** 2026-12-22T01:19:46Z
- **Last updated:** 2026-12-22T04:23:00Z

## Partner evidence

- **Convex:** the whole backend and the hosting: live board, sign-off, speech passes, signed webhooks, file storage, hourly clean-up (`convex/schema.ts`, `convex/talks.ts`, `convex/crew.ts`, `convex/http.ts`, `convex/crons.ts`, `convex/convex.config.ts`)
- **AssemblyAI:** live speech to text for the supervisor's notes and every worker's answer, with one-minute passes made on the server; text to speech recorded the built-in talks (`convex/speech.ts`, `src/lib/useMic.ts`, `scripts/voices.mjs`)
- **Entire:** build tooling. It records the coding agent's sessions, and the app's rule page shows the checkpoint behind each version of the sign-off rule since version 2 (`.entire/settings.json`, `scripts/rule-history.ts`, `shared/ruleHistory.json`, `src/components/RuleHistory.tsx`)
- **Hedra:** five models write, translate, draw, voice and film a talk. Off by default: it runs only with the visitor's own API key, and without one the site shows a labelled simulation. No paid job has been run yet (`src/hedra/client.ts`, `src/hedra/write.ts`, `src/hedra/film.ts`, `convex/http.ts`, `convex/renders.ts`)

## Log

### 2026-12-22 - 6ca4d58
A supervisor can open a talk, show a code, and watch the crew's answers arrive word by word. Workers
join on their phones without an account, watch Yuzu in their own language, and answer out loud. The
server judges each answer with a fixed rule, not a language model, and keeps their exact words on a
printable record. Speech sessions queue so a whole crew can answer at once. Convex features: schema,
indexes, realtime queries, mutations, actions, scheduled functions, crons
(`convex/crew.ts`, `convex/speech.ts`, `src/pages/Worker.tsx`, `src/pages/Board.tsx`).

### 2026-12-22 - bdff9db
Added the studio, where one photo and a few spoken sentences become a filmed talk through five Hedra
models. The supervisor approves every line, and each translation is translated back so they can check
it. Finished films arrive by signed webhook and go live on their own. It needs the visitor's own Hedra
key; without one the same steps run as a labelled simulation. Convex features: HTTP actions, file
storage, scheduled functions (`src/hedra/`, `src/pages/Studio.tsx`, `convex/http.ts`, `convex/renders.ts`).

### 2026-12-22 - 9431743
Put the site online with Convex static hosting. Rewrote the sign-off rule four times, from version 1 to
version 5: on 80 wrong answers written by a reviewer that never saw it, version 1 signed off 16 and
version 4 signed off one. Added a public page where anyone can try to fool the rule and see each
version's commit and Entire checkpoint. Fixed new talks dropping accepted phrases, which made one refuse
its own right answers (`shared/answerCheck.ts`, `src/pages/Rule.tsx`, `scripts/rule-history.ts`,
`src/hedra/write.ts`).
