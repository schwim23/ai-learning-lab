(function () {
  window.AI_LAB.registerChapter(6, function (root) {
    let deskLimit = 220;
    let extraTurns = 0;
    let personaKey = "coach";
    let showRaw = false;

    const PERSONAS = {
      coach: {
        name: "Patient Financial Coach",
        system: "You are a warm family financial planner. Explain mortgage trade-offs clearly in plain English with a practical rule of thumb.",
        reply: "A 15-year loan saves you massive total interest because your rate is lower and you pay principal twice as fast—but your monthly payment jumps ~40%. If that payment stays under 28% of gross income, 15-year builds equity fast; otherwise, take a 30-year for flexibility and make extra principal payments when bonuses arrive."
      },
      quant: {
        name: "Wall Street Quant Analyst",
        system: "You are an institutional fixed-income analyst. Be concise, quantitative, and focus on opportunity cost, duration, and after-tax IRR.",
        reply: "• 30Y Fixed: Higher coupon, lower debt-service burden, maximum liquidity & inflation hedge. If mortgage rate < expected after-tax portfolio return, 30Y wins on spread.\n• 15Y Fixed: ~50–75 bps lower rate, forced savings, lower duration risk. Choose 15Y only when marginal risk-free return exceeds equity risk premium."
      },
      exec: {
        name: "3-Bullet Executive Brief",
        system: "Respond in strictly 3 bullets, max 12 words each. Zero fluff.",
        reply: "• 15-year: Lowest total interest, fastest equity, tightest monthly cash flow.\n• 30-year: Lower required payment, higher flexibility, higher lifetime interest.\n• Rule: Pick 30-year if investing the monthly difference beats your loan rate."
      }
    };

    const BASE_CARDS = [
      { role: "SYSTEM", tokens: 35, text: "Always remember the user's max monthly budget is $3,200/mo." },
      { role: "USER",   tokens: 40, text: "We found a $520k home with 20% down." },
      { role: "ASSISTANT", tokens: 45, text: "Got it! At 6.2% on a $416k loan, 30-year P&I is ~$2,548/mo." },
      { role: "USER",   tokens: 38, text: "What about property taxes and insurance?" }
    ];

    const EXTRA_POOL = [
      { role: "ASSISTANT", tokens: 48, text: "Estimating $550/mo for taxes & insurance brings total to $3,098/mo." },
      { role: "USER",   tokens: 42, text: "Could we also afford a $400/mo HOA fee on top?" },
      { role: "ASSISTANT", tokens: 44, text: "Wait—what was your max monthly budget again?" }
    ];

    root.innerHTML = `
      <div class="chapter-header">
        <div class="chapter-kicker">Chapter 6 · Context Windows &amp; Prompt Anatomy</div>
        <h1 class="chapter-title">Context Windows, System Prompts &amp; User Prompts</h1>
        <p class="chapter-hook">
          An LLM is stateless—it has no long-term memory of its own. Every reply is generated solely from what fits on its <strong>Context Window ("Reading Desk")</strong> right now.
        </p>
      </div>

      <div class="grid-equal">
        <div class="card">
          <h3 style="margin-top:0;">1. The Context Window ("Reading Desk")</h3>
          <div class="control-group">
            <div class="control-label">
              <span>Desk Capacity (Token Limit)</span>
              <span id="ch6-cap-v">${deskLimit} tokens</span>
            </div>
            <input type="range" id="ch6-cap" min="110" max="320" step="10" value="${deskLimit}" />
          </div>

          <div class="btn-group" style="margin-bottom:12px;">
            <button class="btn btn-primary btn-sm" id="ch6-add-turn">+ Add Conversation Turn</button>
            <button class="btn btn-sm" id="ch6-reset-desk">Reset</button>
          </div>

          <div id="ch6-desk-cards"></div>
          <div id="ch6-dropped-warn" style="margin-top:10px;"></div>
        </div>

        <div class="card">
          <h3 style="margin-top:0;">2. System Prompt vs. User Prompt</h3>
          <div style="background:var(--c-input-bg); border:1px solid #bfdbfe; padding:10px 12px; border-radius:10px; margin-bottom:12px;">
            <span class="badge badge-input">USER PROMPT (Locked)</span>
            <div style="font-weight:600; margin-top:4px;">"Compare a 15-year vs. 30-year mortgage for our family."</div>
          </div>

          <div style="font-size:0.86rem; font-weight:700; margin-bottom:6px;">Choose a <span style="color:var(--c-bias);">SYSTEM PROMPT</span> (Developer / Rules):</div>
          <div class="btn-group" style="margin-bottom:10px;">
            <button class="btn btn-sm" data-p="coach">Financial Coach</button>
            <button class="btn btn-sm" data-p="quant">Wall St. Quant</button>
            <button class="btn btn-sm" data-p="exec">3-Bullet Exec</button>
          </div>

          <div style="background:var(--c-bias-bg); border:1px solid #ddd6fe; padding:10px 12px; border-radius:10px; margin-bottom:12px;">
            <span class="badge badge-bias">SYSTEM PROMPT</span>
            <div id="ch6-sys-text" style="font-size:0.88rem; margin-top:4px;"></div>
          </div>

          <div style="background:var(--c-output-bg); border:1px solid #99f6e4; padding:12px; border-radius:10px;">
            <span class="badge badge-output">MODEL OUTPUT</span>
            <div id="ch6-out-text" style="font-size:0.9rem; margin-top:6px; white-space:pre-line;"></div>
          </div>

          <label style="display:flex; align-items:center; gap:8px; font-size:0.85rem; font-weight:600; cursor:pointer; margin-top:10px;">
            <input type="checkbox" id="ch6-raw-tog" />
            Show Raw JSON Message Array Sent to Model
          </label>
          <pre id="ch6-raw-box" class="equation-box" style="display:none; font-size:0.78rem;"></pre>
        </div>
      </div>
    `;

    function renderDesk() {
      const all = BASE_CARDS.concat(EXTRA_POOL.slice(0, extraTurns));
      // Keep newest cards that fit within deskLimit
      let used = 0;
      const kept = [];
      const dropped = [];
      for (let i = all.length - 1; i >= 0; i--) {
        if (used + all[i].tokens <= deskLimit) {
          used += all[i].tokens;
          kept.unshift(all[i]);
        } else {
          dropped.unshift(all[i]);
        }
      }

      document.getElementById("ch6-cap-v").textContent = `${used} / ${deskLimit} tokens`;
      document.getElementById("ch6-desk-cards").innerHTML = kept.map((c) => {
        const cls = c.role === "SYSTEM" ? "badge-bias" : c.role === "USER" ? "badge-input" : "badge-output";
        return `
          <div style="border:1px solid var(--border); border-radius:10px; padding:8px 10px; margin-bottom:7px; font-size:0.86rem;">
            <div style="display:flex; justify-content:space-between; margin-bottom:3px;">
              <span class="badge ${cls}">${c.role}</span>
              <span class="mono" style="font-size:0.76rem; color:var(--text-muted);">${c.tokens} tok</span>
            </div>
            <div>${c.text}</div>
          </div>
        `;
      }).join("");

      const warn = document.getElementById("ch6-dropped-warn");
      if (dropped.length > 0) {
        warn.innerHTML = `<div class="callout callout-challenge" style="margin-top:0;"><strong>Pushed off the desk (${dropped.length} card${dropped.length > 1 ? "s" : ""} forgotten!):</strong> "${dropped[0].text}"</div>`;
        window.AI_LAB.markDone(6);
      } else {
        warn.innerHTML = `<div style="font-size:0.82rem; color:var(--text-muted);">Everything fits on the desk. Try adding turns or shrinking Desk Capacity!</div>`;
      }
    }

    function renderPromptLab() {
      const p = PERSONAS[personaKey];
      document.getElementById("ch6-sys-text").textContent = p.system;
      document.getElementById("ch6-out-text").textContent = p.reply;
      root.querySelectorAll("[data-p]").forEach((b) => b.classList.toggle("btn-primary", b.dataset.p === personaKey));

      const rawBox = document.getElementById("ch6-raw-box");
      rawBox.style.display = showRaw ? "block" : "none";
      rawBox.textContent = JSON.stringify([
        { role: "system", content: p.system },
        { role: "user", content: "Compare a 15-year vs. 30-year mortgage for our family." }
      ], null, 2);
    }

    document.getElementById("ch6-cap").addEventListener("input", (e) => { deskLimit = Number(e.target.value); renderDesk(); });
    document.getElementById("ch6-add-turn").addEventListener("click", () => { if (extraTurns < EXTRA_POOL.length) extraTurns++; renderDesk(); });
    document.getElementById("ch6-reset-desk").addEventListener("click", () => { extraTurns = 0; deskLimit = 220; document.getElementById("ch6-cap").value = 220; renderDesk(); });
    root.querySelectorAll("[data-p]").forEach((b) => {
      b.addEventListener("click", () => { personaKey = b.dataset.p; renderPromptLab(); });
    });
    document.getElementById("ch6-raw-tog").addEventListener("change", (e) => { showRaw = e.target.checked; renderPromptLab(); });

    renderDesk();
    renderPromptLab();
  });
})();
