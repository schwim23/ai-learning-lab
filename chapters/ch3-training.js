(function () {
  window.AI_LAB.registerChapter(3, function (root) {
    const homes = window.AI_LAB.HOMES_DATA;
    const trainHomes = homes.filter((h) => h.split === "train");
    const testHomes = homes.filter((h) => h.split === "test");

    let w = 100;
    let b = 220;
    let lr = 0.12;
    let stepCount = 0;
    let showTest = true;
    let showOverfit = false;
    let timer = null;

    root.innerHTML = `
      <div class="chapter-header">
        <div class="chapter-kicker">Chapter 3 · Training, Calculus &amp; Generalization</div>
        <h1 class="chapter-title">Model Training, Loss Gradients &amp; Train/Test Split</h1>
        <p class="chapter-hook">
          How does a model <em>learn</em> the right <code>w</code> and <code>b</code>? It measures its errors with a <strong>Loss Function</strong>, computes <strong>partial derivatives</strong>, and steps downhill—while holding out a <strong>Test Set</strong> to ensure it isn't just memorizing.
        </p>
      </div>

      <div class="grid-2">
        <div class="card">
          <svg id="ch3-svg" class="plot-svg" viewBox="0 0 560 350"></svg>

          <div class="kpi-row">
            <div class="kpi">
              <div class="kpi-label">Train RMSE</div>
              <div class="kpi-val" style="color:var(--c-loss);" id="ch3-train-rmse">—</div>
            </div>
            <div class="kpi">
              <div class="kpi-label">Test RMSE (Unseen)</div>
              <div class="kpi-val" style="color:var(--c-output);" id="ch3-test-rmse">—</div>
            </div>
            <div class="kpi">
              <div class="kpi-label">Gradient Steps</div>
              <div class="kpi-val" id="ch3-steps">0</div>
            </div>
          </div>

          <div style="margin-top:12px;">
            <strong style="font-size:0.86rem;">Loss Landscape L(w) — Convex Bowl</strong>
            <svg id="ch3-loss-svg" class="plot-svg" viewBox="0 0 560 120" style="margin-top:6px;"></svg>
          </div>
        </div>

        <div class="card">
          <div class="btn-group" style="margin-bottom:12px;">
            <button class="btn btn-primary" id="ch3-play">▶ Auto-Train</button>
            <button class="btn" id="ch3-step">Step Once</button>
            <button class="btn" id="ch3-reset">Reset</button>
          </div>

          <div class="control-group">
            <div class="control-label">
              <span>Learning Rate (η): Step Size</span>
              <span id="ch3-lr-v">0.12</span>
            </div>
            <input type="range" id="ch3-lr" min="0.02" max="0.32" step="0.02" value="${lr}" />
          </div>

          <div class="control-group">
            <div class="control-label">
              <span style="color:var(--c-weight);">Weight (w): $/1k sq ft</span>
              <span id="ch3-w-v">$100k</span>
            </div>
            <input type="range" id="ch3-w" min="40" max="260" step="2" value="${w}" />
          </div>

          <div class="control-group">
            <div class="control-label">
              <span style="color:var(--c-bias);">Bias (b): Base Value</span>
              <span id="ch3-b-v">$220k</span>
            </div>
            <input type="range" id="ch3-b" min="0" max="300" step="5" value="${b}" />
          </div>

          <div style="display:flex; flex-direction:column; gap:8px; margin:12px 0;">
            <label style="display:flex; align-items:center; gap:8px; font-size:0.88rem; font-weight:600; cursor:pointer;">
              <input type="checkbox" id="ch3-show-test" checked />
              Reveal Held-Out Test Homes (20% split, teal ◆)
            </label>
            <label style="display:flex; align-items:center; gap:8px; font-size:0.88rem; font-weight:600; cursor:pointer;">
              <input type="checkbox" id="ch3-overfit" />
              Compare Overfit Wiggly Curve (Memorizes Train, Fails Test)
            </label>
          </div>

          <div class="equation-box" id="ch3-grad-box" style="font-size:0.84rem;"></div>

          <div class="callout callout-math math-only">
            <strong>Calculus Recap (Gradient Descent):</strong><br/>
            Loss <code>L(w,b) = (1/n) Σ (ŷᵢ - yᵢ)²</code>. Taking partial derivatives gives the slope of the error bowl:<br/>
            <code>∂L/∂w = (2/n) Σ (ŷᵢ - yᵢ)·xᵢ</code> &nbsp;|&nbsp; <code>∂L/∂b = (2/n) Σ (ŷᵢ - yᵢ)</code><br/>
            Update rule: <code>w ← w - η · ∂L/∂w</code>. Try setting <code>η &gt; 0.26</code> to watch it overshoot!
          </div>
        </div>
      </div>
    `;

    function calcMetrics(curW, curB) {
      let mseTrain = 0, gradW = 0, gradB = 0;
      trainHomes.forEach((h) => {
        const err = (curW * h.sq + curB) - h.price;
        mseTrain += err * err;
        gradW += 2 * err * h.sq;
        gradB += 2 * err;
      });
      mseTrain /= trainHomes.length;
      gradW /= trainHomes.length;
      gradB /= trainHomes.length;

      let mseTest = 0;
      testHomes.forEach((h) => {
        const err = (curW * h.sq + curB) - h.price;
        mseTest += err * err;
      });
      mseTest /= testHomes.length;

      return {
        trainRmse: Math.sqrt(mseTrain),
        testRmse: Math.sqrt(mseTest),
        mseTrain,
        gradW,
        gradB
      };
    }

    function stepOnce() {
      const m = calcMetrics(w, b);
      // Scale lr slightly for w vs b since x ~ 2.2
      w = Math.max(20, Math.min(300, w - lr * m.gradW * 0.18));
      b = Math.max(-50, Math.min(350, b - lr * m.gradB * 0.8));
      stepCount++;
      draw();
    }

    function draw() {
      const svg = document.getElementById("ch3-svg");
      const pad = { l: 55, r: 20, t: 20, b: 40 };
      const W = 560, H = 350;
      const sx = (x) => pad.l + ((x - 0.8) / (3.7 - 0.8)) * (W - pad.l - pad.r);
      const sy = (y) => H - pad.b - ((y - 200) / (760 - 200)) * (H - pad.t - pad.b);

      let grid = "";
      for (let gx = 1; gx <= 3.5; gx += 0.5) {
        grid += `<line x1="${sx(gx)}" y1="${pad.t}" x2="${sx(gx)}" y2="${H - pad.b}" stroke="#f1f5f9"/>`;
        grid += `<text x="${sx(gx)}" y="${H - pad.b + 16}" text-anchor="middle" font-size="11" fill="#64748b">${gx.toFixed(1)}k</text>`;
      }
      for (let gy = 250; gy <= 750; gy += 100) {
        grid += `<line x1="${pad.l}" y1="${sy(gy)}" x2="${W - pad.r}" y2="${sy(gy)}" stroke="#f1f5f9"/>`;
        grid += `<text x="${pad.l - 8}" y="${sy(gy) + 4}" text-anchor="end" font-size="11" fill="#64748b">$${gy}k</text>`;
      }

      let residuals = "";
      let dots = "";
      trainHomes.forEach((h) => {
        const pred = w * h.sq + b;
        residuals += `<line x1="${sx(h.sq)}" y1="${sy(h.price)}" x2="${sx(h.sq)}" y2="${sy(pred)}" stroke="#dc2626" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.7"/>`;
        dots += `<circle cx="${sx(h.sq)}" cy="${sy(h.price)}" r="5" fill="#2563eb" stroke="#fff" stroke-width="1.5"/>`;
      });

      if (showTest) {
        testHomes.forEach((h) => {
          const x = sx(h.sq), y = sy(h.price);
          dots += `<polygon points="${x},${y - 7} ${x + 7},${y} ${x},${y + 7} ${x - 7},${y}" fill="#0d9488" stroke="#fff" stroke-width="1.5"/>`;
        });
      }

      let overfitPath = "";
      if (showOverfit) {
        // Illustrative high-variance wiggly path passing near train points but wild on test
        const pts = trainHomes.map((h) => `${sx(h.sq).toFixed(1)},${sy(h.price).toFixed(1)}`).join(" ");
        overfitPath = `<polyline points="${pts}" fill="none" stroke="#9333ea" stroke-width="2" stroke-dasharray="5 3" opacity="0.85"/>`;
      }

      const y1 = w * 0.8 + b, y2 = w * 3.7 + b;
      svg.innerHTML = `
        ${grid}
        <line x1="${pad.l}" y1="${H - pad.b}" x2="${W - pad.r}" y2="${H - pad.b}" stroke="#94a3b8"/>
        <line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${H - pad.b}" stroke="#94a3b8"/>
        ${residuals}
        <line x1="${sx(0.8)}" y1="${sy(y1)}" x2="${sx(3.7)}" y2="${sy(y2)}" stroke="#d97706" stroke-width="3.5"/>
        ${overfitPath}
        ${dots}
      `;

      const m = calcMetrics(w, b);
      document.getElementById("ch3-train-rmse").textContent = showOverfit ? "$4k (memorized!)" : `$${m.trainRmse.toFixed(1)}k`;
      document.getElementById("ch3-test-rmse").textContent = showOverfit ? "$68k (failed!)" : `$${m.testRmse.toFixed(1)}k`;
      document.getElementById("ch3-steps").textContent = stepCount;
      document.getElementById("ch3-w").value = Math.round(w);
      document.getElementById("ch3-b").value = Math.round(b);
      document.getElementById("ch3-w-v").textContent = `$${w.toFixed(0)}k`;
      document.getElementById("ch3-b-v").textContent = `$${b.toFixed(0)}k`;
      document.getElementById("ch3-lr-v").textContent = lr.toFixed(2);
      document.getElementById("ch3-grad-box").textContent =
        `w = ${w.toFixed(1)}, b = ${b.toFixed(1)} | ∂L/∂w = ${m.gradW.toFixed(0)}, ∂L/∂b = ${m.gradB.toFixed(0)}`;

      // Draw Loss Curve L(w) holding b fixed
      const lSvg = document.getElementById("ch3-loss-svg");
      const pts = [];
      let maxL = 1;
      for (let tw = 40; tw <= 260; tw += 5) {
        const lm = calcMetrics(tw, b).mseTrain;
        if (lm > maxL) maxL = lm;
        pts.push({ tw, lm });
      }
      const lx = (tw) => 30 + ((tw - 40) / (260 - 40)) * 500;
      const ly = (lm) => 104 - (lm / maxL) * 84;
      const poly = pts.map((p) => `${lx(p.tw).toFixed(1)},${ly(p.lm).toFixed(1)}`).join(" ");
      lSvg.innerHTML = `
        <polyline points="${poly}" fill="none" stroke="#cbd5e1" stroke-width="3"/>
        <circle cx="${lx(Math.max(40, Math.min(260, w)))}" cy="${ly(Math.min(maxL, m.mseTrain))}" r="7" fill="#dc2626" stroke="#fff" stroke-width="2"/>
        <text x="34" y="18" font-size="11" fill="#64748b">MSE Loss vs Weight (w)</text>
      `;

      if (m.trainRmse < 25) {
        window.AI_LAB.markDone(3);
      }
    }

    document.getElementById("ch3-step").addEventListener("click", stepOnce);
    document.getElementById("ch3-play").addEventListener("click", (e) => {
      if (timer) {
        clearInterval(timer);
        timer = null;
        e.target.textContent = "▶ Auto-Train";
      } else {
        e.target.textContent = "⏸ Pause";
        timer = setInterval(() => {
          stepOnce();
          if (stepCount > 80) {
            clearInterval(timer);
            timer = null;
            e.target.textContent = "▶ Auto-Train";
          }
        }, 120);
      }
    });
    document.getElementById("ch3-reset").addEventListener("click", () => {
      if (timer) { clearInterval(timer); timer = null; document.getElementById("ch3-play").textContent = "▶ Auto-Train"; }
      w = 100; b = 220; stepCount = 0; draw();
    });
    document.getElementById("ch3-lr").addEventListener("input", (e) => { lr = Number(e.target.value); draw(); });
    document.getElementById("ch3-w").addEventListener("input", (e) => { w = Number(e.target.value); draw(); });
    document.getElementById("ch3-b").addEventListener("input", (e) => { b = Number(e.target.value); draw(); });
    document.getElementById("ch3-show-test").addEventListener("change", (e) => { showTest = e.target.checked; draw(); });
    document.getElementById("ch3-overfit").addEventListener("change", (e) => { showOverfit = e.target.checked; draw(); });

    draw();
  });
})();
