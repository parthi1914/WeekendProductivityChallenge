# ProductivityPilot (React + Vite)

An AI-powered work assistant, built for the **AWS Weekend Productivity Challenge**.
Paste tasks, notes, or a message and Amazon Bedrock (Nova Lite) prioritizes,
plans, summarizes, drafts replies, and surfaces productivity insights — with run
history, favorites, and pre-time reminders.

**Stack:** React (Vite) on AWS Amplify Hosting → AWS Lambda (Function URL) → Amazon Bedrock (Nova Lite)

```
  React (Vite) frontend
        │  POST { action, text }
        ▼
  AWS Amplify Hosting  ──►  AWS Lambda (Function URL, Python 3.12)
                                   │  Converse API
                                   ▼
                          Amazon Bedrock — Nova Lite
```

## Features
- Prioritize · Break down a project · Plan my day · Summarize meeting · Draft a reply · Productivity insights
- History / Favorites / Reminders — client-side, persisted in the browser;
  reminders fire a heads-up (toast + browser notification) before a task's time

## Repository layout
```
productivity-pilot/
├── template.yaml               # SAM: Lambda + Function URL + Bedrock IAM
├── amplify.yml                 # Amplify build spec (Vite build)
├── backend/
│   ├── lambda_function.py      # all six AI actions (Bedrock Converse)
│   └── requirements.txt
├── frontend/                   # Vite + React app
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   ├── .env.example            # VITE_API_URL
│   ├── dist/                   # prebuilt bundle (convenience)
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── api.js              # resolves URL + calls the Lambda
│       ├── data.js             # tool definitions
│       ├── utils.js            # storage + time helpers
│       ├── icons.jsx
│       ├── styles.css
│       └── components/
│           ├── Sidebar.jsx
│           ├── ResultBody.jsx
│           └── RemindersView.jsx
└── scripts/
    └── test_handler.py         # local backend test, mocks Bedrock
```

## Run the frontend locally
```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```
Set the backend URL once it's deployed: create `frontend/.env` with
`VITE_API_URL=<your Function URL>` (or use the app's Settings screen at runtime).

## Deploy the backend (SAM)
```bash
sam build
sam deploy --guided     # accept defaults; allow it to create the IAM role
```
Copy the **FunctionUrl** output, then test:
```bash
curl -X POST "<FunctionUrl>" -H "Content-Type: application/json" \
  -d '{"action":"prioritize","text":"Fix login bug\nReply to vendor\nWrite roadmap"}'
```
Prerequisites: AWS account in `us-east-1`; Bedrock console → Model access →
request **Amazon Nova Lite**; SAM CLI + AWS credentials configured.

### Console alternative (no SAM)
Python 3.12 Lambda, paste `backend/lambda_function.py`, handler
`lambda_function.lambda_handler`, timeout 60s, IAM `bedrock:InvokeModel` on Nova
Lite, Function URL (Auth NONE) with CORS (origin `*`, method `POST`, header `content-type`).

## Deploy the frontend (Amplify Hosting)
- **Git:** connect this repo in Amplify; `amplify.yml` runs `npm ci` + `vite build`
  and publishes `frontend/dist`. Set `VITE_API_URL` as an environment variable in
  the Amplify console.
- **Drag-and-drop (fastest):** the repo ships a prebuilt `frontend/dist/`. In the
  Amplify console choose **Deploy without Git** and drag the `frontend/dist` folder.
  Then open the app → **Settings** → paste your Function URL. (Or rebuild after
  setting `.env` to bake the URL in.)

## Test the backend logic locally (no AWS)
```bash
python scripts/test_handler.py
```

## How it maps to the challenge scoring
- **Completeness** — live Amplify link (or repo) + article covering all sections.
- **Relevance & functionality** — a real AI productivity tool; six features work live.
- **AWS service usage** — Amplify, Lambda, and Bedrock, clearly described.

## Production enhancements (article "what's next")
Reminders fire in-browser today. For fire-anytime delivery add **EventBridge
Scheduler + SNS**. Add **DynamoDB** to sync history/favorites across devices,
**Amazon Cognito** for accounts, and **API Gateway** for throttling/usage plans.
