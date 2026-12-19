(function () {
  const STORAGE_KEY = "ai_lab_progress_v1";

  const CHAPTER_META = [
    { id: 1, short: "1. Slopes", title: "Slopes & Straight Lines (y = mx + b)", summary: "Linear models as marginal pricing rules using home square footage." },
    { id: 2, short: "2. Weights & Bias", title: "From Algebra to ML (y = wx + b)", summary: "Hedonic home pricing, vectors, dot products, and matrix multiplication." },
    { id: 3, short: "3. Training & Split", title: "Training, Calculus & Train/Test Split", summary: "MSE loss, partial derivatives, gradient descent, and overfitting." },
    { id: 4, short: "4. Transformers", title: "The Transformer Architecture (GPT)", summary: "Embeddings, Q/K/V self-attention, and stacked prediction layers." },
    { id: 5, short: "5. Tokens", title: "How Chatbots Predict Tokens", summary: "Subword tokenization, logits, softmax temperature, and autoregressive loops." },
    { id: 6, short: "6. Context", title: "Context Windows & Prompts", summary: "System vs. User roles, token budgets, and why models forget." },
    { id: 7, short: "7. Agents & MCP", title: "Agents, Tools & MCP", summary: "ReAct reasoning loops, function calling, and the USB-C plugboard." },
    { id: 8, short: "8. Personal Agents", title: "Personal Agents at Work & Home", summary: "Morning briefs, instant dashboards, triggers, and human-in-the-loop safety." }
  ];

  // Realistic sample home pricing dataset: sqFt (in 1000s), beds, walkScore (0-10), price ($k), split
  const HOMES_DATA = [
    { id: 1,  sq: 1.1, beds: 2, walk: 6, price: 295, split: "train" },
    { id: 2,  sq: 1.3, beds: 2, walk: 8, price: 350, split: "train" },
    { id: 3,  sq: 1.4, beds: 3, walk: 5, price: 340, split: "train" },
    { id: 4,  sq: 1.6, beds: 3, walk: 7, price: 410, split: "test"  },
    { id: 5,  sq: 1.7, beds: 3, walk: 4, price: 380, split: "train" },
    { id: 6,  sq: 1.8, beds: 3, walk: 9, price: 465, split: "train" },
    { id: 7,  sq: 2.0, beds: 3, walk: 6, price: 455, split: "train" },
    { id: 8,  sq: 2.1, beds: 4, walk: 7, price: 495, split: "test"  },
    { id: 9,  sq: 2.2, beds: 4, walk: 5, price: 485, split: "train" },
    { id: 10, sq: 2.4, beds: 4, walk: 8, price: 560, split: "train" },
    { id: 11, sq: 2.5, beds: 4, walk: 6, price: 540, split: "train" },
    { id: 12, sq: 2.7, beds: 4, walk: 9, price: 615, split: "test"  },
    { id: 13, sq: 2.8, beds: 5, walk: 7, price: 610, split: "train" },
    { id: 14, sq: 3.0, beds: 4, walk: 6, price: 635, split: "train" },
    { id: 15, sq: 3.2, beds: 5, walk: 8, price: 705, split: "train" },
    { id: 16, sq: 3.4, beds: 5, walk: 5, price: 685, split: "test"  }
  ];

  function loadProgress() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { done: [], showMath: true };
    } catch {
      return { done: [], showMath: true };
    }
  }

  function saveProgress(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  const state = {
    currentChapter: 0, // 0 = Home
    progress: loadProgress(),
    renderers: {}
  };

  function applyMathMode() {
    document.body.classList.toggle("hide-math", !state.progress.showMath);
    const btn = document.getElementById("btn-math-toggle");
    if (btn) {
      btn.classList.toggle("on", state.progress.showMath);
      btn.innerHTML = `<span>∑ Math Recaps: ${state.progress.showMath ? "ON" : "OFF"}</span>`;
    }
  }

  function markDone(chapterId) {
    if (!state.progress.done.includes(chapterId)) {
      state.progress.done.push(chapterId);
      saveProgress(state.progress);
      renderNav();
    }
  }

  function renderNav() {
    const nav = document.getElementById("nav-trail");
    nav.innerHTML = CHAPTER_META.map((ch) => {
      const isActive = state.currentChapter === ch.id;
      const isDone = state.progress.done.includes(ch.id);
      return `<button class="step-pill ${isActive ? "active" : ""} ${isDone ? "done" : ""}" data-ch="${ch.id}">
        ${isDone ? "✓ " : ""}${ch.short}
      </button>`;
    }).join("");

    nav.querySelectorAll(".step-pill").forEach((btn) => {
      btn.addEventListener("click", () => goTo(Number(btn.dataset.ch)));
    });
  }

  function renderHome() {
    const root = document.getElementById("app-root");
    root.innerHTML = `
      <div class="card">
        <div class="chapter-kicker">Interactive Curriculum · Local Chrome Edition</div>
        <h1 class="chapter-title">How AI Actually Works: From Slopes to Personal Agents</h1>
        <p class="chapter-hook">
          An interactive lab connecting <strong>linear regression &amp; calculus</strong> to <strong>GPT transformers, tokens, prompts, MCP, and everyday personal agents</strong>—built around a running <strong>Home Pricing</strong> example.
        </p>

        <div style="margin: 18px 0;">
          <img src="assets/hero-illustration.svg" alt="From slopes to transformers to personal agents" style="width:100%; max-height: 210px; object-fit: contain; border-radius: 12px; border: 1px solid var(--border);" />
        </div>

        <div class="legend-row">
          <span class="badge badge-input">Blue: Inputs / Features (x)</span>
          <span class="badge badge-weight">Amber: Weights / Slope / Attention (w, m)</span>
          <span class="badge badge-bias">Purple: Bias / Baseline / System Prompt (b)</span>
          <span class="badge badge-loss">Red: Error / MSE Loss</span>
          <span class="badge badge-output">Teal: Predictions / Tool Results (ŷ)</span>
        </div>

        <div style="margin-top: 18px; display:flex; gap:10px; flex-wrap:wrap;">
          <button class="btn btn-primary" id="start-ch1">Start at Chapter 1 →</button>
          <button class="btn" id="jump-ch8">Jump to Personal Agents (Ch. 8)</button>
        </div>
      </div>

      <div class="chapter-grid">
        ${CHAPTER_META.map((ch) => {
          const done = state.progress.done.includes(ch.id);
          return `
            <button class="chapter-card" data-ch="${ch.id}">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                <span class="chapter-kicker" style="margin:0;">Chapter ${ch.id}</span>
                ${done ? `<span class="badge badge-output">Completed</span>` : ""}
              </div>
              <div style="font-weight:700; font-size:1.02rem; margin-bottom:6px;">${ch.title}</div>
              <div style="font-size:0.86rem; color:var(--text-muted);">${ch.summary}</div>
            </button>
          `;
        }).join("")}
      </div>
    `;

    document.getElementById("start-ch1").addEventListener("click", () => goTo(1));
    document.getElementById("jump-ch8").addEventListener("click", () => goTo(8));
    root.querySelectorAll(".chapter-card").forEach((c) => {
      c.addEventListener("click", () => goTo(Number(c.dataset.ch)));
    });
  }

  function renderFooter(chapterId) {
    const prev = chapterId > 1 ? `<button class="btn" id="nav-prev">← Chapter ${chapterId - 1}</button>` : `<button class="btn" id="nav-home">← Overview</button>`;
    const next = chapterId < 8
      ? `<button class="btn btn-primary" id="nav-next">Mark Done &amp; Next: Chapter ${chapterId + 1} →</button>`
      : `<button class="btn btn-primary" id="nav-finish">✓ Complete Lab &amp; Return Home</button>`;

    const footer = document.createElement("div");
    footer.className = "chapter-footer";
    footer.innerHTML = `${prev}${next}`;
    document.getElementById("app-root").appendChild(footer);

    const pBtn = document.getElementById("nav-prev");
    if (pBtn) pBtn.addEventListener("click", () => goTo(chapterId - 1));
    const hBtn = document.getElementById("nav-home");
    if (hBtn) hBtn.addEventListener("click", () => goTo(0));
    const nBtn = document.getElementById("nav-next");
    if (nBtn) nBtn.addEventListener("click", () => { markDone(chapterId); goTo(chapterId + 1); });
    const fBtn = document.getElementById("nav-finish");
    if (fBtn) fBtn.addEventListener("click", () => { markDone(chapterId); goTo(0); });
  }

  function goTo(chapterId) {
    state.currentChapter = chapterId;
    window.scrollTo({ top: 0, behavior: "smooth" });
    renderNav();
    const root = document.getElementById("app-root");
    if (chapterId === 0) {
      renderHome();
      return;
    }
    const renderer = state.renderers[chapterId];
    if (renderer) {
      root.innerHTML = "";
      renderer(root);
      renderFooter(chapterId);
    } else {
      root.innerHTML = `<div class="card">Chapter ${chapterId} is loading...</div>`;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("btn-home").addEventListener("click", () => goTo(0));
    document.getElementById("btn-math-toggle").addEventListener("click", () => {
      state.progress.showMath = !state.progress.showMath;
      saveProgress(state.progress);
      applyMathMode();
    });
    applyMathMode();
    goTo(0);
  });

  window.AI_LAB = {
    HOMES_DATA,
    CHAPTER_META,
    registerChapter(id, fn) {
      state.renderers[id] = fn;
    },
    markDone,
    goTo
  };
})();
