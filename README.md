# 📨 Zendesk Bulk Messaging Tool

> Automated Bulk Reply & Auto-Solve for Zendesk Messaging Tickets. A Python script that sends templated messages to customers via Sunshine Conversations API and auto-solves tickets from a Zendesk View.

![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![Zendesk](https://img.shields.io/badge/Zendesk%20API-03363D?style=flat-square&logo=zendesk&logoColor=white)
![Sunshine Conversations](https://img.shields.io/badge/Sunshine%20Conversations-FF6C37?style=flat-square&logo=zendesk&logoColor=white)
![Google Colab](https://img.shields.io/badge/Google%20Colab-F9AB00?style=flat-square&logo=googlecolab&logoColor=white)

---

## 🔍 Overview

This tool automates bulk customer communication during service disruptions by:

1. **Fetching tickets from a Zendesk View**: Pulls all tickets matching specific criteria (e.g., "Vending Machine Issues")
2. **Sending templated messages**: Delivers a pre-written response to each customer via Sunshine Conversations (Zendesk Messaging)
3. **Auto-solving & tagging**: Marks tickets as solved and adds a `bulk` tag to prevent duplicate processing

**Problem solved:** During mass incidents (e.g., vending machine outages affecting hundreds of users), manually replying to each ticket would take hours. This tool handles 100+ tickets in minutes with consistent messaging.

---

## ⚡ Key Features

| Feature | Description |
|---|---|
| **View-Based Targeting** | Processes only tickets from a specific Zendesk View. Precise targeting without affecting other queues |
| **Sunshine Conversations API** | Sends messages directly to customers' messaging channels (WhatsApp, Web Widget, etc.) |
| **Idempotent Processing** | Tags processed tickets with `bulk` to prevent duplicate sends on re-runs |
| **Retry with Backoff** | Handles rate limits (429) and server errors (5xx) with exponential backoff |
| **Conversation Discovery** | Resolves conversation IDs via ticket metadata or user identity fallback |
| **Progress Reporting** | Real-time console output with final summary (sent, skipped, failed counts) |

---

## 🏗️ Architecture

```
┌──────────────────┐      ┌─────────────────────┐      ┌──────────────────┐
│                  │      │                     │      │                  │
│  Zendesk View    │─────>│   Python Script     │─────>│  Sunshine Conv.  │
│  (Ticket Source) │      │   (Google Colab)    │      │  (Message Send)  │
│                  │      │                     │      │                  │
└──────────────────┘      └─────────────────────┘      └──────────────────┘
       │                          │                           │
   Fetch tickets            Process each ticket          Send message to
   from View ID             - Check tag                  customer's channel
                            - Find conversation          (WhatsApp/Widget)
                            - Send + Solve + Tag
```

---

## 🚀 Live Demo

👉 **[View the Interactive Demo](https://ilhamsugoi.github.io/zendesk-bulk-messaging/)**

The demo uses **mock data** to simulate the bulk messaging flow without requiring any API credentials. You can:
- Click **"Run Bulk Send"** to simulate the entire process
- Watch real-time progress as tickets are processed one by one
- See the final summary report with sent/skipped/failed counts
- Preview the message template that gets delivered

---

## 🛠️ How to Run (With Your Own Zendesk)

### Prerequisites
- A Zendesk account with Messaging enabled
- Sunshine Conversations API credentials (App ID, Key ID, Secret)
- A Zendesk View containing the target tickets
- Google Colab (or any Python 3.7+ environment)

### Setup Steps

1. **Open Google Colab** at [colab.research.google.com](https://colab.research.google.com)

2. **Add your secrets**: Go to 🔑 Secrets panel and add:
   ```
   ZENDESK_EMAIL        → your-email@company.com
   ZENDESK_API_TOKEN    → your-zendesk-api-token
   SUNSHINE_APP_ID      → your-sunshine-app-id
   SUNSHINE_KEY_ID      → your-sunshine-key-id
   SUNSHINE_SECRET      → your-sunshine-secret
   ```

3. **Configure the script**: Update these variables:
   ```python
   SUBDOMAIN = "your-subdomain"
   VIEW_ID = "your-view-id"
   MESSAGE_TEXT = """Your bulk message template here."""
   ```

4. **Run the script**: Execute the cell and monitor progress in real-time

---

## 📁 Project Structure

```
zendesk-bulk-messaging/
├── index.html              # Interactive portfolio demo page
├── style.css               # Dashboard styling (light/dark theme)
├── script.js               # Mock data & demo simulation logic
├── bulk_messaging.py       # ⭐ The actual Python script
└── README.md               # This file
```

---

## 📸 Sample Output

```
Start bulk send from view 56814680654745 on subdomain grivy

[page 1] tickets=25
[skip] ticket 12001: already tagged bulk
[skip] ticket 12002: already tagged bulk
[warn] ticket 12003: no conversation_id
ticket 12004: ✓ sent & solved
ticket 12005: ✓ sent & solved
ticket 12006: ✓ sent & solved
...

=== DONE ===
sent: 18
skipped_handled: 4
no_conversation_id: 2
failed: 1
```

---

## ⚠️ Safety Notes

- Always test with a **small View** first before running on large ticket sets
- The `HANDLED_TAG` prevents duplicate sends. Never remove it from processed tickets
- Built-in 0.5s throttle between tickets to respect API rate limits
- Retry logic handles temporary failures gracefully

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
