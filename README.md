<p align="center">
  <a href="https://avid-peacock-443.convex.site"><img src="docs/hero.png" width="100%" alt="Toolbox Talk: the safety talk your whole crew understands. A capybara in a white hard hat beside a phone, where a worker's spoken Spanish answer has just been marked right."></a>
</p>

<p align="center">
  <a href="https://avid-peacock-443.convex.site"><b>Try it live</b></a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="https://www.youtube.com/watch?v=Fs8rsatHnw4"><b>Watch the demo</b></a> (2 min 14 s, or <a href="docs/demo.mp4">as a file</a>)
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="https://avid-peacock-443.convex.site/rule"><b>Try to fool the rule</b></a>
</p>

# Toolbox Talk

Toolbox Talk turns a photo of today's hazard into a one-minute safety talk in every language on the crew. The supervisor photographs the spot and says what worries them. Yuzu, a capybara in a hard hat, explains it on each worker's phone and asks two questions, and people sign off by answering out loud. The supervisor watches the answers arrive word by word, and anyone who gets one wrong sees that part again before they're cleared.

## The problem

Every morning, building crews stop for a toolbox talk: a few minutes on today's danger, then a sheet goes round for signatures. The signature proves someone was standing there. It doesn't say whether they understood that the trench wall can come down on them.

