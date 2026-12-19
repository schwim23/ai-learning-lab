(function () {
  window.AI_LAB.registerChapter(7, function (root) {
    let agentStep = 0;
    let mcpEnabled = false;
    let showPlainBot = false;

    const TRACE = [
      { type: "USER", title: "User Goal", detail: "\"Can we afford a $625k house at 6.3% with 20% down based on our family budget sheet?\"" },
      { type: "THINK", title: "1. Reason (Think)", detail: "I shouldn't guess mortgage math or their budget. I have a Mortgage Calculator tool and an MCP Google Sheets connector." },
      { type: "TOOL", title: "2. Act → MortgageCalc Tool", detail: "CALL mortgage_calc({ price: 625000, down_pct: 0.20, rate: 0.063, years: 30 })\n→ RESULT: { P_and_I: $3,094/mo, est_tax_ins: $610/mo, total: $3,704/mo }" },
      { type: "TOOL", title: "3. Act → MCP Sheets Connector", detail: "CALL mcp_sheets.read_range({ sheet: \"Family_Budget\", cell: \"B12\" })\n→ RESULT: { max_housing_budget: \"$3,600/mo\", emergency_fund_ok: true }" },
      { type: "THINK", title: "4. Observe & Compare", detail: "$3,704/mo exceeds their $3,600/mo cap by $104/mo. Let me compute the max price that fits $3,600/mo (~$607k)." },
      { type: "FINAL", title: "5. Verified Answer", detail: "At $625k (6.3%, 20% down), total housing cost is ~$3,704/mo—$104/mo above your $3,600/mo budget cap. Offering ~$605k–$607k keeps you right on target." }
    ];

    root.innerHTML = `
      <div class="chapter-header">
        <div class="chapter-kicker">Chapter 7 · Agents, Tools, Harnesses &amp; MCP</div>
        <h1 class="chapter-title">Giving AI Hands: Agents, Harnesses, Tools &amp; MCP</h1>
        <p class="chapter-hook">
          A chatbot only predicts text. An <strong>Agent</strong> puts the model inside a <strong>Think → Act → Observe</strong> loop with real <strong>Tools</strong>. The <strong>Harness</strong> (like Claude Code vs. a web chatbot) is the runtime wrapped around the model, and <strong>MCP</strong> is the universal USB-C plug connecting it to your apps.
        </p>
      </div>

      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap:12px; margin-bottom:20px;">
        <div class="card" style="padding:14px;">
          <span class="badge badge-bias">1. Model (LLM)</span>
          <p style="font-size:0.85rem; margin:8px 0 0;">The reasoning engine. Reads text and decides what to say or which tool to call next.</p>
        </div>
        <div class="card" style="padding:14px;">
          <span class="badge badge-input">2. Tool / Function</span>
          <p style="font-size:0.85rem; margin:8px 0 0;">A structured capability (Calculator, File Edit, Terminal, Calendar) that returns real facts or performs an action.</p>
        </div>
        <div class="card" style="padding:14px;">
          <span class="badge badge-output">3. Agent (ReAct Loop)</span>
          <p style="font-size:0.85rem; margin:8px 0 0;">Model + Goal + Tools + a loop: <em>Think → Call Tool → Read Result → Repeat</em> until solved.</p>
        </div>
        <div class="card" style="padding:14px;">
          <span class="badge badge-loss">4. Agent Harness</span>
          <p style="font-size:0.85rem; margin:8px 0 0;">The "cockpit" around the model (e.g., <strong>Claude Code</strong> vs. a web chat). It runs the loop, manages files/context, and enforces permissions.</p>
        </div>
        <div class="card" style="padding:14px;">
          <span class="badge badge-weight">5. MCP (Protocol)</span>
          <p style="font-size:0.85rem; margin:8px 0 0;"><strong>"USB-C for AI"</strong> — one open standard so any harness plugs cleanly into Gmail, Drive, Slack, or Sheets.</p>
        </div>
      </div>

      <div class="card" style="margin-bottom:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <h3 style="margin:0;">Same Model, Different Harness: Web Chatbot vs. Claude Code</h3>
          <span class="badge badge-bias">Task: "Build &amp; verify a local home-budget HTML dashboard"</span>
        </div>
        <div class="grid-equal">
          <div style="border:1px solid var(--border); border-radius:10px; padding:12px; background:#f8fafc;">
            <strong style="color:var(--c-input);">💬 Web Chatbot Harness (e.g. claude.ai / chatgpt.com)</strong>
            <ul style="font-size:0.85rem; margin:8px 0 0 18px; padding:0; line-height:1.5;">
              <li><strong>Tools:</strong> Mostly text reply + isolated preview/web search.</li>
              <li><strong>Memory/Context:</strong> Only what you paste into the chat box.</li>
              <li><strong>Loop:</strong> Stops after 1 reply and hands code back to you.</li>
              <li><strong>Result:</strong> You manually copy-paste files, open Chrome, find a bug, and paste the error back in.</li>
            </ul>
          </div>
          <div style="border:1px solid var(--c-output); border-radius:10px; padding:12px; background:var(--c-output-bg);">
            <strong style="color:var(--c-output);">⚡ Local Agent Harness (e.g. Claude Code / CLI)</strong>
            <ul style="font-size:0.85rem; margin:8px 0 0 18px; padding:0; line-height:1.5;">
              <li><strong>Tools:</strong> Read/Write local files, run terminal checks, search codebase, call MCP servers.</li>
              <li><strong>Memory/Context:</strong> Auto-loads project rules (<code>CLAUDE.md</code>) &amp; compacts long history.</li>
              <li><strong>Loop:</strong> Writes code → runs check → fixes its own bug → repeats until verified.</li>
              <li><strong>Guardrails:</strong> Pauses to ask your permission before risky commands.</li>
            </ul>
          </div>
        </div>
      </div>

      <div class="grid-equal">
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <h3 style="margin:0;">Step-Through Agent Loop</h3>
            <button class="btn btn-sm" id="ch7-plain-tog">${showPlainBot ? "Show Agent Loop" : "Compare: Plain Chatbot"}</button>
          </div>

          <div id="ch7-sim-area"></div>
        </div>

        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <h3 style="margin:0;">The MCP "USB-C" Plugboard</h3>
            <button class="btn btn-sm btn-primary" id="ch7-mcp-tog">Enable MCP Standard: OFF</button>
          </div>
          <p style="font-size:0.85rem; color:var(--text-muted); margin-top:0;">
            Without a standard, 3 AI apps × 4 data sources require <strong>12 custom integrations</strong> (the N×M problem). Flip MCP on to see the hub:
          </p>
          <svg id="ch7-mcp-svg" class="plot-svg" viewBox="0 0 500 280"></svg>
          <div id="ch7-mcp-caption" style="font-size:0.85rem; font-weight:600; margin-top:8px;"></div>
        </div>
      </div>
    `;

    function renderAgent() {
      const area = document.getElementById("ch7-sim-area");
      if (showPlainBot) {
        area.innerHTML = `
          <div class="callout callout-challenge" style="margin-top:0;">
            <strong>Plain Chatbot (No Tools, No MCP):</strong>
            <p style="margin:6px 0;">"To see if you can afford a $625k house, multiply your loan amount by the mortgage factor... I cannot access your personal budget spreadsheet, so please check your bank account and use an online calculator!"</p>
            <span style="font-size:0.82rem; color:var(--text-muted);">No live data, no exact calculation, just generic text.</span>
          </div>
        `;
        return;
      }

      const visible = TRACE.slice(0, agentStep + 1);
      area.innerHTML = `
        <div class="btn-group" style="margin-bottom:12px;">
          <button class="btn btn-primary btn-sm" id="ch7-next" ${agentStep >= TRACE.length - 1 ? "disabled" : ""}>Next Step →</button>
          <button class="btn btn-sm" id="ch7-reset">Reset</button>
          <span style="font-size:0.82rem; color:var(--text-muted); align-self:center;">Step ${agentStep + 1} of ${TRACE.length}</span>
        </div>
        <div>
          ${visible.map((s) => {
            const cls = s.type === "USER" ? "badge-input" : s.type === "THINK" ? "badge-bias" : s.type === "TOOL" ? "badge-weight" : "badge-output";
            return `
              <div style="border:1px solid var(--border); border-radius:10px; padding:9px 11px; margin-bottom:8px; font-size:0.84rem;">
                <span class="badge ${cls}">${s.title}</span>
                <div class="mono" style="margin-top:5px; white-space:pre-line; font-size:0.8rem;">${s.detail}</div>
              </div>
            `;
          }).join("")}
        </div>
      `;

      document.getElementById("ch7-next").addEventListener("click", () => {
        if (agentStep < TRACE.length - 1) agentStep++;
        if (agentStep === TRACE.length - 1) window.AI_LAB.markDone(7);
        renderAgent();
      });
      document.getElementById("ch7-reset").addEventListener("click", () => { agentStep = 0; renderAgent(); });
    }

    function renderMcp() {
      const svg = document.getElementById("ch7-mcp-svg");
      const apps = ["Claude", "ChatGPT", "Gemini"];
      const tools = ["Google Sheets", "Gmail", "Calendar", "Local Files"];
      const appY = [65, 140, 215];
      const toolY = [45, 108, 171, 234];

      let lines = "";
      if (!mcpEnabled) {
        appY.forEach((ay) => {
          toolY.forEach((ty) => {
            lines += `<line x1="125" y1="${ay}" x2="365" y2="${ty}" stroke="#dc2626" stroke-width="1.5" opacity="0.45" stroke-dasharray="4 3"/>`;
          });
        });
      } else {
        appY.forEach((ay) => {
          lines += `<line x1="125" y1="${ay}" x2="215" y2="140" stroke="#0d9488" stroke-width="3"/>`;
        });
        toolY.forEach((ty) => {
          lines += `<line x1="285" y1="140" x2="365" y2="${ty}" stroke="#0d9488" stroke-width="3"/>`;
        });
      }

      const appBoxes = apps.map((a, i) => `
        <rect x="20" y="${appY[i] - 18}" width="105" height="36" rx="8" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
        <text x="72" y="${appY[i] + 5}" text-anchor="middle" font-size="12" font-weight="700" fill="#1e3a8a">${a}</text>
      `).join("");

      const toolBoxes = tools.map((t, i) => `
        <rect x="365" y="${toolY[i] - 18}" width="115" height="36" rx="8" fill="#fffbeb" stroke="#d97706" stroke-width="1.5"/>
        <text x="422" y="${toolY[i] + 5}" text-anchor="middle" font-size="12" font-weight="700" fill="#92400e">${t}</text>
      `).join("");

      const hub = mcpEnabled ? `
        <rect x="215" y="108" width="70" height="64" rx="12" fill="#0f172a"/>
        <text x="250" y="137" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">MCP</text>
        <text x="250" y="154" text-anchor="middle" font-size="10" fill="#94a3b8">USB-C Hub</text>
      ` : "";

      svg.innerHTML = lines + appBoxes + toolBoxes + hub;
      document.getElementById("ch7-mcp-tog").textContent = `Enable MCP Standard: ${mcpEnabled ? "ON" : "OFF"}`;
      document.getElementById("ch7-mcp-caption").innerHTML = mcpEnabled
        ? `<span style="color:var(--c-output);">✓ Clean 3 + 4 = 7 standard plugs! Build a Google Sheets MCP server once and every AI app can use it.</span>`
        : `<span style="color:var(--c-loss);">12 fragile custom connectors (3 × 4). Adding 1 new app means building 4 new integrations.</span>`;
    }

    document.getElementById("ch7-plain-tog").addEventListener("click", (e) => {
      showPlainBot = !showPlainBot;
      e.target.textContent = showPlainBot ? "Show Agent Loop" : "Compare: Plain Chatbot";
      renderAgent();
    });
    document.getElementById("ch7-mcp-tog").addEventListener("click", () => {
      mcpEnabled = !mcpEnabled;
      renderMcp();
    });

    renderAgent();
    renderMcp();
  });
})();
