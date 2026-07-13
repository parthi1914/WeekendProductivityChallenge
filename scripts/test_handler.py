"""
Local test for the Lambda handler. Mocks Amazon Bedrock so it runs with no AWS
credentials and proves routing, JSON parsing, error handling, and CORS preflight.

Run:  python scripts/test_handler.py
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))
import lambda_function as lf  # noqa: E402

FAKE = {
    "prioritize": {"tasks": [{"task": "Fix login bug", "priority": "High", "reason": "Blocks Friday demo", "est_minutes": 90}]},
    "breakdown": {"goal": "Ship dashboard", "steps": [{"n": 1, "step": "Define the metrics", "est_minutes": 60}], "first_step": "Define the metrics"},
    "plan": {"schedule": [{"start": "9:00", "end": "10:00", "task": "Deep work", "note": "High focus"}]},
    "summarize": {"executive_summary": "Launch on track.", "key_points": ["Integration done"], "action_items": ["Start load tests"], "risks": ["No rollback plan"], "decisions": ["Beta to 5%"], "next_steps": ["Tests Monday"]},
    "reply": {"drafts": [{"tone": "Warm", "body": "Thanks for the nudge..."}, {"tone": "Direct", "body": "Sending Wednesday."}, {"tone": "Brief", "body": "By Wed EOD."}]},
    "insights": {"postpone": ["Dentist"], "blockers": ["Staging not up"], "duplicates": ["API docs x2"], "missing_dependencies": ["Legal sign-off"], "tip": "Deploy staging before load tests."},
}


def detect(system_text):
    if "triage tasks" in system_text:
        return "prioritize"
    if "break a big" in system_text:
        return "breakdown"
    if "daily schedule" in system_text:
        return "plan"
    if "summarize meeting" in system_text:
        return "summarize"
    if "reply options" in system_text:
        return "reply"
    return "insights"


class FakeBedrock:
    """Stands in for the boto3 bedrock-runtime client."""
    def converse(self, modelId, system, messages, inferenceConfig):
        action = detect(system[0]["text"])
        return {"output": {"message": {"content": [{"text": json.dumps(FAKE[action])}]}}}


lf.bedrock = FakeBedrock()


def event(action, text="do the thing"):
    return {"requestContext": {"http": {"method": "POST"}}, "body": json.dumps({"action": action, "text": text})}


def main():
    print("Testing all six AI actions:")
    for action in FAKE:
        resp = lf.lambda_handler(event(action), None)
        assert resp["statusCode"] == 200, (action, resp)
        body = json.loads(resp["body"])
        assert "result" in body, (action, body)
        print(f"  {action:11} -> 200 OK  keys={list(body['result'])[:3]}")

    print("Testing error handling:")
    assert lf.lambda_handler(event("prioritize", ""), None)["statusCode"] == 400
    print("  empty text        -> 400")
    assert lf.lambda_handler(event("nonsense"), None)["statusCode"] == 400
    print("  unknown action    -> 400")
    assert lf.lambda_handler({"requestContext": {"http": {"method": "OPTIONS"}}}, None)["statusCode"] == 200
    print("  CORS preflight    -> 200")

    print("\nALL TESTS PASSED")


if __name__ == "__main__":
    main()
