// ============================================================
// MOCK DATA: Simulates Zendesk View tickets for demo
// ============================================================

const MOCK_TICKETS = [
  { id: 91201, subject: "Payment failed but money deducted", requester: "Sarah Johnson", tags: ["payment_issue", "debit_failed"], channel: "WhatsApp", ageHours: 3.2, result: "pending" },
  { id: 91202, subject: "Cannot complete checkout, timeout error", requester: "Michael Chen", tags: ["payment_issue", "timeout"], channel: "WhatsApp", ageHours: 8.6, result: "pending" },
  { id: 91203, subject: "Double charged on my credit card", requester: "Emma Wilson", tags: ["payment_issue", "double_charge"], channel: "WhatsApp", ageHours: 25.4, result: "pending" },
  { id: 91204, subject: "Payment gateway showing 502 error", requester: "David Kim", tags: ["payment_issue", "gateway_error"], channel: "WhatsApp", ageHours: 47.8, result: "pending" },
  { id: 91205, subject: "Transaction stuck in processing", requester: "Lisa Nguyen", tags: ["payment_issue", "stuck_processing"], channel: "Web Widget", ageHours: 1.4, result: "pending" },
  { id: 91206, subject: "Refund not received after failed payment", requester: "James Brown", tags: ["payment_issue", "refund_pending"], channel: "WhatsApp", ageHours: 12.1, result: "pending" },
  { id: 91207, subject: "Card declined but balance is sufficient", requester: "Anna Martinez", tags: ["payment_issue", "card_declined", "bulk_resolved"], channel: "WhatsApp", ageHours: 5.5, result: "pending" },
  { id: 91208, subject: "Payment confirmation email not received", requester: "Robert Taylor", tags: ["payment_issue", "no_confirmation"], channel: "Instagram", ageHours: 2.3, result: "pending" },
  { id: 91209, subject: "Apple Pay not working at checkout", requester: "Jessica Lee", tags: ["payment_issue", "apple_pay"], channel: "WhatsApp", ageHours: 6.0, result: "pending" },
  { id: 91210, subject: "Order placed but payment shows failed", requester: "Kevin Patel", tags: ["payment_issue", "order_mismatch"], channel: "WhatsApp", ageHours: 18.3, result: "pending" },
  { id: 91211, subject: "Cannot add new payment method", requester: "Rachel Adams", tags: ["payment_issue", "add_card_error"], channel: "WhatsApp", ageHours: 30.1, result: "pending" },
  { id: 91212, subject: "Subscription renewal payment failed", requester: "Thomas Wright", tags: ["payment_issue", "subscription", "bulk_resolved"], channel: "WhatsApp", ageHours: 4.2, result: "pending" },
  { id: 91213, subject: "PayPal integration broken", requester: "Olivia Garcia", tags: ["payment_issue", "paypal_error"], channel: "WhatsApp", ageHours: 2.8, result: "pending" },
  { id: 91214, subject: "Promo code applied but full amount charged", requester: "Daniel Hernandez", tags: ["payment_issue", "promo_error"], channel: "WhatsApp", ageHours: 14.5, result: "pending" },
  { id: 91215, subject: "Payment page keeps refreshing", requester: "Sophie Clark", tags: ["payment_issue", "page_loop"], channel: "WhatsApp", ageHours: 22.0, result: "pending" },
];

const HANDLED_TAG = "bulk_resolved";

// ============================================================
// SIMULATION STATE
// ============================================================

let isRunning = false;
let results = { sent: 0, skipped: 0, noConv: 0, failed: 0 };

// ============================================================
// UTILITY FUNCTIONS
// ============================================================

