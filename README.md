# Release Notes Agent

An eve agent that turns a week of Jira tickets, merged PRs and #product messages into
release notes for shop owners (English and Hindi) and a briefing for support and sales.
Nothing reaches customers until a named approver says so.

## How it works

```
Thursday 18:30 IST schedule (or a Slack mention)
  collect_changes   code: read Jira, GitHub, Slack threads; classify
  customer_writer   subagent: sees only announceable items
  internal_briefer  subagent: sees everything
  save_draft        code: guardrails reject unsafe drafts
  brief_teams       support and sales hear first
  Slack thread      Kavya reviews, edits, confirms
  publish_release   approver-only button, then customer webhook
```

**Principle: code decides what may be said; the model decides how to say it.**

## Judgement calls

| Case | Handling |
|---|---|
| BILL-1421, Pro only (stated only in a Slack thread) | Threads are read; announced as "New on the Pro plan" |
| BILL-1433, print button moved | Must appear under "What moved" or the draft is rejected |
| PR #882, 1 paisa rounding | "Also fixed", telling owners who reprint old bills |
| BILL-1440, refactor | Never shown to customers |
| BILL-1398, Hindi beta | Not mentioned to customers; teams told not to promise it |
| PR #890, stock alerts reverted | Teams get "stop promising" guidance immediately |
| Tally CSV, Slack only | Found, held as `needs_confirmation` until an approver confirms |
| Merged, but no live signal | Held back (fails closed) |

## eve features used

| Feature | Why |
|---|---|
| Tools | Reading, classifying and checking are deterministic and tested |
| Subagents | Two audiences; the customer writer is never given blocked items |
| Skills | House style and natural Hindi, loaded only when writing |
| Schedule (handler form) | Runs inside a Slack thread, so it can be replied to |
| Slack channel | Review surface, and a place for "is this live?" |
| Approval with response policy | Only listed approvers can publish or confirm |
| Session state | Approval is tied to the exact draft that was checked |
| Eval | Checks a draft run never publishes |

## Run it

Needs **Node 24+**, pnpm, and [Ollama](https://ollama.com/) for the default local model.

```bash
ollama pull qwen3.5:4b
pnpm install
cp .env.example .env.local   # set ALLOW_LOCAL_APPROVAL=true for local approval testing
pnpm check                   # typecheck + policy tests, no keys needed
pnpm dev                     # then type: Draft this week's release notes
```

The default model is `qwen3.5:4b` served by Ollama at `http://localhost:11434/v1`.
Set `EVE_MODEL` to another installed model tag, or `EVE_MODEL_BASE_URL` to use another
OpenAI-compatible local server. This setup does not use an AI Gateway subscription key.

`DATA_SOURCE=fixtures` (default) uses the problem's test data. With no Slack team channel
or customer webhook, sending is a dry run.

- Fire the schedule locally (needs Slack set up):
  `curl -X POST http://localhost:2000/eve/v1/dev/schedules/thursday-release`
- `pnpm dev` never fires schedules on a timer. Use `pnpm build && pnpm start`, or deploy.
- `pnpm eval` runs the agent eval and needs the local model server running.

### Going live

1. Set `DATA_SOURCE=live` and fill in the Jira, GitHub and Slack variables.
2. Slack app: add the bot scopes listed in `.env.example`; subscribe to `app_mention` and
   `message.im`; set both Event Subscriptions and Interactivity URLs to
   `https://<your-host>/eve/v1/slack`; invite the bot tco the three channels.
3. Replace `agent/lib/policy/availability.json` with your flags and plans (or change
   `loadRegistry()` to call your flag service). Entries there are for the test data.
4. Set `RELEASE_APPROVERS`; keep `ALLOW_LOCAL_APPROVAL=false`.

## Environment variables

`EVE_MODEL`, `EVE_MODEL_BASE_URL`, `EVE_MODEL_API_KEY`, `DATA_SOURCE`, `LOOKBACK_DAYS`, `JIRA_BASE_URL`,
`JIRA_EMAIL`, `JIRA_API_TOKEN`, `JIRA_PROJECT_KEY`, `GITHUB_TOKEN`, `GITHUB_REPO`,
`GITHUB_BASE_BRANCH`, `SLACK_BOT_TOKEN`, `SLACK_SIGNING_SECRET`,
`SLACK_PRODUCT_CHANNEL_ID`, `SLACK_REVIEW_CHANNEL_ID`, `SLACK_TEAMS_CHANNEL_ID`,
`RELEASE_APPROVERS`, `ALLOW_LOCAL_APPROVAL`, `CUSTOMER_WEBHOOK_URL`

## Layout

```
agent/
  agent.ts, instructions.md
  channels/  schedules/  tools/  subagents/
  lib/
    config/    environment and model
    domain/    types, release window
    sources/   jira, github, slack, fixtures, merge
    policy/    availability, classify, guardrails
    release/   render, session state
    delivery/  teams, customers
    auth/      approvers
evals/  tests/
```

## Example conversations

Illustrative, not captured from a run.

**1. Thursday draft**

> **Agent:** What's new: New on the Pro plan, make GST e-invoices in the app...
> Held back: BILL-1398 (beta), BILL-1440 (internal), PR #890 (reverted),
> Tally CSV (Slack only). Is Tally CSV export live for everyone?
>
> **Kavya:** @agent yes, Tally CSV is live for all
> *(approval button; Kavya approves; the notes are redrafted and re-checked)*
>
> **Kavya:** @agent publish
> *(approval button; only a listed approver can press it)*

**2. Support question (DM)**

> **Support:** Did anything change in printing recently?
> **Agent:** Yes. On mobile, Print moved to the ⋮ menu on the invoice (BILL-1433, live for all).

## Known limits

- The word check only knows terms from reverted PR titles and the registry. The approver's
  read of the draft is still the last safeguard, especially for Hindi text.
- Drafts live in the Slack thread's session. A new thread starts a new draft.
- Customer replies to the release note are not handled.
