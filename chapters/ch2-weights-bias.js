(function () {
  window.AI_LAB.registerChapter(2, function (root) {
    let screen = 1; // 1 = Features & y=wx+b, 2 = Feature Selection, Data Quality & Under/Overfit

    // Screen 1 state
    let w1 = 165, w2 = 25, w3 = 12, b = 45;
    let x1 = 2.1, x2 = 3, x3 = 7;
    let morphed = true;

    // Screen 2 state
    let featureMode = "good"; // underfit | good | overfit
    let dataQuality = "clean"; // clean | noisy

    const SCATTER_PTS = [
      { x: 1.0, yClean: 255, yNoisy: 325, split: "train" },
      { x: 1.3, yClean: 310, yNoisy: 265, split: "train" },
      { x: 1.5, yClean: 345, yNoisy: 420, split: "test"  },
      { x: 1.7, yClean: 375, yNoisy: 340, split: "train" },
      { x: 2.0, yClean: 430, yNoisy: 495, split: "train" },
      { x: 2.2, yClean: 465, yNoisy: 435, split: "test"  },
      { x: 2.5, yClean: 515, yNoisy: 455, split: "train" },
      { x: 2.8, yClean: 565, yNoisy: 650, split: "train" },
      { x: 3.0, yClean: 605, yNoisy: 565, split: "test"  },
      { x: 3.3, yClean: 655, yNoisy: 690, split: "train" }
    ];

    root.innerHTML = `
      <div class="chapter-header">
        <div class="chapter-kicker">Chapter 2 · Features, Weights &amp; Fit Quality</div>
        <h1 class="chapter-title">From Algebra to ML: Features, <code>y = wx + b</code> &amp; Fit</h1>
        <p class="chapter-hook">
          In machine learning, inputs are called <strong>features</strong>. Choosing the right features—and clean data—determines whether your model <strong>underfits</strong>, <strong>generalizes</strong>, or <strong>overfits</strong>.
        </p>
      </div>

      <div class="card">
        <div class="tab-bar">
          <button class="tab-btn active" data-scr="1">Screen 1: What Is a Feature? (ŷ = wᵀx + b)</button>
          <button class="tab-btn" data-scr="2">Screen 2: Feature Selection, Data Quality &amp; Under/Overfit</button>
        </div>
        <div id="ch2-screen-body"></div>
      </div>
    `;

    function renderScreen1(container) {
      container.innerHTML = `
        <div class="grid-2">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
              <strong style="font-size:1.02rem;">Price Attribution Waterfall</strong>
              <button class="btn btn-sm" id="ch2-morph">Notation: <span id="ch2-not-label"></span></button>
            </div>
            <div id="ch2-bars"></div>

            <div class="kpi-row">
              <div class="kpi">
                <div class="kpi-label">Feature Vector x</div>
                <div class="kpi-val mono" style="font-size:0.92rem; color:var(--c-input);" id="ch2-vec-x"></div>
              </div>
              <div class="kpi">
                <div class="kpi-label">Weight Vector w</div>
                <div class="kpi-val mono" style="font-size:0.92rem; color:var(--c-weight);" id="ch2-vec-w"></div>
              </div>
              <div class="kpi">
                <div class="kpi-label">Predicted Price ŷ</div>
                <div class="kpi-val" style="color:var(--c-output);" id="ch2-pred"></div>
              </div>
            </div>

            <div class="callout callout-math math-only">
              <strong>Linear Algebra Recap:</strong>
              <ul style="margin:6px 0 0 18px; padding:0;">
                <li><strong>What is a Feature?</strong> A measurable input column (e.g., Sq Ft, Bedrooms, Walkability) packed into a feature vector <code>x</code>.</li>
                <li><strong>Dot Product:</strong> <code>wᵀx = w₁x₁ + w₂x₂ + w₃x₃</code> multiplies each feature by its weight and sums them up.</li>
                <li><strong>Batching:</strong> Stack 1,000 homes into matrix <code>X</code> and compute <code>ŷ = Xw + b</code> in one matrix-vector multiply.</li>
              </ul>
            </div>
          </div>

          <div>
            <div class="equation-box" id="ch2-eq"></div>
            <h3 style="margin:10px 0 8px; font-size:0.95rem;">Home Features (<span style="color:var(--c-input);">x</span>)</h3>
            <div class="control-group">
              <div class="control-label"><span>x₁: Square Feet (000s)</span><span id="ch2-x1-v"></span></div>
              <input type="range" id="ch2-x1" min="0.8" max="3.8" step="0.1" value="${x1}" />
            </div>
            <div class="control-group">
              <div class="control-label"><span>x₂: Bedrooms</span><span id="ch2-x2-v"></span></div>
              <input type="range" id="ch2-x2" min="1" max="6" step="1" value="${x2}" />
            </div>
            <div class="control-group">
              <div class="control-label"><span>x₃: Walkability Score (0–10)</span><span id="ch2-x3-v"></span></div>
              <input type="range" id="ch2-x3" min="1" max="10" step="1" value="${x3}" />
            </div>

            <hr style="border:none; border-top:1px solid var(--border); margin:12px 0;"/>
            <h3 style="margin:0 0 8px; font-size:0.95rem;">Parameters (<span style="color:var(--c-weight);">w</span> &amp; <span style="color:var(--c-bias);">b</span>)</h3>
            <div class="control-group">
              <div class="control-label"><span>w₁ (Sq Ft Weight)</span><span id="ch2-w1-v"></span></div>
              <input type="range" id="ch2-w1" min="50" max="250" step="5" value="${w1}" />
            </div>
            <div class="control-group">
              <div class="control-label"><span>w₂ (Bedroom Weight)</span><span id="ch2-w2-v"></span></div>
              <input type="range" id="ch2-w2" min="-20" max="60" step="5" value="${w2}" />
            </div>
            <div class="control-group">
              <div class="control-label"><span>w₃ (Walkability Weight)</span><span id="ch2-w3-v"></span></div>
              <input type="range" id="ch2-w3" min="0" max="30" step="2" value="${w3}" />
            </div>
            <div class="control-group">
              <div class="control-label"><span style="color:var(--c-bias);">b (Bias / Baseline)</span><span id="ch2-b-v"></span></div>
              <input type="range" id="ch2-b" min="0" max="150" step="5" value="${b}" />
            </div>
          </div>
        </div>
      `;

      function updateS1() {
        const c1 = w1 * x1, c2 = w2 * x2, c3 = w3 * x3;
        const total = b + c1 + c2 + c3;
        const maxBar = Math.max(400, total);
        const items = [
          { label: `Bias (${morphed ? "b" : "intercept"})`, val: b, color: "var(--c-bias)" },
          { label: `${morphed ? "w₁" : "m₁"}·x₁ (Sq Ft)`, val: c1, color: "var(--c-input)" },
          { label: `${morphed ? "w₂" : "m₂"}·x₂ (Beds)`, val: c2, color: "var(--c-weight)" },
          { label: `${morphed ? "w₃" : "m₃"}·x₃ (Walk)`, val: c3, color: "var(--c-output)" }
        ];
        document.getElementById("ch2-bars").innerHTML = items.map((it) => {
          const pct = Math.max(0, Math.min(100, (Math.abs(it.val) / maxBar) * 100));
          return `
            <div style="margin-bottom:9px;">
              <div style="display:flex; justify-content:space-between; font-size:0.84rem; font-weight:600; margin-bottom:3px;">
                <span>${it.label}</span><span>${it.val >= 0 ? "+" : ""}$${it.val.toFixed(0)}k</span>
              </div>
              <div class="prob-bar-bg"><div class="prob-bar-fill" style="width:${pct}%; background:${it.val < 0 ? "var(--c-loss)" : it.color};"></div></div>
            </div>
          `;
        }).join("");

        document.getElementById("ch2-eq").textContent = `ŷ = (${w1})(${x1.toFixed(1)}) + (${w2})(${x2}) + (${w3})(${x3}) + ${b} = $${total.toFixed(0)}k`;
        document.getElementById("ch2-vec-x").textContent = `[${x1.toFixed(1)}, ${x2}, ${x3}]`;
        document.getElementById("ch2-vec-w").textContent = `[${w1}, ${w2}, ${w3}]`;
        document.getElementById("ch2-pred").textContent = `$${total.toFixed(0)}k`;
        document.getElementById("ch2-not-label").textContent = morphed ? "ML (w, b)" : "Algebra (m, b)";
        document.getElementById("ch2-x1-v").textContent = `${x1.toFixed(1)}k`;
        document.getElementById("ch2-x2-v").textContent = `${x2} beds`;
        document.getElementById("ch2-x3-v").textContent = `${x3}/10`;
        document.getElementById("ch2-w1-v").textContent = `$${w1}k`;
        document.getElementById("ch2-w2-v").textContent = `$${w2}k`;
        document.getElementById("ch2-w3-v").textContent = `$${w3}k`;
        document.getElementById("ch2-b-v").textContent = `$${b}k`;
      }

      document.getElementById("ch2-morph").addEventListener("click", () => { morphed = !morphed; updateS1(); });
      ["x1", "x2", "x3", "w1", "w2", "w3", "b"].forEach((k) => {
        document.getElementById(`ch2-${k}`).addEventListener("input", (e) => {
          const v = Number(e.target.value);
          if (k === "x1") x1 = v; if (k === "x2") x2 = v; if (k === "x3") x3 = v;
          if (k === "w1") w1 = v; if (k === "w2") w2 = v; if (k === "w3") w3 = v; if (k === "b") b = v;
          updateS1();
        });
      });
      updateS1();
    }

    function renderScreen2(container) {
      container.innerHTML = `
        <div class="grid-2">
          <div>
            <svg id="ch2-fit-svg" class="plot-svg" viewBox="0 0 560 330"></svg>
            <div class="kpi-row">
              <div class="kpi">
                <div class="kpi-label">Diagnosis</div>
                <div class="kpi-val" id="ch2-diag" style="font-size:1.05rem;"></div>
              </div>
              <div class="kpi">
                <div class="kpi-label">Train Error (Seen)</div>
                <div class="kpi-val" id="ch2-tr-err" style="color:var(--c-input);"></div>
              </div>
              <div class="kpi">
                <div class="kpi-label">Test Error (Unseen)</div>
                <div class="kpi-val" id="ch2-te-err" style="color:var(--c-output);"></div>
              </div>
            </div>
          </div>

          <div>
            <h3 style="margin-top:0;">1. Select Features Included in Model</h3>
            <div class="btn-group" style="margin-bottom:14px;">
              <button class="btn btn-sm" data-fm="underfit">Too Few (Flat / Missing Sq Ft)</button>
              <button class="btn btn-sm" data-fm="good">Right Features (Sq Ft + Walk)</button>
              <button class="btn btn-sm" data-fm="overfit">Too Many (Noisy / Memorized)</button>
            </div>

            <h3>2. Select Training Data Quality</h3>
            <div class="btn-group" style="margin-bottom:14px;">
              <button class="btn btn-sm" data-dq="clean">Clean Representative Data</button>
              <button class="btn btn-sm" data-dq="noisy">Noisy Data + Outliers</button>
            </div>

            <div id="ch2-fit-explain" class="callout callout-aha" style="margin-top:6px;"></div>

            <div class="callout callout-math math-only">
              <strong>Econ &amp; Stats Recap (Bias–Variance Tradeoff):</strong>
              <ul style="margin:6px 0 0 18px; padding:0;">
                <li><strong>Underfitting (High Bias):</strong> Omitted variable bias—model is too simple to capture the true slope, so both Train &amp; Test errors are high.</li>
                <li><strong>Overfitting (High Variance):</strong> Too many spurious features let the model memorize noise in the training sample—Train error looks tiny, but Test error spikes!</li>
                <li><strong>Data Quality:</strong> Even the right features degrade when training labels have measurement error or outliers.</li>
              </ul>
            </div>
          </div>
        </div>
      `;

      function updateS2() {
        container.querySelectorAll("[data-fm]").forEach((btn) => btn.classList.toggle("btn-primary", btn.dataset.fm === featureMode));
        container.querySelectorAll("[data-dq]").forEach((btn) => btn.classList.toggle("btn-primary", btn.dataset.dq === dataQuality));

        const svg = document.getElementById("ch2-fit-svg");
        const pad = { l: 55, r: 20, t: 20, b: 40 };
        const W = 560, H = 330;
        const sx = (x) => pad.l + ((x - 0.8) / (3.5 - 0.8)) * (W - pad.l - pad.r);
        const sy = (y) => H - pad.b - ((y - 180) / (740 - 180)) * (H - pad.t - pad.b);

        let grid = "";
        for (let gy = 250; gy <= 700; gy += 150) {
          grid += `<line x1="${pad.l}" y1="${sy(gy)}" x2="${W - pad.r}" y2="${sy(gy)}" stroke="#f1f5f9"/>`;
          grid += `<text x="${pad.l - 8}" y="${sy(gy) + 4}" text-anchor="end" font-size="11" fill="#64748b">$${gy}k</text>`;
        }
        for (let gx = 1; gx <= 3; gx += 1) {
          grid += `<text x="${sx(gx)}" y="${H - pad.b + 18}" text-anchor="middle" font-size="11" fill="#64748b">${gx}.0k sq ft</text>`;
        }

        const trainPts = SCATTER_PTS.filter((p) => p.split === "train");
        const getY = (p) => dataQuality === "clean" ? p.yClean : p.yNoisy;

        // Curve generator
        let curveSvg = "";
        if (featureMode === "underfit") {
          const avgY = dataQuality === "clean" ? 450 : 465;
          curveSvg = `<line x1="${sx(0.9)}" y1="${sy(avgY)}" x2="${sx(3.4)}" y2="${sy(avgY)}" stroke="#dc2626" stroke-width="3.5"/>`;
        } else if (featureMode === "good") {
          const y1 = dataQuality === "clean" ? 245 : 275;
          const y2 = dataQuality === "clean" ? 670 : 665;
          curveSvg = `<line x1="${sx(0.9)}" y1="${sy(y1)}" x2="${sx(3.4)}" y2="${sy(y2)}" stroke="#0d9488" stroke-width="3.5"/>`;
        } else {
          // Overfit polyline chasing every training point
          const ptsStr = trainPts.map((p) => `${sx(p.x).toFixed(1)},${sy(getY(p)).toFixed(1)}`).join(" ");
          curveSvg = `<polyline points="${ptsStr}" fill="none" stroke="#d97706" stroke-width="3" stroke-linejoin="round"/>`;
        }

        let dots = "";
        SCATTER_PTS.forEach((p) => {
          const px = sx(p.x), py = sy(getY(p));
          if (p.split === "train") {
            dots += `<circle cx="${px}" cy="${py}" r="5.5" fill="#2563eb" stroke="#fff" stroke-width="1.5"/>`;
          } else {
            dots += `<polygon points="${px},${py - 7} ${px + 7},${py} ${px},${py + 7} ${px - 7},${py}" fill="#0d9488" stroke="#fff" stroke-width="1.5"/>`;
          }
        });

        svg.innerHTML = `
          ${grid}
          <line x1="${pad.l}" y1="${H - pad.b}" x2="${W - pad.r}" y2="${H - pad.b}" stroke="#94a3b8"/>
          <line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${H - pad.b}" stroke="#94a3b8"/>
          ${curveSvg}
          ${dots}
          <text x="70" y="34" font-size="11" font-weight="700" fill="#2563eb">● Train Homes</text>
          <text x="165" y="34" font-size="11" font-weight="700" fill="#0d9488">◆ Test Homes (Unseen)</text>
        `;

        // Diagnosis & Metrics
        const diagEl = document.getElementById("ch2-diag");
        const trEl = document.getElementById("ch2-tr-err");
        const teEl = document.getElementById("ch2-te-err");
        const expEl = document.getElementById("ch2-fit-explain");

        if (featureMode === "underfit") {
          diagEl.innerHTML = `<span style="color:var(--c-loss);">Underfit (High Bias)</span>`;
          trEl.textContent = dataQuality === "clean" ? "±$132k" : "±$148k";
          teEl.textContent = dataQuality === "clean" ? "±$128k" : "±$144k";
          expEl.innerHTML = `<strong>Missing key features!</strong> Without square footage, the model predicts a nearly flat average price—missing cheap small homes and expensive large homes alike.`;
        } else if (featureMode === "good") {
          diagEl.innerHTML = `<span style="color:var(--c-output);">Good Fit (Generalizes)</span>`;
          trEl.textContent = dataQuality === "clean" ? "±$8k" : "±$49k";
          teEl.textContent = dataQuality === "clean" ? "±$10k" : "±$52k";
          expEl.innerHTML = dataQuality === "clean"
            ? `<strong>Sweet spot!</strong> Clean data + relevant features yield low error on both Train and unseen Test homes.`
            : `<strong>Right model, noisy data:</strong> Even with the right features, noisy sales data raises baseline error for both Train and Test.`;
        } else {
          diagEl.innerHTML = `<span style="color:var(--c-weight);">Overfit (High Variance)</span>`;
          trEl.textContent = "$0k (Memorized!)";
          teEl.textContent = dataQuality === "clean" ? "±$22k" : "±$88k";
          expEl.innerHTML = dataQuality === "noisy"
            ? `<strong>Overfit Disaster:</strong> With too many spurious features on noisy data, the model chases every outlier—scoring <strong>$0 error on Train</strong> but failing badly (<strong>±$88k</strong>) on unseen Test homes!`
            : `<strong>Memorization:</strong> Extra features let the curve wiggle through every training dot, hurting predictions on new Test homes.`;
        }
        window.AI_LAB.markDone(2);
      }

      container.querySelectorAll("[data-fm]").forEach((btn) => {
        btn.addEventListener("click", () => { featureMode = btn.dataset.fm; updateS2(); });
      });
      container.querySelectorAll("[data-dq]").forEach((btn) => {
        btn.addEventListener("click", () => { dataQuality = btn.dataset.dq; updateS2(); });
      });
      updateS2();
    }

    function renderScreen() {
      root.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", Number(b.dataset.scr) === screen));
      const body = document.getElementById("ch2-screen-body");
      if (screen === 1) renderScreen1(body);
      else renderScreen2(body);
    }

    root.querySelectorAll(".tab-btn").forEach((b) => {
      b.addEventListener("click", () => { screen = Number(b.dataset.scr); renderScreen(); });
    });

    renderScreen();
  });
})();