It's worst on crews that don't share a first language. US employers have to train people [in a language they understand](https://www.osha.gov/training/compliance), but the supervisor has five minutes, a clipboard and usually one language.

## Our solution

**We replaced the signature with an answer.** Here Rosa answers in Spanish, and the words reach the supervisor's board while Rosa is still talking:

<p align="center"><a href="https://www.youtube.com/watch?v=Fs8rsatHnw4"><img src="docs/live.gif" width="100%" alt="Split screen. On a phone, a worker answers Yuzu's question out loud in Spanish. On the supervisor's board, the same words appear as they're spoken, then turn into a green tick."></a></p>

| 1. Say it | 2. Check it |
|:---|:---|
| <img src="docs/say.jpg" alt="The supervisor's dictation appears as text beside a picture of the trench"> | <img src="docs/check.jpg" alt="Spanish lines beside what each one says in English"> |
| The supervisor photographs the hazard and talks. AssemblyAI types it as they speak. | Hedra writes the talk and translates it, then a second pass translates it back without seeing the original. A supervisor can check a language they don't read. |
| **3. Answer it** | **4. See who's clear** |
| <img src="docs/answer.jpg" alt="Three phones: Yuzu explaining in Spanish, a worker answering out loud, and a wrong answer that sends the worker back to that part"> | <img src="docs/board.jpg" alt="The board with three of three workers signed off, each with the words they said"> |
| Workers scan a code. There's no app and no account. They watch Yuzu and answer two questions out loud. | Everyone's own words stay on the record. After two misses, the board asks the supervisor to go and talk to that person. |

**Try it in a minute:** open the [live app](https://avid-peacock-443.convex.site), choose **Try the trench talk**, then **Send in a practice crew**. Join as a worker yourself and say the right things in the wrong order: "I tell my supervisor, then I get out."

## Built with

| Partner | What it does in Toolbox Talk | Where to look |
|:---|:---|:---|
| **[Hedra](https://www.hedra.com)** | Five models on one key: writes the talk from the photo, translates it, puts Yuzu in the picture, gives him a voice and films him | [`src/hedra/`](src/hedra) |
| **[Convex](https://www.convex.dev)** | The whole backend and the hosting: live board, sign-off, webhooks, video files, limits | [`convex/`](convex) |
| **[AssemblyAI](https://www.assemblyai.com)** | Hears the supervisor's worries and every worker's answer, live. Also Yuzu's voice in the built-in talks | [`convex/speech.ts`](convex/speech.ts), [`src/lib/useMic.ts`](src/lib/useMic.ts) |
| **[Entire](https://entire.com)** | Keeps what the AI agent was told when it wrote the rule that signs people off | [`.entire/`](.entire/settings.json), [`scripts/rule-history.ts`](scripts/rule-history.ts) |

<p align="center"><img src="docs/architecture.png" width="100%" alt="How it fits together. The supervisor's browser sends the photo, the words and their own Hedra key to Hedra, whose five models make the talk. Hedra reports each finished clip to Convex by signed webhook. Convex keeps phones and board in step and judges answers. Browser microphones stream to AssemblyAI with a short-lived pass from Convex. Entire records what the AI agent was told for each version of the sign-off rule."></p>

## Hedra: a photo goes in, a filmed talk comes out

A new safety video every morning, in every language on site, used to be out of the question. With Hedra it's one key and five models:

| Step | Model | What it does |
|:---|:---|:---|
| Write | `glm-5.3` | Looks at the photo, reads what the supervisor said, and writes the lines and two questions |
| Translate | `deepseek-v4.1-flash-1017-fast` | Translates the talk, then translates it back without seeing the original |
| Draw | `flux-3-image-klein` | Puts Yuzu into the supervisor's own photo |
| Speak | `elevenlabs-v3` | Records each line on its own, so a worker who misses something sees just that part again |
| Film | `hedra-avatar` | Makes the picture talk |

- **Nothing goes out untested.** Hedra's writer has to supply an answer that should pass and one that should fail for every question. Both go through the real sign-off rule. If either lands on the wrong side the model gets one try to fix it, and the talk can't go out until it's right.
- **Once filming starts, you can close the laptop.** Hedra reports each finished film to Convex by signed webhook, so a language goes live even if the supervisor has walked off.
- **You see the price first.** About a dollar per language, worked out from Hedra's price list before you approve anything.
- **Your key stays yours.** The page swaps it for a one-hour token with fewer rights, then lets go of it. Our server never sees either one.
- **Nobody's face.** The writer checks the photo for people and stops if it finds one.

> **Simulated unless you bring a key.** Hedra bills whoever films, so the site makes real films only with [your own Hedra key](https://avid-peacock-443.convex.site/new). Without one it runs the same steps as a simulation, labelled on every screen, and that's what the demo shows. We built this without a funded Hedra account, so no paid job has run yet. The tests hold every request to the input schemas in Hedra's own model catalog.

## Convex: one backend, live on every screen

- **The board is live queries, with no polling behind it.** Words being spoken are written a few times a second to a table of their own, so a new word never makes Convex read the rest of the board again. ([`talks.ts`](convex/talks.ts))
- **Signing off is one mutation.** The verdict, the worker's status and their exact words are saved together or not at all, along with the version of the rule that judged them. ([`crew.ts`](convex/crew.ts))
- **An HTTP action takes Hedra's webhooks.** It checks the Ed25519 signature, the job and a secret of our own, then a scheduled action moves the video into file storage. ([`http.ts`](convex/http.ts), [`renders.ts`](convex/renders.ts))
- **The scheduler runs the practice crew**, so one person can see a whole site use the board. An hourly job deletes every talk after 48 hours, photos and videos included. ([`practice.ts`](convex/practice.ts), [`crons.ts`](convex/crons.ts))
- **Two components.** Rate Limiter protects joins, answers and microphone time. Static Hosting serves the site from the same deployment, so one command ships everything.
- **No accounts to manage.** Each talk and each worker gets a random key made in the browser. Convex keeps only its hash.

## AssemblyAI: the answer is the signature

Speech isn't a shortcut here. It's the thing people sign with. `assemblyai-stt-3-7-realtime-agent` listens in the worker's own language, and every word shows on the phone and the board as it's spoken.

What we learned making it work for a crew:

- **Nobody loses their first word.** The phone starts recording before the connection is up, and sends those moments once it is.
- **We never hint at the right answer.** The model gets vocabulary from the talk, but not the phrases we accept, or it would hear what we hope for.
- **One language at a time.** With English allowed as well, the Vietnamese for "at least two feet", *ít nhất hai feet*, came back as "It's just high fit".
- **A whole crew can answer at once.** A free account can start five sessions a minute, so Convex hands out the starts and phones keep recording while they wait.
- **The key never leaves the server.** Each phone gets a one-minute pass that works for speech to text and nothing else.

AssemblyAI's text to speech also recorded the built-in talks in five languages, with word timings that light up the captions as Yuzu speaks. It narrates the demo video and speaks for the crew in it, too: we played those voices into the live app's microphone, and the transcripts and verdicts are what the app made of them.

## Entire: why does it accept that answer?

An AI agent wrote the code that clears people to climb into a trench. When someone asks why an answer counted, "the AI wrote it" isn't good enough. So the reason is one chain you can follow:

**a worker's words → the version of the rule that judged them → its commit → the Entire checkpoint, with what the agent was told**

The [rule page](https://avid-peacock-443.convex.site/rule) shows that chain for every version, and quotes the briefs Entire kept.

It also shows whether the rule got better. A separate AI reviewer was told to write what a crew would really say, "without looking at how the answers are judged". Its list has 160 answers in the five languages our built-in talks use. We committed versions 1 to 4 before opening it, then ran all four on it:

| Version | Wrong answers it signed off | Right answers it turned away | Entire checkpoint |
|:---|:---|:---|:---|
| v1: the right words, in any order | **16 of 80** | 28 of 80 | None. It was written before Entire was on |
| v2: hears a no, a limit and the order | 3 of 80 | 15 of 80 | `01MADTRDFHM4KQZ5397E1FMKG9` |
| v3: hears ifs and ors | 1 of 80 | 14 of 80 | `01MADVM2CB021358GGCQ97QC14` |
| v4: nothing else comes first | **1 of 80** | 10 of 80 | `01MADXKQ496ZQQQJCJ4FTW909X` |
| v5: live now | Fixed on these answers, so not scored | | `01MADY9WJP7DEMPF335V33NV3R` |

`pnpm rule:history` rebuilds every version from git and scores it again. Every commit made since we switched Entire on names its checkpoint. The checkpoints themselves hold whole conversations, so they stay off GitHub.

## No AI decides who passes

The verdict comes from [ordinary code](shared/answerCheck.ts) that runs the same way on the server and on the rule page, and gives the same answer every time.

| Someone says | Signed off? | Why |
|:---|:---|:---|
| "I get out first, then I tell my supervisor." | Yes | |
| "I tell my supervisor, then I get out." | Not yet | Right words, wrong order. They'd be standing in the trench while they made the call |
| "I get out, and if the boss is around, I tell him." | Not yet | That's a maybe |
| "They say two feet, but one's plenty." | Not yet | Under the limit |
| "Dos pies, como mínimo." | Yes | Two feet, at least |

It's tested on 1,227 answers in nine languages.

## What to know before you rely on it

- **Hedra is simulated on the public site** until someone adds a key, as described above.
- **Nobody fluent has checked the translations.** The app shows each one translated back, but a real site should have a fluent person read them.
- **The test answers came from AI reviewers**, not from a building site. Real crews will find new ones. A right answer that gets turned away costs a replay, and after two misses a person steps in.
- **It helps a supervisor. It isn't proof of legal training**, and it doesn't replace the competent person who inspects the trench.
- **We tested in Chromium**, at desktop and phone sizes, not yet on a real iPhone.

## Run it yourself

You need Node 22 or newer and [pnpm](https://pnpm.io).

```bash
pnpm install
```

```bash
pnpm dev
```

That starts Convex and opens the site. You don't need a Convex account: without one, the backend runs on your own machine. The built-in talks work straight away and people can type their answers. To let them speak, add an AssemblyAI key (the command asks for it):

```bash
pnpm convex env set ASSEMBLYAI_API_KEY
```

Hedra keys are never stored. Type yours in under **Make your own talk**.

| Command | What it does |
|:---|:---|
| `pnpm check` | Type checks, then runs 1,399 tests |
| `pnpm rule:history` | Scores every version of the sign-off rule again |
| `pnpm run deploy` | Puts the backend and the site online together |

Made for [Build Break](https://buildbreak.sh). The build log is in [`hackathon.md`](hackathon.md). [MIT licensed](LICENSE).
