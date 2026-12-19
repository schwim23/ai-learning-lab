(function () {
  window.AI_LAB.registerChapter(1, function (root) {
    let m = 180; // $k per 1,000 sq ft
    let b = 90;  // $k base land value
    let testX = 2.0; // 2,000 sq ft
    let showRiseRun = true;

    root.innerHTML = `
      <div class="chapter-header">
        <div class="chapter-kicker">Chapter 1 · Math Foundation</div>
        <h1 class="chapter-title">Slopes &amp; Straight Lines: <code>y = mx + b</code></h1>
        <p class="chapter-hook">
          Before "AI" existed, economists and analysts used a simple straight line to turn one measurable input (<strong>square footage</strong>) into a price forecast.
        </p>
      </div>

      <div class="grid-2">
        <div class="card">
          <svg id="ch1-svg" class="plot-svg" viewBox="0 0 560 360"></svg>
          <div class="kpi-row">
            <div class="kpi">
              <div class="kpi-label">Test Home Size (x)</div>
              <div class="kpi-val" style="color:var(--c-input);" id="ch1-kpi-x">2,000 sq ft</div>
            </div>
            <div class="kpi">
              <div class="kpi-label">Marginal Rate (m)</div>
              <div class="kpi-val" style="color:var(--c-weight);" id="ch1-kpi-m">$180k / 1k sqft</div>
            </div>
            <div class="kpi">
              <div class="kpi-label">Predicted Price (ŷ)</div>
              <div class="kpi-val" style="color:var(--c-output);" id="ch1-kpi-y">$450k</div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="equation-box" id="ch1-eq">y = 180(2.0) + 90 = $450k</div>

          <div class="control-group">
            <div class="control-label">
              <span style="color:var(--c-weight);">Slope (m): Price per 1,000 sq ft</span>
              <span id="ch1-m-val">$180k</span>
            </div>
            <input type="range" id="ch1-m" min="60" max="280" step="10" value="${m}" />
          </div>

          <div class="control-group">
            <div class="control-label">
              <span style="color:var(--c-bias);">Intercept (b): Base Lot / Land Value</span>
              <span id="ch1-b-val">$90k</span>
            </div>
            <input type="range" id="ch1-b" min="0" max="220" step="10" value="${b}" />
          </div>

          <div class="control-group">
            <div class="control-label">
              <span style="color:var(--c-input);">Test Home (x): Square Feet (000s)</span>
              <span id="ch1-x-val">2.0k sq ft</span>
            </div>
            <input type="range" id="ch1-x" min="0.8" max="3.6" step="0.1" value="${testX}" />
          </div>

          <label style="display:flex; align-items:center; gap:8px; font-size:0.88rem; font-weight:600; cursor:pointer; margin: 10px 0;">
            <input type="checkbox" id="ch1-rr" checked />
            Show Rise-over-Run Triangle (Δy / Δx)
          </label>

          <div class="callout callout-challenge" id="ch1-challenge">
            <strong>Mini-Challenge:</strong> Tune <code>m</code> and <code>b</code> so a <strong>1,000 sq ft</strong> home predicts <strong>$300k</strong> and a <strong>3,000 sq ft</strong> home predicts <strong>$660k</strong>.
            <div id="ch1-ch-status" style="margin-top:6px; font-weight:700;"></div>
          </div>

          <div class="callout callout-math math-only">
            <strong>Econ &amp; Calculus Recap:</strong> The slope <code>m = Δy / Δx = dy/dx</code> is the <em>marginal price</em> of one extra 1,000 sq ft. The intercept <code>b</code> is the autonomous baseline (land value when sq ft = 0).
          </div>
        </div>
      </div>
    `;

    const svg = document.getElementById("ch1-svg");
    const pad = { l: 58, r: 22, t: 20, b: 44 };
    const W = 560, H = 360;
    const xMin = 0, xMax = 4.0;
    const yMin = 0, yMax = 900;

    const sx = (x) => pad.l + ((x - xMin) / (xMax - xMin)) * (W - pad.l - pad.r);
    const sy = (y) => H - pad.b - ((y - yMin) / (yMax - yMin)) * (H - pad.t - pad.b);

    function draw() {
      const yAt0 = b;
      const yAt4 = m * 4 + b;
      const predY = m * testX + b;

      let grid = "";
      for (let gx = 0; gx <= 4; gx += 0.5) {
        const px = sx(gx);
        grid += `<line x1="${px}" y1="${pad.t}" x2="${px}" y2="${H - pad.b}" stroke="#f1f5f9" stroke-width="1"/>`;
        if (Number.isInteger(gx)) {
          grid += `<text x="${px}" y="${H - pad.b + 18}" text-anchor="middle" font-size="11" fill="#64748b">${gx}k</text>`;
        }
      }
      for (let gy = 0; gy <= 800; gy += 200) {
        const py = sy(gy);
        grid += `<line x1="${pad.l}" y1="${py}" x2="${W - pad.r}" y2="${py}" stroke="#f1f5f9" stroke-width="1"/>`;
        grid += `<text x="${pad.l - 8}" y="${py + 4}" text-anchor="end" font-size="11" fill="#64748b">$${gy}k</text>`;
      }

      // Rise over run triangle from x=1 to x=2
      let rrHtml = "";
      if (showRiseRun) {
        const x1 = 1.0, x2 = 2.0;
        const y1 = m * x1 + b, y2 = m * x2 + b;
        rrHtml = `
          <line x1="${sx(x1)}" y1="${sy(y1)}" x2="${sx(x2)}" y2="${sy(y1)}" stroke="#d97706" stroke-width="2" stroke-dasharray="4 3"/>
          <line x1="${sx(x2)}" y1="${sy(y1)}" x2="${sx(x2)}" y2="${sy(y2)}" stroke="#d97706" stroke-width="2" stroke-dasharray="4 3"/>
          <text x="${(sx(x1) + sx(x2)) / 2}" y="${sy(y1) + 15}" text-anchor="middle" font-size="11" font-weight="700" fill="#d97706">Run Δx = +1k</text>
          <text x="${sx(x2) + 6}" y="${(sy(y1) + sy(y2)) / 2 + 4}" font-size="11" font-weight="700" fill="#d97706">Rise +$${m}k</text>
        `;
      }

      svg.innerHTML = `
        ${grid}
        <line x1="${pad.l}" y1="${H - pad.b}" x2="${W - pad.r}" y2="${H - pad.b}" stroke="#94a3b8" stroke-width="1.5"/>
        <line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${H - pad.b}" stroke="#94a3b8" stroke-width="1.5"/>
        <text x="${(pad.l + W - pad.r) / 2}" y="${H - 8}" text-anchor="middle" font-size="12" font-weight="600" fill="#475569">Home Size (1,000s sq ft)</text>
        <text x="16" y="${(pad.t + H - pad.b) / 2}" text-anchor="middle" transform="rotate(-90 16 ${(pad.t + H - pad.b) / 2})" font-size="12" font-weight="600" fill="#475569">Price ($k)</text>

        <line x1="${sx(0)}" y1="${sy(yAt0)}" x2="${sx(4)}" y2="${sy(yAt4)}" stroke="#d97706" stroke-width="3.5"/>
        ${rrHtml}

        <!-- Intercept dot -->
        <circle cx="${sx(0)}" cy="${sy(b)}" r="6" fill="#7c3aed" stroke="#fff" stroke-width="2"/>
        <text x="${sx(0) + 10}" y="${sy(b) - 8}" font-size="11" font-weight="700" fill="#7c3aed">b = $${b}k</text>

        <!-- Test Home crosshairs -->
        <line x1="${sx(testX)}" y1="${sy(0)}" x2="${sx(testX)}" y2="${sy(predY)}" stroke="#2563eb" stroke-width="1.5" stroke-dasharray="4 4"/>
        <line x1="${sx(0)}" y1="${sy(predY)}" x2="${sx(testX)}" y2="${sy(predY)}" stroke="#0d9488" stroke-width="1.5" stroke-dasharray="4 4"/>
        <circle cx="${sx(testX)}" cy="${sy(predY)}" r="7" fill="#0d9488" stroke="#fff" stroke-width="2"/>
        <text x="${sx(testX) + 10}" y="${sy(predY) - 10}" font-size="12" font-weight="800" fill="#0d9488">ŷ = $${predY.toFixed(0)}k</text>
      `;

      document.getElementById("ch1-m-val").textContent = `$${m}k`;
      document.getElementById("ch1-b-val").textContent = `$${b}k`;
      document.getElementById("ch1-x-val").textContent = `${testX.toFixed(1)}k sq ft`;
      document.getElementById("ch1-kpi-x").textContent = `${Math.round(testX * 1000).toLocaleString()} sq ft`;
      document.getElementById("ch1-kpi-m").textContent = `$${m}k / 1k sqft`;
      document.getElementById("ch1-kpi-y").textContent = `$${predY.toFixed(0)}k`;
      document.getElementById("ch1-eq").textContent = `y = ${m}(${testX.toFixed(1)}) + ${b} = $${predY.toFixed(0)}k`;

      const p1 = m * 1 + b;
      const p3 = m * 3 + b;
      const status = document.getElementById("ch1-ch-status");
      if (p1 === 300 && p3 === 660) {
        status.innerHTML = `<span style="color:var(--c-output);">✓ Solved! (m = 180, b = 120)</span>`;
        window.AI_LAB.markDone(1);
      } else {
        status.innerHTML = `<span style="color:var(--text-muted);">Current: 1k→$${p1}k, 3k→$${p3}k</span>`;
      }
    }

    document.getElementById("ch1-m").addEventListener("input", (e) => { m = Number(e.target.value); draw(); });
    document.getElementById("ch1-b").addEventListener("input", (e) => { b = Number(e.target.value); draw(); });
    document.getElementById("ch1-x").addEventListener("input", (e) => { testX = Number(e.target.value); draw(); });
    document.getElementById("ch1-rr").addEventListener("change", (e) => { showRiseRun = e.target.checked; draw(); });
    draw();
  });
})();
