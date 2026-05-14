"""
Zendesk Bulk Messaging Tool
============================
Sends templated messages to customers via Sunshine Conversations API
and auto-solves tickets from a Zendesk View.

Designed to run on Google Colab with credentials stored in Colab Secrets.
Can also run locally with environment variables.

Usage:
  1. Configure SUBDOMAIN, VIEW_ID, and MESSAGE_TEXT below
  2. Set credentials via Colab Secrets or environment variables
  3. Run the script
"""

import os
import time
import requests
from requests.auth import HTTPBasicAuth

# ============================================================
# CONFIGURATION: Update these for your use case
# ============================================================

SUBDOMAIN = "your-subdomain"
VIEW_ID = "your-view-id"
HANDLED_TAG = "bulk"

MESSAGE_TEXT = """Mohon maaf, saat ini mesin vending sedang mengalami kendala dan sudah dalam penanganan tim terkait. Silakan mencoba kembali dalam beberapa hari ke depan. Terima kasih atas pengertiannya."""

# ============================================================
# CREDENTIALS: Loaded from Colab Secrets or environment
# ============================================================

def get_secret(key):
    """Get secret from Google Colab Secrets or environment variable."""
    try:
        from google.colab import userdata
        return userdata.get(key)
    except (ImportError, ModuleNotFoundError):
        return os.environ.get(key)


ZENDESK_EMAIL = get_secret("ZENDESK_EMAIL")
ZENDESK_API_TOKEN = get_secret("ZENDESK_API_TOKEN")
SUNSHINE_APP_ID = get_secret("SUNSHINE_APP_ID")
SUNSHINE_KEY_ID = get_secret("SUNSHINE_KEY_ID")
SUNSHINE_SECRET = get_secret("SUNSHINE_SECRET")

# Validate credentials
missing = [k for k, v in {
    "ZENDESK_EMAIL": ZENDESK_EMAIL,
    "ZENDESK_API_TOKEN": ZENDESK_API_TOKEN,
    "SUNSHINE_APP_ID": SUNSHINE_APP_ID,
    "SUNSHINE_KEY_ID": SUNSHINE_KEY_ID,
    "SUNSHINE_SECRET": SUNSHINE_SECRET,
}.items() if not v]

if missing:
    raise RuntimeError(f"Missing credentials: {missing}")

# ============================================================
# API SETUP
# ============================================================

ZD_AUTH = HTTPBasicAuth(f"{ZENDESK_EMAIL}/token", ZENDESK_API_TOKEN)
SC_AUTH = HTTPBasicAuth(SUNSHINE_KEY_ID, SUNSHINE_SECRET)

ZD_BASE = f"https://{SUBDOMAIN}.zendesk.com/api/v2"
SC_BASE = f"https://{SUBDOMAIN}.zendesk.com/sc/v2/apps/{SUNSHINE_APP_ID}"

SESSION = requests.Session()
SESSION.headers.update({"Content-Type": "application/json"})

# ============================================================
# HELPER FUNCTIONS
# ============================================================


def req_with_retry(method, url, *, auth=None, json=None, label="", max_attempts=5):
    """Make HTTP request with exponential backoff retry on 429/5xx."""
    last = None
    for attempt in range(1, max_attempts + 1):
        r = SESSION.request(method, url, auth=auth, json=json)
        if 200 <= r.status_code < 300:
            return r
        if r.status_code == 429 or 500 <= r.status_code <= 599:
            sleep_s = min(10, 0.6 * (2 ** (attempt - 1)))
            print(f"  [retry] {label} HTTP {r.status_code}, attempt {attempt}/{max_attempts}, sleeping {sleep_s:.1f}s")
            time.sleep(sleep_s)
            last = r
            continue
        raise RuntimeError(f"{label} HTTP {r.status_code}: {r.text}")
    raise RuntimeError(f"{label} failed after {max_attempts} retries. Last: HTTP {last.status_code}")


def list_view_tickets_pages(view_id):
    """Generator that yields pages of tickets from a Zendesk View."""
    url = f"{ZD_BASE}/views/{view_id}/tickets.json"
    while url:
        r = req_with_retry("GET", url, auth=ZD_AUTH, label="view_tickets")
        data = r.json()
        yield data.get("tickets", [])
        url = data.get("next_page")


def get_ticket(ticket_id):
    """Fetch full ticket details by ID."""
    url = f"{ZD_BASE}/tickets/{ticket_id}.json"
    r = req_with_retry("GET", url, auth=ZD_AUTH, label="ticket_get")
    return r.json()["ticket"]


