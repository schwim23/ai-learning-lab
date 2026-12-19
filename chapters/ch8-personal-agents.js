(function () {
  window.AI_LAB.registerChapter(8, function (root) {
    let selectedId = "morning";
    let harness = "Scheduled / Workflow Harness";
    let trigger = "Daily at 7:00 AM";
    let safety = "Draft & Ask First";

    const RECIPES = {
      morning: {
        tab: "☀️ Morning Brief",
        context: "Home & Work",
        bestHarness: "Scheduled / Workflow Harness (or Chat + MCP)",
        tools: ["Google Calendar", "Weather", "Gmail (Unread)", "Market / Macro Feed"],
        previewTitle: "Tuesday Morning Brief · 7:00 AM",
        previewHtml: `
          <div style="font-size:0.86rem; line-height:1.5;">
            <div><strong>Weather:</strong> 64°F, rain starts at 3:30 PM (pack umbrella for pickup).</div>
            <div style="margin-top:6px;"><strong>Today's Schedule (3 items):</strong>
              <ul style="margin:4px 0 0 18px; padding:0;">
                <li>9:30 AM — Q4 Budget Review (15m prep brief attached)</li>
                <li>12:15 PM — Open lunch window</li>
                <li>4:30 PM — Kids' soccer (check rain alert)</li>
              </ul>
            </div>
            <div style="margin-top:6px;"><strong>Actionable Inbox (2):</strong> Lender sent updated 6.1% rate lock quote (expires 5 PM); Sarah asked to confirm Friday dinner.</div>
            <div style="margin-top:6px; color:var(--c-output);"><strong>Top Priority:</strong> Reply to lender rate-lock email before noon.</div>
          </div>
        `,
        prompt: "Every morning at 7 AM, check my Calendar, Weather, and unread emails from the past 18 hours. Output a 4-section Morning Brief: (1) Weather & commute/kid-logistics alert, (2) Today's meetings with any conflicts, (3) Top 3 emails needing a reply today, (4) One suggested #1 priority. Draft replies for my approval—never send automatically."
      },
      dashboard: {
        tab: "📊 Make Me a Dashboard",
        context: "Work & Home",
        bestHarness: "Local Agent Harness (Claude Code / Desktop)",
        tools: ["Google Sheets / CSV", "Bank / Expense Notes", "Project Tracker"],
        previewTitle: "Monthly Home & Savings Dashboard",
        previewHtml: `
          <div class="kpi-row" style="margin-top:4px;">
            <div class="kpi"><div class="kpi-label">Savings Rate</div><div class="kpi-val" style="color:var(--c-output);">24.5%</div></div>
            <div class="kpi"><div class="kpi-label">Dining vs Cap</div><div class="kpi-val" style="color:var(--c-loss);">+$140 over</div></div>
            <div class="kpi"><div class="kpi-label">House Fund</div><div class="kpi-val" style="color:var(--c-input);">$84,200</div></div>
          </div>
          <div style="font-size:0.84rem;">
            <strong>Top Variance Drivers:</strong> Travel (+$220) and Dining (+$140) offset by Utilities (-$65).<br/>
            <strong>Suggested Action:</strong> Move $400 surplus checking balance to high-yield house fund.
          </div>
        `,
        prompt: "Act as a financial & operations analyst. Take these raw messy notes / CSV expenses and build a clean 1-screen HTML dashboard with: (1) 3 top KPI cards, (2) Budget vs. Actual variance table, (3) Top 3 anomalies, and (4) 2 concrete recommendations."
      },
      homebuy: {
        tab: "🏡 Home Listing Analyzer",
        context: "Home",
        bestHarness: "Chat Project / Local Harness + Sheets MCP",
        tools: ["Listing URL / PDF", "Mortgage Calculator", "Family Budget Sheet"],
        previewTitle: "412 Oak St — Fit Check",
        previewHtml: `
          <div style="font-size:0.85rem; line-height:1.5;">
            <div><strong>List Price:</strong> $595,000 (2,250 sq ft · $264/sq ft vs neighborhood avg $278/sq ft)</div>
            <div><strong>Est. Monthly (6.2%, 20% down):</strong> $3,510/mo <span class="badge badge-output">Within $3,600 cap</span></div>
            <div style="margin-top:5px;"><strong>Watch-outs found in disclosure:</strong> Roof is 16 years old (budget ~$14k replacement within 3–5 yrs).</div>
          </div>
        `,
        prompt: "Compare this home listing against our Family Budget Sheet ($3,600/mo max PITI, 20% down) and neighborhood comps. Calculate total monthly cost at current rates, flag any hidden CapEx risks in the disclosure (roof, HVAC, HOA), and summarize in 5 bullets."
      },
      meeting: {
        tab: "💼 Meeting Prep Agent",
        context: "Work",
        bestHarness: "Scheduled / Calendar-Triggered Harness",
        tools: ["Calendar Invite", "Past Meeting Notes", "Email Thread"],
        previewTitle: "Prep Brief: Vendor Renewal Call (10:00 AM)",
        previewHtml: `
          <div style="font-size:0.85rem; line-height:1.5;">
            <div><strong>Last Time:</strong> Agreed to 8% volume discount if annual seats > 50.</div>
            <div><strong>Open Leverage:</strong> Competitor quote came in 12% lower last week.</div>
            <div><strong>3 Questions to Ask:</strong> (1) Lock 2-year price cap? (2) Waive onboarding fee? (3) Quarterly opt-out clause?</div>
          </div>
        `,
        prompt: "15 minutes before my next meeting, read the calendar invite, attendee list, and our last 2 email threads/notes with them. Give me a 1-page Prep Brief: Context, Open Action Items, Leverage/Risks, and 3 sharp questions to open with."
      },
      meals: {
        tab: "🥗 Meal & Grocery Planner",
        context: "Home",
        bestHarness: "Web Chatbot / Project (Claude, ChatGPT, Gemini)",
        tools: ["Family Calendar", "Fridge Notes", "Grocery List App"],
        previewTitle: "Weeknight Menu + Aisle-Sorted List",
        previewHtml: `
          <div style="font-size:0.85rem; line-height:1.5;">
            <div><strong>Mon (Busy/Late):</strong> 20-min Sheet-Pan Salmon &amp; Broccoli</div>
            <div><strong>Tue:</strong> Turkey Taco Bowls (uses leftover avocado)</div>
            <div><strong>Aisle List:</strong> Produce (broccoli, avocados, limes) · Seafood (salmon) · Pantry (black beans)</div>
          </div>
        `,
        prompt: "Check our family calendar for busy evenings, use the ingredients already in our fridge [paste list], and generate a 5-day weeknight dinner plan (max 30 min on soccer nights) plus a grocery list grouped by store aisle."
      },
      perfreview: {
        tab: "📝 Performance Review Draft",
        context: "Work",
        bestHarness: "Local Agent Harness / Work Project + MCP",
        tools: ["Mission & Values Doc", "Ratings Guidance", "Peer 360 Feedback", "Self-Assessment & Project Notes", "Manager Past Reviews (Tone/Style)"],
        previewTitle: "Annual Review Draft · Calibrated & Style-Matched",
        previewHtml: `
          <div style="font-size:0.84rem; line-height:1.5;">
            <div><strong>Suggested Rating Alignment:</strong> Exceeds Expectations <span class="badge badge-output">3/3 rubric criteria evidenced</span></div>
            <div style="margin-top:6px;"><strong>Draft Excerpt (Manager's Direct, Supportive Tone):</strong><br/>
              <em>"Jordan consistently lived our 'Own the Outcome' value this year—most visibly by redesigning the Q3 pricing model, which cut forecast variance by 18% (confirmed across 3 peer notes). To reach the next level, focus on delegating early scoping to junior analysts."</em>
            </div>
            <div style="margin-top:6px; color:var(--c-weight);"><strong>Gap Flagged:</strong> Add 1 metric on Q4 cross-team rollout before submitting to calibration.</div>
          </div>
        `,
        prompt: "Act as my management writing partner. Read: (1) our company Mission & Values and Ratings Rubric, (2) the employee's Self-Assessment and Project Notes, (3) Peer 360 Feedback, (4) my bulleted Manager Input, and (5) 2–3 examples of my Past Reviews to match my exact writing tone, sentence length, and voice. Produce a structured Performance Review Draft with concrete evidence tied to rubric criteria, flag any claims lacking metrics, and leave final rating/edits for my approval."
      }
    };

    root.innerHTML = `
      <div class="chapter-header">
        <div class="chapter-kicker">Chapter 8 · Personal Agents in Daily Life</div>
        <h1 class="chapter-title">Personal Agents for Work &amp; Home</h1>
        <p class="chapter-hook">
          Every personal agent is just a recipe: <strong>Harness + Trigger + Connected Tools (MCP) + System Rules + Safety Guardrail</strong>. Pick a use case below to see which harness fits best and grab the starter prompt.
        </p>
      </div>

      <div class="card">
        <div class="tab-bar" id="ch8-tabs"></div>

        <div class="grid-2">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <strong style="font-size:1.05rem;" id="ch8-recipe-title"></strong>
              <span class="badge badge-input" id="ch8-recipe-ctx"></span>
            </div>

            <div style="margin-bottom:12px;">
              <div style="font-size:0.82rem; font-weight:700; color:var(--text-muted); margin-bottom:6px;">CONNECTED TOOLS (MCP)</div>
              <div id="ch8-tools" style="display:flex; flex-wrap:wrap; gap:6px;"></div>
            </div>

            <div class="grid-equal" style="gap:10px; margin-bottom:12px;">
              <div>
                <label style="font-size:0.8rem; font-weight:700; color:var(--text-muted);">HARNESS</label>
                <select id="ch8-harness">
                  <option>Scheduled / Workflow Harness</option>
                  <option>Local Agent Harness (Claude Code)</option>
                  <option>Web Chat Project (Claude / ChatGPT)</option>
                </select>
              </div>
              <div>
                <label style="font-size:0.8rem; font-weight:700; color:var(--text-muted);">TRIGGER</label>
                <select id="ch8-trigger">
                  <option>Daily at 7:00 AM</option>
                  <option>On Demand (Button / Chat)</option>
                  <option>15 Min Before Meeting</option>
                </select>
              </div>
              <div>
                <label style="font-size:0.8rem; font-weight:700; color:var(--text-muted);">SAFETY GUARDRAIL</label>
                <select id="ch8-safety">
                  <option>Draft &amp; Ask First</option>
                  <option>Read-Only Summary</option>
                  <option>Auto-Run Low-Risk Only</option>
                </select>
              </div>
            </div>
            <div style="font-size:0.82rem; color:var(--text-muted); margin-bottom:10px;">
              <strong>Recommended Harness:</strong> <span id="ch8-best-harness" style="color:var(--c-bias); font-weight:700;"></span>
            </div>

            <div style="font-size:0.82rem; font-weight:700; color:var(--text-muted); margin-bottom:4px;">STARTER PROMPT (COPY &amp; TRY)</div>
            <div class="equation-box" id="ch8-prompt" style="font-size:0.82rem; white-space:pre-wrap; font-family:inherit; line-height:1.45;"></div>
            <button class="btn btn-primary btn-sm" id="ch8-copy">Copy Prompt</button>
            <span id="ch8-copied" style="font-size:0.82rem; color:var(--c-output); font-weight:700; margin-left:8px;"></span>
          </div>

          <div>
            <div style="border:2px solid var(--c-output); border-radius:12px; padding:16px; background:var(--c-output-bg);">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <span class="badge badge-output">LIVE AGENT OUTPUT PREVIEW</span>
                <span class="mono" style="font-size:0.75rem; color:var(--text-muted);" id="ch8-meta"></span>
              </div>
              <h3 style="margin:0 0 8px;" id="ch8-prev-title"></h3>
              <div id="ch8-prev-body"></div>
            </div>

            <div class="callout callout-aha">
              <strong>3 Golden Rules for Family &amp; Work Agents:</strong>
              <ul style="margin:6px 0 0 18px; padding:0;">
                <li><strong>Start Read-Only / Draft-First:</strong> Let the agent draft emails or dashboards; you click Send.</li>
                <li><strong>Verify Key Numbers:</strong> Check mortgage rates, tax figures, and contract clauses yourself.</li>
                <li><strong>Protect Sensitive Data:</strong> Don't paste SSNs, passwords, or confidential client IDs into public chats.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    `;

    function render() {
      const tabs = document.getElementById("ch8-tabs");
      tabs.innerHTML = Object.keys(RECIPES).map((k) =>
        `<button class="tab-btn ${k === selectedId ? "active" : ""}" data-id="${k}">${RECIPES[k].tab}</button>`
      ).join("");
      tabs.querySelectorAll(".tab-btn").forEach((b) => {
        b.addEventListener("click", () => { selectedId = b.dataset.id; render(); });
      });

      const r = RECIPES[selectedId];
      document.getElementById("ch8-recipe-title").textContent = r.tab;
      document.getElementById("ch8-recipe-ctx").textContent = r.context;
      document.getElementById("ch8-tools").innerHTML = r.tools.map((t) => `<span class="badge badge-weight">🔌 ${t}</span>`).join("");
      document.getElementById("ch8-best-harness").textContent = r.bestHarness;
      document.getElementById("ch8-prompt").textContent = r.prompt;
      document.getElementById("ch8-prev-title").textContent = r.previewTitle;
      document.getElementById("ch8-prev-body").innerHTML = r.previewHtml;
      document.getElementById("ch8-meta").textContent = `${harness} · ${trigger} · ${safety}`;
      document.getElementById("ch8-copied").textContent = "";
    }

    document.getElementById("ch8-harness").addEventListener("change", (e) => { harness = e.target.value; render(); });
    document.getElementById("ch8-trigger").addEventListener("change", (e) => { trigger = e.target.value; render(); });
    document.getElementById("ch8-safety").addEventListener("change", (e) => { safety = e.target.value; render(); });
    document.getElementById("ch8-copy").addEventListener("click", () => {
      const txt = RECIPES[selectedId].prompt;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(txt).catch(() => {});
      }
      document.getElementById("ch8-copied").textContent = "✓ Copied!";
      window.AI_LAB.markDone(8);
    });

    render();
  });
})();
