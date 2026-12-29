(() => {
  const config = window.AERODRIFT_CONFIG || {};
  let currentOrder = null;
  let previousFocus = null;

  const styles = `
    .checkout-overlay{position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:18px;background:rgba(10,4,5,.72);backdrop-filter:blur(14px)}
    .checkout-overlay.open{display:flex}
    .checkout-panel{width:min(100%,520px);max-height:min(92vh,820px);overflow:auto;background:#1a0909;color:#fff;border:1px solid rgba(255,255,255,.16);border-radius:24px;padding:24px;box-shadow:0 24px 90px rgba(0,0,0,.45)}
    .checkout-panel h2{font-size:26px;margin:0 0 8px}
    .checkout-panel p{color:#cdbbbb;margin:0 0 18px;line-height:1.5}
    .checkout-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .checkout-field{display:flex;flex-direction:column;gap:7px;margin:0 0 13px}
    .checkout-field.full{grid-column:1/-1}
    .checkout-field label{font-size:13px;color:#f2dada}
    .checkout-field input,.checkout-field textarea{width:100%;box-sizing:border-box;background:#2a1112;color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:13px;font:inherit;outline:none}
    .checkout-field input:focus,.checkout-field textarea:focus{border-color:#ff5644;box-shadow:0 0 0 3px rgba(255,86,68,.14)}
    .checkout-summary{border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:13px;margin:4px 0 18px;color:#fbe9e7;display:flex;justify-content:space-between;gap:12px}
    .checkout-actions{display:flex;gap:10px}
    .checkout-actions button{flex:1;border:0;border-radius:999px;padding:14px;font:inherit;font-weight:700;cursor:pointer}
    .checkout-submit{background:linear-gradient(110deg,#ff644d,#b51d17);color:#fff}
    .checkout-cancel{background:#321819;color:#fff}
    .checkout-message{min-height:22px;margin:12px 0 0!important;font-size:13px}
    @media(max-width:480px){.checkout-panel{padding:19px}.checkout-grid{grid-template-columns:1fr}}
  `;
  const style = document.createElement("style");
  style.textContent = styles;
  document.head.appendChild(style);

  const overlay = document.createElement("div");
  overlay.className = "checkout-overlay";
  overlay.id = "checkoutOverlay";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `
    <section class="checkout-panel" role="dialog" aria-modal="true" aria-labelledby="checkoutTitle">
      <h2 id="checkoutTitle">Complete your order</h2>
      <p>Enter your delivery details. Your order will be saved securely for confirmation.</p>
      <div class="checkout-summary"><span id="checkoutProduct"></span><strong id="checkoutTotal"></strong></div>
      <form id="checkoutForm">
        <div class="checkout-grid">
          <div class="checkout-field full"><label for="checkoutName">Full name</label><input id="checkoutName" name="name" autocomplete="name" minlength="2" required></div>
          <div class="checkout-field full"><label for="checkoutPhone">Phone number</label><input id="checkoutPhone" name="phone" type="tel" autocomplete="tel" minlength="6" required></div>
          <div class="checkout-field full"><label for="checkoutAddress">Delivery address</label><input id="checkoutAddress" name="address" autocomplete="street-address" minlength="5" required></div>
          <div class="checkout-field full"><label for="checkoutNote">Delivery note (optional)</label><textarea id="checkoutNote" name="note" rows="2" maxlength="500"></textarea></div>
        </div>
        <div class="checkout-actions"><button class="checkout-cancel" type="button" id="checkoutCancel">Cancel</button><button class="checkout-submit" type="submit" id="checkoutSubmit">Place order</button></div>
        <p class="checkout-message" id="checkoutMessage" role="status" aria-live="polite"></p>
      </form>
    </section>`;
  document.body.appendChild(overlay);

  function close() {
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    if (previousFocus) previousFocus.focus();
  }
  function open(detail) {
    currentOrder = detail || null;
    if (!currentOrder || !currentOrder.size) {
      document.getElementById("checkoutMessage").textContent = "Please choose a shoe size before checkout.";
      return;
    }
    previousFocus = document.activeElement;
    document.getElementById("checkoutProduct").textContent =
      `AeroDrift · ${currentOrder.variant} · Size ${currentOrder.size} · Qty ${currentOrder.quantity}`;
    document.getElementById("checkoutTotal").textContent =
      `$${(140 * Number(currentOrder.quantity)).toFixed(2)}`;
    document.getElementById("checkoutMessage").textContent = "";
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    document.getElementById("checkoutName").focus();
  }

  document.addEventListener("aerodrift:checkout", event => open(event.detail));
  document.getElementById("checkoutCancel").addEventListener("click", close);
  overlay.addEventListener("click", event => { if (event.target === overlay) close(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && overlay.classList.contains("open")) close(); });

  document.getElementById("checkoutForm").addEventListener("submit", async event => {
    event.preventDefault();
    const message = document.getElementById("checkoutMessage");
    const button = document.getElementById("checkoutSubmit");
    if (!config.supabaseUrl || !config.supabaseAnonKey) {
      message.textContent = "The secure order service is not connected yet. Configure Supabase to accept live orders.";
      return;
    }
    const form = new FormData(event.currentTarget);
    const payload = {
      customer: {
        name: String(form.get("name") || "").trim(),
        phone: String(form.get("phone") || "").trim(),
        address: String(form.get("address") || "").trim(),
        note: String(form.get("note") || "").trim()
      },
      order: currentOrder
    };
    button.disabled = true;
    button.textContent = "Submitting…";
    message.textContent = "";
    try {
      const response = await fetch(`${config.supabaseUrl.replace(/\/$/, "")}/functions/v1/${config.orderFunction || "create-order"}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": config.supabaseAnonKey,
          "Authorization": `Bearer ${config.supabaseAnonKey}`
        },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "Order could not be submitted.");
      message.textContent = `Order ${result.order.order_number} received. Status: awaiting confirmation.`;
      button.textContent = "Order received";
      button.disabled = true;
    } catch (error) {
      message.textContent = error instanceof Error ? error.message : "Please try again.";
      button.disabled = false;
      button.textContent = "Place order";
    }
  });
})();