def get_messaging_identity_value(requester_id):
    """Find the messaging identity value for a user (used to locate conversations)."""
    url = f"{ZD_BASE}/users/{requester_id}/identities.json"
    r = req_with_retry("GET", url, auth=ZD_AUTH, label="identities_get")
    identities = r.json().get("identities", [])
    for ident in identities:
        if ident.get("type") == "messaging" and isinstance(ident.get("value"), str) and ident["value"].strip():
            return ident["value"].strip()
    return None


def get_default_conversation_id(messaging_user_id):
    """Get the default conversation ID for a messaging user."""
    url = f"{SC_BASE}/conversations?filter[userId]={requests.utils.quote(messaging_user_id)}"
    r = req_with_retry("GET", url, auth=SC_AUTH, label="sc_list_conversations")
    convs = r.json().get("conversations", [])
    if not convs:
        return None
    default = next((c for c in convs if c.get("isDefault")), convs[0])
    return default.get("id")


def get_conversation_id_for_ticket(ticket):
    """Resolve conversation ID from ticket metadata or user identity fallback."""
    # Try direct from ticket via metadata
    via = ticket.get("via") or {}
    conv = (((via.get("source") or {}).get("to") or {}).get("conversation_id"))
    if isinstance(conv, str) and conv.strip():
        return conv.strip()

    # Fallback: look up user's messaging identity
    requester_id = ticket.get("requester_id")
    if not requester_id:
        return None
    messaging_id = get_messaging_identity_value(requester_id)
    if not messaging_id:
        return None
    return get_default_conversation_id(messaging_id)


def send_text_message(conversation_id, text):
    """Send a text message to a conversation via Sunshine Conversations."""
    url = f"{SC_BASE}/conversations/{conversation_id}/messages"
    payload = {
        "author": {"type": "business"},
        "content": {"type": "text", "text": text}
    }
    req_with_retry("POST", url, auth=SC_AUTH, json=payload, label="sc_send_text")


def solve_and_tag_ticket(ticket_id, tags):
    """Set ticket status to solved and update tags."""
    url = f"{ZD_BASE}/tickets/{ticket_id}.json"
    payload = {"ticket": {"status": "solved", "tags": tags}}
    req_with_retry("PUT", url, auth=ZD_AUTH, json=payload, label="ticket_solve")


# ============================================================
# MAIN EXECUTION
# ============================================================

def main():
    sent = 0
    skipped_handled = 0
    no_conversation = 0
    failed = 0

    print(f"{'='*50}")
    print(f"Zendesk Bulk Messaging Tool")
    print(f"{'='*50}")
    print(f"Subdomain: {SUBDOMAIN}")
    print(f"View ID:   {VIEW_ID}")
    print(f"Tag:       {HANDLED_TAG}")
    print(f"{'='*50}\n")

    for page_idx, tickets in enumerate(list_view_tickets_pages(VIEW_ID), start=1):
        print(f"[page {page_idx}] {len(tickets)} tickets found")

        for t in tickets:
            ticket_id = t["id"]
            try:
                ticket = get_ticket(ticket_id)
                tags = ticket.get("tags") or []

                # Skip already processed tickets
                if HANDLED_TAG in tags:
                    skipped_handled += 1
                    print(f"  [skip] #{ticket_id}, already tagged '{HANDLED_TAG}'")
                    continue

                # Find conversation ID
                conv_id = get_conversation_id_for_ticket(ticket)
                if not conv_id:
                    no_conversation += 1
                    print(f"  [warn] #{ticket_id}, no conversation_id found")
                    continue

                # Send message and solve
                send_text_message(conv_id, MESSAGE_TEXT)
                solve_and_tag_ticket(ticket_id, sorted(set(tags + [HANDLED_TAG])))
                sent += 1
                print(f"  [done] #{ticket_id}, message sent & solved")

                time.sleep(0.5)  # Throttle for rate limit safety

            except Exception as e:
                failed += 1
                print(f"  [error] #{ticket_id}: {e}")

    print(f"\n{'='*50}")
    print(f"RESULTS")
    print(f"{'='*50}")
    print(f"  ✓ Sent:              {sent}")
    print(f"  ⊘ Skipped (tagged):  {skipped_handled}")
    print(f"  ⚠ No conversation:   {no_conversation}")
    print(f"  ✗ Failed:            {failed}")
    print(f"{'='*50}")


if __name__ == "__main__":
    main()
