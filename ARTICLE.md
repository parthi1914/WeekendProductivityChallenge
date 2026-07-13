# Weekend Productivity Challenge: Building ProductivityPilot, An AI Work Assistant Powered by Amazon Bedrock

**Tags:** #productivity #amazon-bedrock #serverless

---

## At a Glance

| | |
| --- | --- |
| **What it is** | A personal AI work assistant that turns messy input into a clear next action |
| **Who it's for** | Anyone juggling tasks, notes, and messages who wants less decision fatigue |
| **AI model** | Amazon Bedrock — Nova Lite (Converse API) |
| **AWS services** | Amplify Hosting · Lambda (Function URL) · Amazon Bedrock · IAM |
| **Cost** | Runs entirely within the AWS Free Tier |
| **Live demo** | https://main.d1355ggiz262g0.amplifyapp.com/ |

---

Let's be honest: most days don't fall apart because we're lazy. They fall apart because of one small, exhausting question we ask ourselves a hundred times a day — *"What should I actually do right now?"* Your tasks are in one place, your meeting notes in another, and that half-read message from your manager is still sitting there judging you. By mid-afternoon, all that deciding has quietly eaten your focus.

For the AWS Builder Space Weekend Challenge, I built a tool to kill that friction. Meet **ProductivityPilot** — a personal AI work assistant that takes the messy text already in your head (tasks, notes, a message) and hands back something you can act on *immediately*: a ranked to-do list, a day plan, a meeting summary, or a ready-to-send reply.

Here's the problem, the architecture, and how I shipped it in a weekend on a fully serverless AWS stack.

## The Problem & The Solution

Generic AI chatbots put all the thinking back on you — you craft the prompt, interpret the wall of text, and reformat the result yourself. ProductivityPilot flips that with a **tool-first** approach. You pick the job, paste your raw text, and hit **Run**. That's it.

Under the hood it's six focused tools, each tuned for one everyday productivity pain point:

| Tool | You paste… | You get back… |
| --- | --- | --- |
| **Prioritize** | A messy task list | Tasks ranked High / Medium / Low, each with a reason and time estimate |
| **Break down** | A big goal or project | 6–9 ordered steps and the single first thing to do |
| **Plan my day** | Your list of tasks | A time-blocked 9-to-5 schedule that front-loads deep work |
| **Summarize meeting** | Raw meeting notes | Executive summary, action items, risks, and decisions |
| **Draft a reply** | A message you received | Three ready-to-send options (Warm / Direct / Brief) |
| **Insights** | Your full workload | Blockers, duplicated effort, and things safe to postpone |

Every result drops into a **History** log, can be starred into **Favorites**, and any schedule can spin off **Reminders** that ping you before a task starts — so the plan actually turns into action.

## See It Working

> *Insert screenshots here before publishing. Recommended captures:*
> 1. *The **Prioritize** tool with a pasted task list and the ranked result cards.*
> 2. *The **Plan my day** time-blocked schedule.*
> 3. *(Optional) A short GIF of typing input and clicking **Run**.*

The screenshot below shows the **Prioritize** tool converting a raw, unordered list into ranked tasks — each with a priority pill, a one-line rationale, and a time estimate. That's the whole "messy input to clear next action" idea in a single view.

*(Screenshot placeholder — replace with an image of the running app.)*

## System Architecture

I only had a weekend, so I needed a stack that deployed instantly, scaled to zero, and cost essentially nothing. I went fully serverless to wipe out infrastructure overhead entirely.

![ProductivityPilot architecture diagram](architecture.svg)

*(The diagram above is provided as `architecture.svg` — upload it directly, or use the editable `architecture.drawio`. If you're reading the raw Markdown, here's the same flow in text:)*

```
Browser (React + Vite)
     ↓ HTTPS
AWS Amplify Hosting  (global CDN)
     ↓ POST { action, text }
AWS Lambda  (Function URL, Python 3.12)
     └── Amazon Bedrock  (Nova Lite, Converse API)
     ⤺   IAM role: bedrock:InvokeModel only
```

### AWS Services & Roles Used

- **AWS Amplify Hosting** — hosts the static React frontend on a global CDN over HTTPS. Deploying was as simple as building the app and shipping the `dist` folder.
- **AWS Lambda + Function URL** — handles all the API logic. Using a Function URL instead of putting API Gateway in front kept the HTTPS setup simple, fast, and 100% serverless.
- **Amazon Bedrock (Nova Lite)** — the AI engine. I picked Nova Lite for its fast, genuinely cheap text generation, which is perfect for short, interactive requests.
- **AWS IAM** — a least-privilege execution role that grants the Lambda exactly one permission: `bedrock:InvokeModel`. Nothing more.

The whole backend is defined as infrastructure-as-code in a single **AWS SAM** `template.yaml`, so the entire stack deploys with one command (`sam deploy`).

## Code & Solution Walkthrough

Building against the clock forces sharp decisions. Here are the three that mattered most.

### 1. One Lambda, six tools, zero dependencies

Instead of a function per feature, I used a single Python Lambda that routes on an `action` field. Each tool is just an entry in a dictionary of system prompts. Because the function only needs `boto3` (already baked into the Lambda runtime), it has **no third-party dependencies** — no build step, no packaging, faster cold starts.

### 2. Prompt engineering instead of parsing code

Every system prompt forces the model to return **only strict JSON** in a defined shape — no prose, no markdown. That single constraint let the frontend render results deterministically and deleted an entire category of brittle text-parsing logic. A tiny tolerant parser strips any stray code-fences, so the pipeline shrugs off minor model quirks.

### 3. A tool-first UI, not a chat window

The React frontend deliberately skips the chat-sidebar pattern. You open the app, pick a tool, paste, and click **Run**. The result appears as cards, a ranked list, or a schedule — optimized for *doing*, not *chatting*.

### The bug that only showed up in the browser

My favorite lesson came from a bug that worked perfectly in `curl` but died in the browser with a vague "Failed to fetch." The culprit: the response carried **two** `Access-Control-Allow-Origin` headers — one from the Lambda Function URL's CORS config and one I'd hard-coded in the function. Browsers reject duplicate CORS headers outright. The fix was to let the Function URL be the single owner of CORS and strip the headers from my code. Lesson learned: when it works in curl but not the browser, go read the CORS headers.

## What I Learned

- **Serverless can be smaller than you think.** A Lambda Function URL made API Gateway unnecessary for a single-endpoint app, and dropping it simplified everything.
- **Prompts can replace code.** Forcing structured JSON output turned the AI into a reliable API and killed my parsing logic.
- **Ruthless scoping is a weekend superpower.** Skipping accounts, databases, and calendar integrations let me ship a polished, working tool before the deadline — and the clean codebase is easy to extend later.
- **Read the headers.** The CORS episode taught me more about browser cross-origin rules than any doc ever did.

## What's Next

The current scope is intentionally lean. A few clear upgrades would take it to a multi-user product:

- **Amazon DynamoDB** to persist History, Favorites, and Reminders server-side and sync across devices.
- **Amazon Cognito** for user accounts and secure, per-user data.
- **Amazon EventBridge Scheduler + Amazon SNS** to deliver reminders even when the browser is closed.
- **Amazon API Gateway** in front of the Lambda if usage plans or throttling become necessary.

## Submission Links & Demo

The project is fully deployed and running on the AWS Free Tier.

- **Live Demo:** https://main.d1355ggiz262g0.amplifyapp.com/
- **Architecture diagram:** `architecture.drawio` (in the project repo)

Built for the AWS Builder Space July Weekend Productivity Challenge.
