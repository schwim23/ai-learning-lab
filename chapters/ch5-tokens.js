(function () {
  window.AI_LAB.registerChapter(5, function (root) {
    let customText = "Mortgage rates dropped 0.5% today, so buyers are excited!";
    let temperature = 0.7;
    let promptIdx = 0;

    // Simple deterministic tree of next-token logits for autoregressive demo
    const SEQUENCES = [
      {
        start: "To lower our monthly mortgage payment, we could",
        steps: [
          [
            { tok: " refinance", z: 4.2 },
            { tok: " make", z: 3.1 },
            { tok: " shop", z: 2.4 },
            { tok: " rent", z: 1.3 },
            { tok: " dance", z: -0.8 }
          ],
          [
            { tok: " into", z: 3.8 },
            { tok: " at", z: 3.5 },
            { tok: " our", z: 2.7 },
            { tok: " with", z: 2.2 },
            { tok: " quickly", z: 1.1 }
          ],
          [
            { tok: " a", z: 4.5 },
            { tok: " the", z: 3.0 },
            { tok: " lower", z: 2.5 },
            { tok: " fixed", z: 1.9 },
            { tok: " zero", z: 0.2 }
          ],
          [
            { tok: " lower", z: 4.1 },
            { tok: " 15-year", z: 3.4 },
            { tok: " 30-year", z: 3.1 },
            { tok: " better", z: 2.6 },
            { tok: " banana", z: -1.5 }
          ],
          [
            { tok: " rate.", z: 4.8 },
            { tok: " loan.", z: 3.2 },
            { tok: " APR.", z: 2.7 },
            { tok: " payment.", z: 2.4 },
            { tok: " fee.", z: 1.0 }
          ]
        ]
      }
    ];

    let generated = [];

    function fakeTokenize(str) {
      // Splits words, punctuation, and long words into realistic-looking subword chunks
      const raw = str.match(/(\s?[A-Za-z]+|\s?[0-9]+|\s?[^\sA-Za-z0-9]+)/g) || [];
      const out = [];
      raw.forEach((piece) => {
        if (piece.length > 7) {
          out.push(piece.slice(0, 4), piece.slice(4));
        } else {
          out.push(piece);
        }
      });
      return out;
    }

    function softmax(candidates, T) {
      const safeT = Math.max(0.08, T);
      const exps = candidates.map((c) => Math.exp(c.z / safeT));
      const sum = exps.reduce((a, b) => a + b, 0);
      return candidates.map((c, i) => ({ ...c, prob: exps[i] / sum }));
    }

    root.innerHTML = `
      <div class="chapter-header">
        <div class="chapter-kicker">Chapter 5 · How a Chatbot Works</div>
        <h1 class="chapter-title">Tokenization, Next-Token Prediction &amp; Temperature</h1>
        <p class="chapter-hook">
          A chatbot does not plan out a whole paragraph in advance. It breaks text into <strong>tokens</strong> and runs a high-speed loop: <em>predict 1 token → append it → repeat</em>.
        </p>
      </div>

      <div class="grid-equal">
        <div class="card">
          <h3 style="margin-top:0;">1. Subword Tokenizer</h3>
          <p style="font-size:0.86rem; color:var(--text-muted); margin-top:0;">
            Models don't read characters or whole words—they read common chunks (~¾ of a word on average). Try editing below:
          </p>
          <input type="text" id="ch5-tok-in" value="${customText}" />
          <div class="token-wrap" id="ch5-tok-out"></div>
          <div style="font-size:0.82rem; color:var(--text-muted);" id="ch5-tok-count"></div>

          <div class="callout callout-aha" style="margin-top:14px;">
            <strong>Why this matters:</strong> Because models process tokens (not individual letters), they historically struggled with tasks like <em>"How many R's in strawberry?"</em>—the word arrives as 2–3 token IDs, not 10 letters!
          </div>
        </div>

        <div class="card">
          <h3 style="margin-top:0;">2. Autoregressive Next-Token Loop</h3>
          <div style="background:var(--bg-subtle); padding:12px; border-radius:10px; font-size:0.95rem; margin-bottom:12px;">
            <span id="ch5-prompt-text"></span><strong style="color:var(--c-output);" id="ch5-gen-text"></strong><span style="opacity:0.4;">▌</span>
          </div>

          <div class="control-group">
            <div class="control-label">
              <span>Temperature (T): Creativity vs. Determinism</span>
              <span id="ch5-t-val">0.70</span>
            </div>
            <input type="range" id="ch5-temp" min="0.1" max="1.5" step="0.1" value="${temperature}" />
          </div>

          <div class="btn-group" style="margin-bottom:12px;">
            <button class="btn btn-primary" id="ch5-sample">Predict Next Token (Sample)</button>
            <button class="btn" id="ch5-reset">Reset Loop</button>
          </div>

          <div id="ch5-probs"></div>

          <div class="callout callout-math math-only">
            <strong>Softmax + Temperature Formula:</strong><br/>
            <code>P(tokenᵢ) = exp(zᵢ / T) / Σ exp(zⱼ / T)</code><br/>
            Low <code>T → 0.1</code> sharpens the distribution (argmax / deterministic). High <code>T → 1.5</code> flattens probabilities so rare words get sampled.
          </div>
        </div>
      </div>
    `;

    const palette = ["#eff6ff", "#fef3c7", "#f5f3ff", "#f0fdfa", "#fef2f2"];

    function renderTokenizer() {
      const toks = fakeTokenize(customText);
      document.getElementById("ch5-tok-out").innerHTML = toks.map((t, i) =>
        `<span class="token-chip" style="background:${palette[i % palette.length]};">${t.replace(/ /g, "·")}</span>`
      ).join("");
      document.getElementById("ch5-tok-count").textContent = `${toks.length} tokens · ${customText.length} characters`;
    }

    function renderLoop() {
      const seq = SEQUENCES[promptIdx];
      document.getElementById("ch5-prompt-text").textContent = seq.start;
      document.getElementById("ch5-gen-text").textContent = generated.join("");
      document.getElementById("ch5-t-val").textContent = temperature.toFixed(2);

      const stepIdx = generated.length;
      const probsEl = document.getElementById("ch5-probs");
      if (stepIdx >= seq.steps.length) {
        probsEl.innerHTML = `<div class="callout callout-aha"><strong>End of sequence!</strong> Hit Reset Loop to run again with a different Temperature.</div>`;
        window.AI_LAB.markDone(5);
        return;
      }

      const dist = softmax(seq.steps[stepIdx], temperature);
      probsEl.innerHTML = `<div style="font-size:0.82rem; font-weight:700; color:var(--text-muted); margin-bottom:6px;">Top Candidate Next Tokens (click one to append):</div>` +
        dist.map((d, idx) => `
          <div class="prob-row" data-tok="${d.tok}">
            <span class="mono" style="font-size:0.85rem; font-weight:700;">"${d.tok.trim()}"</span>
            <div class="prob-bar-bg"><div class="prob-bar-fill" style="width:${(d.prob * 100).toFixed(1)}%;"></div></div>
            <span class="mono" style="font-size:0.82rem; text-align:right;">${(d.prob * 100).toFixed(1)}%</span>
          </div>
        `).join("");

      probsEl.querySelectorAll(".prob-row").forEach((r) => {
        r.addEventListener("click", () => {
          generated.push(r.dataset.tok);
          renderLoop();
        });
      });
    }

    document.getElementById("ch5-tok-in").addEventListener("input", (e) => { customText = e.target.value; renderTokenizer(); });
    document.getElementById("ch5-temp").addEventListener("input", (e) => { temperature = Number(e.target.value); renderLoop(); });
    document.getElementById("ch5-reset").addEventListener("click", () => { generated = []; renderLoop(); });
    document.getElementById("ch5-sample").addEventListener("click", () => {
      const seq = SEQUENCES[promptIdx];
      if (generated.length >= seq.steps.length) return;
      const dist = softmax(seq.steps[generated.length], temperature);
      let r = Math.random(), acc = 0, pick = dist[0].tok;
      for (const d of dist) {
        acc += d.prob;
        if (r <= acc) { pick = d.tok; break; }
      }
      generated.push(pick);
      renderLoop();
    });

    renderTokenizer();
    renderLoop();
  });
})();
