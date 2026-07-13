"""
ProductivityPilot - AWS Lambda backend

One Lambda routes six AI features to Amazon Bedrock (Nova Lite) via the
Converse API. Deployed behind a Lambda Function URL (Auth: NONE, CORS on).
The execution role needs bedrock:InvokeModel (see template.yaml).
"""

import json
import os
import boto3
from botocore.config import Config

MODEL_ID = os.environ.get("MODEL_ID", "us.amazon.nova-lite-v1:0")
REGION = os.environ.get("AWS_REGION", "us-east-1")

bedrock = boto3.client(
    "bedrock-runtime",
    region_name=REGION,
    config=Config(read_timeout=60, retries={"max_attempts": 3}),
)

# CORS is handled by the Lambda Function URL config (see template.yaml), so the
# code only sets Content-Type. Emitting Access-Control-* here too would produce
# duplicate headers and browsers reject the response ("Failed to fetch").
CORS_HEADERS = {
    "Content-Type": "application/json",
}

# Each prompt instructs Nova to return ONLY JSON so the UI renders it directly.
SYSTEMS = {
    "prioritize": (
        "You triage tasks. Judge deadline, complexity, business impact, effort. "
        'Return ONLY JSON: {"tasks":[{"task":"...","priority":"High|Medium|Low",'
        '"reason":"...","est_minutes":30}]} Order highest priority first. No markdown.'
    ),
    "breakdown": (
        "You break a big task, project, or goal into concrete, ordered subtasks a "
        "person can start today. Return ONLY JSON: "
        '{"goal":"...","steps":[{"n":1,"step":"...","est_minutes":30}],'
        '"first_step":"the single thing to do first"} 6-9 steps. No markdown.'
    ),
    "plan": (
        "You build an optimized daily schedule (9:00-12:00, 13:00-17:00, lunch break). "
        "Front-load focus work, batch small tasks, add a short note per block. "
        'Return ONLY JSON: {"schedule":[{"start":"9:00","end":"10:00","task":"...",'
        '"note":"..."}]} No markdown.'
    ),
    "summarize": (
        "You summarize meeting notes. Return ONLY JSON: "
        '{"executive_summary":"...","key_points":["..."],"action_items":["..."],'
        '"risks":["..."],"decisions":["..."],"next_steps":["..."]} '
        "Empty arrays where nothing applies. Executive summary under 3 sentences. No markdown."
    ),
    "reply": (
        "You draft reply options to a message. The user pastes the message they "
        "received; the last line may state their intent. Return ONLY JSON: "
        '{"drafts":[{"tone":"Warm","body":"..."},{"tone":"Direct","body":"..."},'
        '{"tone":"Brief","body":"..."}]} Keep each body under 80 words. No markdown.'
    ),
    "insights": (
        "You analyze a workload for productivity problems. Return ONLY JSON: "
        '{"postpone":["..."],"blockers":["..."],"duplicates":["..."],'
        '"missing_dependencies":["..."],"tip":"one actionable sentence"} '
        "Empty arrays where nothing applies. No markdown."
    ),
}


def invoke_model(system_prompt: str, user_text: str, max_tokens: int = 2500) -> str:
    resp = bedrock.converse(
        modelId=MODEL_ID,
        system=[{"text": system_prompt}],
        messages=[{"role": "user", "content": [{"text": user_text}]}],
        inferenceConfig={"maxTokens": max_tokens, "temperature": 0.3},
    )
    return resp["output"]["message"]["content"][0]["text"]


def parse_json(raw: str):
    cleaned = raw.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.split("```")[1]
        if cleaned.startswith("json"):
            cleaned = cleaned[4:]
    return json.loads(cleaned.strip())


def respond(status: int, body: dict):
    return {"statusCode": status, "headers": CORS_HEADERS, "body": json.dumps(body)}


def lambda_handler(event, context):
    method = event.get("requestContext", {}).get("http", {}).get("method", "POST")
    if method == "OPTIONS":
        return respond(200, {"ok": True})

    try:
        body = json.loads(event.get("body") or "{}")
        action = body.get("action")
        text = (body.get("text") or "").strip()

        if not text:
            return respond(400, {"error": "Please provide some text."})
        if action not in SYSTEMS:
            return respond(400, {"error": f"Unknown action: {action}"})

        result = parse_json(invoke_model(SYSTEMS[action], text))
        return respond(200, {"result": result})

    except json.JSONDecodeError:
        return respond(502, {"error": "The model returned unparseable output. Try again."})
    except Exception as exc:  # noqa: BLE001 - surface for a weekend demo
        return respond(500, {"error": str(exc)})