function animateValue(el, start, end, duration) {
  const range = end - start;
  const startTime = performance.now();
  function step(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(start + range * eased);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function addConsoleLine(text, type = "info") {
  const output = document.getElementById("consoleOutput");
  const line = document.createElement("div");
  line.className = `console-line console-line--${type}`;
  line.textContent = text;
  output.appendChild(line);
  output.scrollTop = output.scrollHeight;
}

function clearConsole() {
  document.getElementById("consoleOutput").innerHTML = "";
}

function updateTicketResult(ticketId, result) {
  const row = document.querySelector(`[data-ticket-id="${ticketId}"]`);
  if (!row) return;
  const resultCell = row.querySelector(".result-cell");
  if (!resultCell) return;

  const labels = {
    sent: "✓ Sent",
    skipped: "Skipped",
    failed: "Failed",
    "no-conv": "No Conv"
  };

  resultCell.innerHTML = `<span class="result-badge result-badge--${result}">${labels[result]}</span>`;
}

// ============================================================
// MAIN SIMULATION
// ============================================================

async function runBulkSend() {
  if (isRunning) return;
  isRunning = true;

  const btn = document.getElementById("btnBulkSend");
  btn.disabled = true;
  btn.innerHTML = '<span class="btn__icon">⏳</span> Processing...';

  // Reset
  results = { sent: 0, skipped: 0, noConv: 0, failed: 0 };
  clearConsole();
  resetTicketResults();

  // Show total
  const totalEl = document.getElementById("totalCount");
  animateValue(totalEl, 0, MOCK_TICKETS.length, 600);
  document.getElementById("cardTotal").classList.add("active");

  addConsoleLine("==================================================", "header");
  addConsoleLine("Zendesk Bulk Messaging Tool", "header");
  addConsoleLine("==================================================", "header");
  addConsoleLine(`Subdomain: acme-support`, "info");
  addConsoleLine(`View ID:   39201847562881`, "info");
  addConsoleLine(`Tag:       ${HANDLED_TAG}`, "info");
  addConsoleLine(`Rule: send free-form only when last inbound ≤ 24h`, "info");
  addConsoleLine("==================================================", "header");
  addConsoleLine("", "info");

  await sleep(800);

  addConsoleLine(`[page 1] ${MOCK_TICKETS.length} tickets found`, "info");
  addConsoleLine("", "info");

  document.getElementById("consoleBadge").textContent = "Running...";
  document.getElementById("consoleBadge").style.color = "var(--green)";

  // Process each ticket
  for (let i = 0; i < MOCK_TICKETS.length; i++) {
    const ticket = MOCK_TICKETS[i];
    await sleep(400 + Math.random() * 300);

    // Determine outcome based on decision logic
    if (ticket.tags.includes(HANDLED_TAG)) {
      // Already tagged, skip
      results.skipped++;
      addConsoleLine(`  [skip] #${ticket.id} already tagged '${HANDLED_TAG}'`, "warning");
      updateTicketResult(ticket.id, "skipped");
      ticket.result = "skipped";
    } else if (ticket.channel && ticket.channel !== "WhatsApp") {
      // Not WhatsApp, skip (channel agnostic sends anyway, but log it)
      results.sent++;
      addConsoleLine(`  [done] #${ticket.id} ${ticket.channel} channel, message sent & solved`, "success");
      updateTicketResult(ticket.id, "sent");
      ticket.result = "sent";
    } else if (ticket.ageHours && ticket.ageHours > 24) {
      // Outside 24h window, needs template
      results.noConv++;
      addConsoleLine(`  [hold] #${ticket.id} outside 24h window (${ticket.ageHours.toFixed(1)}h), template needed`, "warning");
      updateTicketResult(ticket.id, "no-conv");
      ticket.result = "no-conv";
    } else {
      // Inside 24h window, send free-form
      results.sent++;
      addConsoleLine(`  [done] #${ticket.id} WhatsApp ${ticket.ageHours ? ticket.ageHours.toFixed(1) + 'h' : ''}, free-form reply sent & solved`, "success");
      updateTicketResult(ticket.id, "sent");
      ticket.result = "sent";
    }

    // Update stat cards progressively
    updateStatCards();
  }

  // Final summary
  await sleep(600);
  addConsoleLine("", "info");
  addConsoleLine("==================================================", "header");
  addConsoleLine("RESULTS", "header");
  addConsoleLine("==================================================", "header");
  addConsoleLine(`  ✓ Sent:              ${results.sent}`, "result");
  addConsoleLine(`  ⊘ Skipped (tagged):  ${results.skipped}`, "result");
  addConsoleLine(`  ⚠ No conversation:   ${results.noConv}`, "result");
  addConsoleLine(`  ✗ Failed:            ${results.failed}`, "result");
  addConsoleLine("==================================================", "header");

  document.getElementById("consoleBadge").textContent = "Complete";

  btn.disabled = false;
  btn.innerHTML = '<span class="btn__icon">📨</span> Run Bulk Send';
  isRunning = false;
}

function updateStatCards() {
  document.getElementById("sentCount").textContent = results.sent;
  document.getElementById("skippedCount").textContent = results.skipped + results.noConv;
  document.getElementById("failedCount").textContent = results.failed;

  document.getElementById("cardSent").classList.add("active");
  document.getElementById("cardSkipped").classList.add("active");
  if (results.failed > 0) {
    document.getElementById("cardFailed").classList.add("active");
  }
}

// ============================================================
// RESET
// ============================================================

function resetDemo() {
  if (isRunning) return;

  // Reset stats
  document.getElementById("totalCount").textContent = "0";
  document.getElementById("sentCount").textContent = "0";
  document.getElementById("skippedCount").textContent = "0";
  document.getElementById("failedCount").textContent = "0";

  // Remove active states
  document.querySelectorAll(".stat-card").forEach(c => c.classList.remove("active"));

  // Reset console
  clearConsole();
  addConsoleLine("Waiting for bulk send to start...", "info");
  document.getElementById("consoleBadge").textContent = "Idle";
  document.getElementById("consoleBadge").style.color = "";

  // Reset ticket results
  MOCK_TICKETS.forEach(t => t.result = "pending");
  renderTicketTable();
}

function resetTicketResults() {
  MOCK_TICKETS.forEach(t => t.result = "pending");
  renderTicketTable();
}

// ============================================================
// RENDER TICKET TABLE
// ============================================================

function renderTicketTable() {
  const tbody = document.getElementById("ticketTableBody");
  tbody.innerHTML = MOCK_TICKETS.map(t => {
    const tagsHtml = t.tags.map(tag => `<span class="tag-chip">${tag}</span>`).join(" ");
    const resultLabel = {
      pending: "Pending",
      sent: "✓ Sent",
      skipped: "Skipped",
      failed: "Failed",
      "no-conv": "Template"
    };
    const resultClass = t.result || "pending";

    return `
      <tr data-ticket-id="${t.id}">
        <td><strong>#${t.id}</strong></td>
        <td>${t.subject}</td>
        <td>${t.requester}</td>
        <td><span class="result-badge result-badge--pending">Open</span></td>
        <td>${tagsHtml}</td>
        <td class="result-cell"><span class="result-badge result-badge--${resultClass}">${resultLabel[resultClass]}</span></td>
      </tr>
    `;
  }).join("");

  document.getElementById("tableBadge").textContent = `${MOCK_TICKETS.length} tickets`;
}

// ============================================================
// INIT
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
  renderTicketTable();
});
