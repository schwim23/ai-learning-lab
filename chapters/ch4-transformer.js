(function () {
  window.AI_LAB.registerChapter(4, function (root) {
    let activeTab = "attention"; // embeddings | attention | layers | openvsclosed
    let sentenceMode = 0; // 0: "it saw inflation", 1: "they were too low"
    let selectedWordIdx = 5; // "it" or "they"
    let selectedEmbed = "mortgage";
    let modelScenario = "privacy";

    const EMBEDS = [
      { word: "mortgage", x: 110, y: 95,  vec: [0.88, 0.72, -0.15, 0.41], group: "Real Estate" },
      { word: "equity",   x: 155, y: 72,  vec: [0.84, 0.68, -0.10, 0.52], group: "Real Estate" },
      { word: "house",    x: 92,  y: 145, vec: [0.76, 0.81, -0.22, 0.12], group: "Real Estate" },
      { word: "condo",    x: 140, y: 155, vec: [0.73, 0.79, -0.20, 0.18], group: "Real Estate" },
      { word: "inflation",x: 340, y: 80,  vec: [0.42, -0.12, 0.85, 0.77], group: "Macro Econ" },
      { word: "rate",     x: 300, y: 118, vec: [0.51, 0.05, 0.81, 0.73], group: "Macro Econ" },
      { word: "gdp",      x: 385, y: 112, vec: [0.35, -0.18, 0.89, 0.82], group: "Macro Econ" },
      { word: "espresso", x: 455, y: 235, vec: [-0.62, 0.14, -0.71, 0.05], group: "Drinks" },
      { word: "latte",    x: 495, y: 255, vec: [-0.65, 0.18, -0.74, 0.02], group: "Drinks" },
      { word: "tea",      x: 420, y: 265, vec: [-0.58, 0.11, -0.68, 0.08], group: "Drinks" }
    ];

    const SENTENCES = [
      {
        tokens: ["The", "central", "bank", "raised", "rates", "because", "it", "saw", "inflation."],
        weights: {
          0: [0.2, 0.4, 0.4, 0, 0, 0, 0, 0, 0],
          1: [0.1, 0.3, 0.55, 0.05, 0, 0, 0, 0, 0],
          2: [0.05, 0.35, 0.4, 0.1, 0.05, 0, 0.05, 0, 0],
          3: [0, 0.1, 0.35, 0.2, 0.35, 0, 0, 0, 0],
          4: [0, 0.05, 0.2, 0.35, 0.3, 0, 0, 0, 0.1],
          5: [0, 0, 0.15, 0.25, 0.15, 0.2, 0.15, 0.05, 0.05],
          6: [0.02, 0.18, 0.62, 0.04, 0.05, 0.02, 0.04, 0.02, 0.01], // "it" -> bank!
          7: [0, 0.05, 0.25, 0.05, 0.05, 0.05, 0.3, 0.15, 0.1],
          8: [0, 0.05, 0.15, 0.2, 0.25, 0.05, 0.05, 0.1, 0.15]
        }
      },
      {
        tokens: ["The", "central", "bank", "raised", "rates", "because", "they", "were", "low."],
        weights: {
          0: [0.2, 0.4, 0.4, 0, 0, 0, 0, 0, 0],
          1: [0.1, 0.3, 0.55, 0.05, 0, 0, 0, 0, 0],
          2: [0.05, 0.35, 0.4, 0.1, 0.05, 0, 0.05, 0, 0],
          3: [0, 0.1, 0.35, 0.2, 0.35, 0, 0, 0, 0],
          4: [0, 0.05, 0.2, 0.35, 0.3, 0, 0, 0, 0.1],
          5: [0, 0, 0.1, 0.25, 0.25, 0.2, 0.15, 0.05, 0],
          6: [0.01, 0.02, 0.04, 0.08, 0.72, 0.03, 0.05, 0.02, 0.03], // "they" -> rates!
          7: [0, 0, 0.05, 0.05, 0.35, 0.05, 0.3, 0.1, 0.1],
          8: [0, 0, 0.05, 0.15, 0.45, 0.05, 0.15, 0.05, 0.1]
        }
      }
    ];

    function cosineSim(a, b) {
      let dot = 0, na = 0, nb = 0;
      for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
      return dot / (Math.sqrt(na) * Math.sqrt(nb));
    }

    root.innerHTML = `
      <div class="chapter-header">
        <div class="chapter-kicker">Chapter 4 · The Transformer (GPT)</div>
        <h1 class="chapter-title">How GPT Reads: Embeddings &amp; Self-Attention</h1>
        <p class="chapter-hook">
          A Transformer scales our <code>wx + b</code> building blocks to language: first turning words into <strong>vector coordinates</strong>, then using <strong>Self-Attention</strong> to route context between words.
        </p>
      </div>

      <div class="card">
        <div class="tab-bar">
          <button class="tab-btn" data-tab="embeddings">1. Word Embeddings (Vectors)</button>
          <button class="tab-btn active" data-tab="attention">2. Self-Attention Spotlight</button>
          <button class="tab-btn" data-tab="layers">3. Transformer Block Stack</button>
          <button class="tab-btn" data-tab="openvsclosed">4. Open Weights vs. Frontier Labs</button>
        </div>
        <div id="ch4-body"></div>
      </div>
    `;

    function renderBody() {
      root.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === activeTab));
      const body = document.getElementById("ch4-body");

      if (activeTab === "embeddings") {
        const cur = EMBEDS.find((e) => e.word === selectedEmbed) || EMBEDS[0];
        const neighbors = EMBEDS
          .filter((e) => e.word !== cur.word)
          .map((e) => ({ word: e.word, sim: cosineSim(cur.vec, e.vec) }))
          .sort((a, b) => b.sim - a.sim)
          .slice(0, 3);

        body.innerHTML = `
          <div class="grid-2">
            <div>
              <svg id="ch4-emb-svg" class="plot-svg" viewBox="0 0 560 310"></svg>
            </div>
            <div>
              <h3 style="margin-top:0;">Selected Word: <span style="color:var(--c-input);">${cur.word}</span></h3>
              <div class="badge badge-bias">${cur.group}</div>
              <div class="equation-box" style="margin-top:10px;">v("${cur.word}") = [${cur.vec.map((n) => n.toFixed(2)).join(", ")}]</div>
              <strong style="font-size:0.88rem;">Closest Cosine Similarities:</strong>
              <ul style="margin:6px 0 12px 18px;">
                ${neighbors.map((n) => `<li><strong>${n.word}</strong> — similarity <code>${n.sim.toFixed(2)}</code></li>`).join("")}
              </ul>
              <div class="callout callout-math math-only">
                <strong>Linear Algebra Recap:</strong> Real GPT embeddings use ~1,500 to 12,000 dimensions instead of 4. Similarity is measured by the normalized dot product: <code>cos(θ) = (u · v) / (||u|| ||v||)</code>.
              </div>
            </div>
          </div>
        `;

        const svg = document.getElementById("ch4-emb-svg");
        svg.innerHTML = EMBEDS.map((e) => {
          const isSel = e.word === cur.word;
          const color = e.group === "Real Estate" ? "#2563eb" : e.group === "Macro Econ" ? "#d97706" : "#0d9488";
          return `
            <g class="emb-node" data-w="${e.word}" style="cursor:pointer;">
              <circle cx="${e.x}" cy="${e.y}" r="${isSel ? 9 : 6}" fill="${color}" stroke="${isSel ? "#0f172a" : "#fff"}" stroke-width="${isSel ? 2.5 : 1.5}"/>
              <text x="${e.x + 11}" y="${e.y + 4}" font-size="12" font-weight="${isSel ? 800 : 600}" fill="#0f172a">${e.word}</text>
            </g>
          `;
        }).join("");

        svg.querySelectorAll(".emb-node").forEach((g) => {
          g.addEventListener("click", () => { selectedEmbed = g.dataset.w; renderBody(); });
        });
      }

      if (activeTab === "attention") {
        const s = SENTENCES[sentenceMode];
        const wts = s.weights[selectedWordIdx] || s.weights[6];

        body.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
            <div><strong>Click any word</strong> to inspect what it pays attention to:</div>
            <div class="btn-group">
              <button class="btn btn-sm ${sentenceMode === 0 ? "btn-primary" : ""}" id="ch4-s0">"...because it saw inflation"</button>
              <button class="btn btn-sm ${sentenceMode === 1 ? "btn-primary" : ""}" id="ch4-s1">"...because they were low"</button>
            </div>
          </div>

          <svg id="ch4-att-svg" class="plot-svg" viewBox="0 0 820 210"></svg>

          <div class="callout callout-aha">
            <strong>Aha!</strong> Notice how clicking <code>"it"</code> routes <strong>62%</strong> attention to <code>"bank"</code>, whereas flipping to <code>"they"</code> routes <strong>72%</strong> attention to <code>"rates"</code>. That's how GPT resolves ambiguity dynamically from context.
          </div>

          <div class="callout callout-math math-only">
            <strong>Q, K, V Attention Formula:</strong> Each token projects its embedding via learned weight matrices into a <strong>Query</strong> (what I'm looking for), <strong>Key</strong> (what I contain), and <strong>Value</strong> (info I pass along):<br/>
            <code>Attention(Q, K, V) = softmax( QKᵀ / √d ) · V</code>
          </div>
        `;

        const svg = document.getElementById("ch4-att-svg");
        const stepX = 88;
        const startX = 48;
        const baseY = 165;

        let arcs = "";
        let boxes = "";
        s.tokens.forEach((tok, idx) => {
          const cx = startX + idx * stepX;
          const wt = wts[idx] || 0;
          if (wt > 0.03 && idx !== selectedWordIdx) {
            const sx = startX + selectedWordIdx * stepX;
            const midX = (sx + cx) / 2;
            const arcH = Math.min(130, 30 + Math.abs(sx - cx) * 0.28);
            arcs += `<path d="M ${sx} ${baseY - 18} Q ${midX} ${baseY - 18 - arcH} ${cx} ${baseY - 18}" fill="none" stroke="#d97706" stroke-width="${Math.max(1.5, wt * 11)}" opacity="${Math.min(0.95, 0.25 + wt)}"/>`;
            arcs += `<text x="${midX}" y="${baseY - 14 - arcH * 0.52}" text-anchor="middle" font-size="10" font-weight="700" fill="#b45309">${Math.round(wt * 100)}%</text>`;
          }

          const isSel = idx === selectedWordIdx;
          boxes += `
            <g class="att-tok" data-idx="${idx}" style="cursor:pointer;">
              <rect x="${cx - 38}" y="${baseY - 16}" width="76" height="30" rx="8" fill="${isSel ? "#0f172a" : "#f8fafc"}" stroke="${isSel ? "#0f172a" : "#cbd5e1"}" stroke-width="1.5"/>
              <text x="${cx}" y="${baseY + 4}" text-anchor="middle" font-size="13" font-weight="700" fill="${isSel ? "#ffffff" : "#0f172a"}">${tok}</text>
            </g>
          `;
        });

        svg.innerHTML = arcs + boxes;
        svg.querySelectorAll(".att-tok").forEach((g) => {
          g.addEventListener("click", () => { selectedWordIdx = Number(g.dataset.idx); renderBody(); });
        });
        document.getElementById("ch4-s0").addEventListener("click", () => { sentenceMode = 0; selectedWordIdx = 6; renderBody(); });
        document.getElementById("ch4-s1").addEventListener("click", () => { sentenceMode = 1; selectedWordIdx = 6; renderBody(); });
      }

      if (activeTab === "layers") {
        body.innerHTML = `
          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:12px; margin:10px 0;">
            <div class="card" style="background:var(--c-input-bg); border-color:var(--c-input);">
              <div class="chapter-kicker" style="color:var(--c-input);">Step 1</div>
              <strong>Token + Position</strong>
              <p style="font-size:0.85rem; margin:6px 0 0;">Each word becomes a vector plus a position tag so order ("dog bites man" vs "man bites dog") is preserved.</p>
            </div>
            <div class="card" style="background:var(--c-weight-bg); border-color:var(--c-weight);">
              <div class="chapter-kicker" style="color:var(--c-weight);">Step 2</div>
              <strong>Multi-Head Attention</strong>
              <p style="font-size:0.85rem; margin:6px 0 0;">Multiple attention heads run in parallel—one tracks grammar, one tracks pronouns, one tracks cause &amp; effect.</p>
            </div>
            <div class="card" style="background:var(--c-bias-bg); border-color:var(--c-bias);">
              <div class="chapter-kicker" style="color:var(--c-bias);">Step 3</div>
              <strong>MLP (Wx + b)</strong>
              <p style="font-size:0.85rem; margin:6px 0 0;">Our familiar linear layers + non-linear activations process each enriched token vector—repeated 32 to 96+ layers deep!</p>
            </div>
            <div class="card" style="background:var(--c-output-bg); border-color:var(--c-output);">
              <div class="chapter-kicker" style="color:var(--c-output);">Step 4</div>
              <strong>Output Logits</strong>
              <p style="font-size:0.85rem; margin:6px 0 0;">Final vector multiplies by the vocabulary matrix to score every possible next token (Chapter 5).</p>
            </div>
          </div>
          <div class="callout callout-aha">
            <strong>Scale Bridge:</strong> Our Chapter 1–3 home model had <strong>2 to 4 parameters</strong>. A modern frontier GPT model has <strong>hundreds of billions of weights (<code>w</code>) and biases (<code>b</code>)</strong> trained with the exact same gradient descent principle!
          </div>
        `;
      }

      if (activeTab === "openvsclosed") {
        const SCENARIOS = {
          privacy: {
            label: "Private Tax / HR / Health Docs",
            winner: "Local Open-Weight Model",
            color: "var(--c-output)",
            why: "Zero data leaves your laptop. Even offline on a plane, your files never touch an external server."
          },
          reasoning: {
            label: "Hard Strategy, Coding & Synthesis",
            winner: "Frontier Cloud Lab (OpenAI / Anthropic / Google)",
            color: "var(--c-input)",
            why: "Frontier models have far more parameters (weights) and test-time compute, giving top accuracy on nuanced multi-step reasoning."
          },
          volume: {
            label: "Classify 10,000 Receipts or Notes",
            winner: "Local Open-Weight Model",
            color: "var(--c-output)",
            why: "Once downloaded, marginal cost per token is ~$0—great for high-volume, straightforward tasks."
          },
          everyday: {
            label: "Daily Work/Home Copilot + Tools",
            winner: "Frontier Cloud Lab (or Hybrid)",
            color: "var(--c-bias)",
            why: "Fastest setup, huge context windows, and polished web/mobile/MCP integrations—no GPU hardware needed."
          }
        };
        const sc = SCENARIOS[modelScenario];

        body.innerHTML = `
          <p style="font-size:0.9rem; color:var(--text-muted); margin-top:0;">
            Remember <code>w</code> and <code>b</code> from Chapters 2–3? After spending millions of dollars training a Transformer, a lab holds a giant file of learned <strong>weights</strong>. The big industry split is whether they <strong>publish those weights</strong> or keep them private behind an API:
          </p>

          <div class="grid-equal" style="margin-bottom:14px;">
            <div style="border:1px solid var(--c-output); border-radius:12px; padding:14px; background:var(--c-output-bg);">
              <span class="badge badge-output">Open-Weight / Local Models</span>
              <div style="font-size:0.84rem; color:var(--text-muted); margin:6px 0;">Examples: <strong>Llama, Qwen, Gemma, Mistral, DeepSeek</strong> (run via Ollama / LM Studio)</div>
              <ul style="font-size:0.85rem; margin:6px 0 0 18px; padding:0; line-height:1.5;">
                <li><strong>How it works:</strong> You download the trained weight file (<code>w</code>, <code>b</code>) and run inference on your own laptop/GPU.</li>
                <li><strong>Privacy &amp; Control:</strong> 100% local, works offline, no vendor lock-in or sudden model changes.</li>
                <li><strong>Trade-off:</strong> Limited by your computer's RAM/VRAM—smaller models (7B–14B) fit on laptops; huge ones need expensive GPUs.</li>
              </ul>
            </div>

            <div style="border:1px solid var(--c-input); border-radius:12px; padding:14px; background:var(--c-input-bg);">
              <span class="badge badge-input">Frontier Closed Labs</span>
              <div style="font-size:0.84rem; color:var(--text-muted); margin:6px 0;">Examples: <strong>OpenAI (GPT), Anthropic (Claude), Google (Gemini)</strong></div>
              <ul style="font-size:0.85rem; margin:6px 0 0 18px; padding:0; line-height:1.5;">
                <li><strong>How it works:</strong> Weights stay private in the lab's cloud data centers; you send prompts and rent predictions per token.</li>
                <li><strong>Capability:</strong> Largest parameter counts, strongest reasoning, multimodal vision/audio, and massive context windows.</li>
                <li><strong>Trade-off:</strong> Ongoing subscription or per-token API cost, requires internet, and data is processed on their servers.</li>
              </ul>
            </div>
          </div>

          <div style="border:1px solid var(--border); border-radius:12px; padding:14px;">
            <strong style="font-size:0.9rem;">Interactive Picker — Which Should You Use?</strong>
            <div class="btn-group" style="margin:8px 0 10px;">
              ${Object.keys(SCENARIOS).map((k) =>
                `<button class="btn btn-sm ${k === modelScenario ? "btn-primary" : ""}" data-sc="${k}">${SCENARIOS[k].label}</button>`
              ).join("")}
            </div>
            <div style="font-size:0.88rem;">
              <strong>Best Fit:</strong> <span style="color:${sc.color}; font-weight:800;">${sc.winner}</span><br/>
              <span style="color:var(--text-muted);">${sc.why}</span>
            </div>
          </div>

          <div class="callout callout-math math-only">
            <strong>Econ Recap (CapEx vs. OpEx):</strong> Frontier APIs are pure <strong>variable OpEx</strong> ($ per 1M tokens, zero hardware upfront). Local open-weight models flip that to <strong>fixed hardware CapEx</strong> (buying RAM/GPU) with near-zero marginal cost per token—making local great for high-volume or private workloads, and frontier great for peak intelligence.
          </div>
        `;

        body.querySelectorAll("[data-sc]").forEach((btn) => {
          btn.addEventListener("click", () => { modelScenario = btn.dataset.sc; renderBody(); });
        });
      }
    }

    root.querySelectorAll(".tab-btn").forEach((b) => {
      b.addEventListener("click", () => { activeTab = b.dataset.tab; renderBody(); });
    });
    renderBody();
  });
})();
