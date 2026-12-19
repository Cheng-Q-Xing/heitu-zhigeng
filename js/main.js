/* ===================================================================
   厚土知耕 · 交互脚本
   说明：原生 JavaScript，无框架
   知识点标注：
     【事件监听】addEventListener 绑定，全部取消内联 onclick
     【事件委托】筛选按钮、卡片、灯箱图统一挂在父级/文档上
     【键盘事件】方向键、Enter、Esc 的可访问性支持
     【DOM 操作】动态创建卡片、切换类名、读取 data-* 属性
     【CSS 过渡】状态交给 class，位移与透明度由 CSS transition 完成
   =================================================================== */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const PAGE = document.body.dataset.page || "";

  /* ============ 导航：移动端展开、吸顶阴影、当前页高亮 ============ */
  function initNav() {
    const toggle = $("#navToggle");
    const nav = $("#nav");

    /* 【事件监听 + DOM 操作】点击按钮切换 .open 类，展开状态由 CSS 控制 */
    if (toggle && nav) {
      toggle.addEventListener("click", () => {
        const open = nav.classList.toggle("open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }

    /* 【DOM 操作】按 body[data-page] 标记当前页，其余页面自动取消高亮 */
    $$("#nav a[data-page]").forEach((a) => {
      if (a.dataset.page === PAGE) a.classList.add("active");
    });

    const header = $(".site-header");
    if (header) {
      const onScroll = () => header.classList.toggle("is-stuck", window.scrollY > 8);
      /* 【事件监听】滚动事件，passive 提升滚动性能 */
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
  }

  /* ============ 首页轮播 ============ */
  function initHero() {
    const hero = $("#hero");
    if (!hero) return;
    const slides = $$(".hero-slide", hero);
    const dots = $$(".hero-dots button", hero);
    const cap = $("#heroCap");
    const caps = [
      "黑土地 · 春耕前的翻耕垄沟",
      "免耕播种 · 秸秆覆盖地表直接播种",
      "无人机植保 · 低空变量施药"
    ];
    let idx = 0;
    let timer = null;

    function show(n) {
      idx = (n + slides.length) % slides.length;
      /* 【DOM 操作】切换类名，透明度与缩放过渡由 CSS 的 transition 完成 */
      slides.forEach((s, i) => s.classList.toggle("is-active", i === idx));
      dots.forEach((d, i) => d.setAttribute("aria-current", i === idx ? "true" : "false"));
      if (cap) cap.textContent = caps[idx] || "";
    }

    function play() {
      stop();
      timer = setInterval(() => show(idx + 1), 6000);   /* 定时器：六秒自动切换 */
    }
    function stop() {
      if (timer) clearInterval(timer);
      timer = null;
    }

    /* 【事件委托】圆点容器上统一监听，用 dataset.index 取目标序号 */
    const dotBox = $(".hero-dots", hero);
    if (dotBox) {
      dotBox.addEventListener("click", (e) => {
        const btn = e.target.closest("button");
        if (!btn) return;
        show(Number(btn.dataset.index));
        play();
      });
    }

    $$(".hero-arrows button", hero).forEach((btn) => {
      btn.addEventListener("click", () => {
        show(idx + Number(btn.dataset.step));
        play();
      });
    });

    /* 【键盘事件】焦点在轮播区域内时，左右键切换图片 */
    hero.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { show(idx - 1); play(); }
      if (e.key === "ArrowRight") { show(idx + 1); play(); }
    });

    /* 鼠标进入暂停，离开继续 */
    hero.addEventListener("mouseenter", stop);
    hero.addEventListener("mouseleave", play);

    show(0);
    play();
  }

  /* ============ 数字滚动 ============ */
  function initCounters() {
    const nums = $$("[data-count]");
    if (!nums.length) return;

    function animate(el) {
      const target = Number(el.dataset.count);
      const decimals = Number(el.dataset.decimals || 0);
      const dur = 1400;
      const start = performance.now();
      function frame(now) {
        const p = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);          /* 缓出，末段放慢 */
        el.textContent = (target * eased).toFixed(decimals);
        if (p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
      /* 兜底：即使动画帧被浏览器节流，也在 1.8 秒后落到最终值 */
      setTimeout(() => {
        if (el.textContent !== target.toFixed(decimals)) {
          el.textContent = target.toFixed(decimals);
        }
      }, dur + 400);
    }

    /* 【事件监听】IntersectionObserver：进入视口再触发，避免无意义计算 */
    if (!("IntersectionObserver" in window)) {
      nums.forEach(animate);
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          animate(en.target);
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.4 });
    nums.forEach((n) => io.observe(n));

    /* 兜底：观察器若未回调，直接播放，避免数字一直停在 0 */
    setTimeout(() => {
      nums.forEach((n) => {
        if (n.textContent === "0" || n.textContent === "0.0") {
          io.unobserve(n);
          animate(n);
        }
      });
    }, 1200);
  }

  /* ============ 图表：全部用 Canvas 手绘 ============ */
  function setupCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || canvas.parentElement.clientWidth;
    const ratio = Number(canvas.dataset.ratio || 0.5);   /* 高宽比 */
    const h = Math.round(w * ratio);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.height = h + "px";
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);             /* 按设备像素比缩放，避免高分屏发虚 */
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }

  function lineChart(canvas, labels, series) {
    const { ctx, w, h } = setupCanvas(canvas);
    const pad = { l: 46, r: 16, t: 18, b: 30 };
    const cw = w - pad.l - pad.r;
    const ch = h - pad.t - pad.b;
    const all = series.flatMap((s) => s.values);
    const max = Math.ceil(Math.max.apply(null, all) / 5) * 5 + 2;
    const min = Math.floor(Math.min.apply(null, all) / 5) * 5 - 2;

    ctx.font = "11px system-ui, sans-serif";
    ctx.lineWidth = 1;

    /* 网格与纵轴刻度 */
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const y = pad.t + (ch * i) / steps;
      ctx.strokeStyle = "#ddd8c6";
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      const val = max - ((max - min) * i) / steps;
      ctx.fillStyle = "#8a8776";
      ctx.textAlign = "right";
      ctx.fillText(val.toFixed(0), pad.l - 8, y + 4);
    }

    /* 横轴标签 */
    const stepX = cw / (labels.length - 1);
    ctx.textAlign = "center";
    labels.forEach((lb, i) => {
      ctx.fillStyle = "#8a8776";
      ctx.fillText(lb, pad.l + stepX * i, h - 8);
    });

    /* 折线与面积 */
    series.forEach((s) => {
      const pts = s.values.map((v, i) => {
        const x = pad.l + stepX * i;
        const y = pad.t + ch * (1 - (v - min) / (max - min));
        return [x, y];
      });
      const grad = ctx.createLinearGradient(0, pad.t, 0, pad.t + ch);
      grad.addColorStop(0, s.color + "55");
      grad.addColorStop(1, s.color + "00");
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.lineTo(pad.l + cw, pad.t + ch);
      ctx.lineTo(pad.l, pad.t + ch);
      ctx.closePath();
      ctx.fillStyle = grad; ctx.fill();

      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.strokeStyle = s.color; ctx.lineWidth = 2.4; ctx.stroke();

      pts.forEach((p) => {
        ctx.beginPath(); ctx.arc(p[0], p[1], 3.4, 0, Math.PI * 2);
        ctx.fillStyle = "#fff"; ctx.fill();
        ctx.strokeStyle = s.color; ctx.lineWidth = 2; ctx.stroke();
      });
    });
  }

  function barChart(canvas, labels, series) {
    const { ctx, w, h } = setupCanvas(canvas);
    const pad = { l: 44, r: 14, t: 16, b: 30 };
    const cw = w - pad.l - pad.r;
    const ch = h - pad.t - pad.b;
    const all = series.flatMap((s) => s.values);
    const max = Math.ceil(Math.max.apply(null, all) / 10) * 10 + 5;

    ctx.font = "11px system-ui, sans-serif";
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (ch * i) / 4;
      ctx.strokeStyle = "#ddd8c6"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      ctx.fillStyle = "#8a8776"; ctx.textAlign = "right";
      ctx.fillText((max - (max * i) / 4).toFixed(0), pad.l - 8, y + 4);
    }

    const groupW = cw / labels.length;
    const barW = Math.min(20, (groupW - 18) / series.length);
    labels.forEach((lb, i) => {
      const gx = pad.l + groupW * i + groupW / 2;
      series.forEach((s, j) => {
        const v = s.values[i];
        const bh = ch * (v / max);
        const x = gx - (barW * series.length) / 2 + barW * j;
        const y = pad.t + ch - bh;
        const grad = ctx.createLinearGradient(0, y, 0, pad.t + ch);
        grad.addColorStop(0, s.color);
        grad.addColorStop(1, s.color + "aa");
        ctx.fillStyle = grad;
        const r = Math.min(4, barW / 2);
        ctx.beginPath();
        ctx.moveTo(x, pad.t + ch);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.lineTo(x + barW - r, y);
        ctx.quadraticCurveTo(x + barW, y, x + barW, y + r);
        ctx.lineTo(x + barW, pad.t + ch);
        ctx.closePath(); ctx.fill();
      });
      ctx.fillStyle = "#8a8776"; ctx.textAlign = "center";
      ctx.fillText(lb, gx, h - 8);
    });
  }

  function donutChart(canvas, labels, values, colors) {
    const { ctx, w, h } = setupCanvas(canvas);
    const cx = w / 2, cy = h / 2;
    const r = Math.min(w, h) / 2 - 12;
    const total = values.reduce((a, b) => a + b, 0);
    let start = -Math.PI / 2;
    values.forEach((v, i) => {
      const end = start + (v / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, start, end);
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = Math.min(30, r * 0.42);
      ctx.lineCap = "butt";
      ctx.stroke();
      start = end;
    });
    ctx.fillStyle = "#1a1a17";
    ctx.textAlign = "center";
    ctx.font = "600 22px system-ui, sans-serif";
    ctx.fillText("38%", cx, cy - 2);
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillStyle = "#8a8776";
    ctx.fillText("长势优地块", cx, cy + 16);
  }

  function initCharts() {
    const drawn = [];

    function drawAll() {
      if ($("#chartOrganic")) lineChart($("#chartOrganic"), CHART_DATA.organic.labels, CHART_DATA.organic.series);
      if ($("#chartFert")) barChart($("#chartFert"), CHART_DATA.fertilizer.labels, CHART_DATA.fertilizer.series);
      if ($("#chartNdvi")) donutChart($("#chartNdvi"), CHART_DATA.ndvi.labels, CHART_DATA.ndvi.values, CHART_DATA.ndvi.colors);
      if ($("#chartYield")) lineChart($("#chartYield"), CHART_DATA.organic.labels, CHART_DATA.organic.series);
    }

    if (!$("#chartOrganic") && !$("#chartFert") && !$("#chartNdvi")) return;

    /* 【事件监听】窗口尺寸变化后重绘，保证图表不拉伸变形 */
    let raf = null;
    window.addEventListener("resize", () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(drawAll);
    });

    /* 首次进入视口再绘制；同时保留直接绘制兜底，避免观察器不触发时图表空白 */
    drawAll();
    window.addEventListener("load", drawAll);
    const target = $("#chartOrganic") || $("#chartFert") || $("#chartNdvi");
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) { drawAll(); io.disconnect(); }
        });
      }, { threshold: 0.2 });
      io.observe(target.parentElement);
    }
    drawn.push(target);
  }

  /* ============ 图片带（走马灯） ============ */
  function buildStrip(node, items) {
    /* 【DOM 操作】按数据生成 figure；复制一份用于无缝循环 */
    const html = items.map((g) => `
      <figure data-zoom="${g.img}" data-title="${g.title}" tabindex="0" title="点击放大">
        <img src="${g.img}" alt="${g.cap}">
        <figcaption>${g.title}</figcaption>
      </figure>`).join("");
    node.innerHTML = html + html;
  }

  function initStrips() {
    const a = $("#stripA");
    const b = $("#stripB");
    if (a) buildStrip(a, GALLERY);
    if (b) buildStrip(b, GALLERY.slice().reverse());
  }

  /* ============ 示范基地：田块拼块、FLIP 重排、档案抽屉 ============ */
  function initBases() {
    const grid = $("#baseGrid");
    if (!grid) return;

    const drawer = $("#baseDrawer");
    const scrim = $("#drawerScrim");
    let currentId = null;

    /* 【DOM 操作】按数据生成拼块，size 字段决定跨几列几行（hero 2×2、wide 2×1、std 1×1） */
    grid.innerHTML = BASES.map((b, i) => `
      <article class="base-card size-${b.size || "std"}" data-mode="${b.mode}" data-id="${b.id}"
               tabindex="0" role="button" aria-label="${b.title}，打开基地档案">
        <div class="ph">
          <img src="${b.img}" alt="${b.title}">
          <span class="badge">${b.mode}</span>
          <span class="code">NO.${String(i + 1).padStart(2, "0")}</span>
        </div>
        <div class="base-body">
          <h3>${b.title}</h3>
          <div class="meta">${b.region} ｜ ${b.meta}</div>
          <p>${b.desc}</p>
          <div class="stats">
            <div><b>${b.soil}</b><span>有机质年变化 g/kg</span></div>
            <div><b>${b.yield}%</b><span>较对照田增产</span></div>
          </div>
        </div>
      </article>`).join("");

    const cards = $$(".base-card", grid);
    const empty = $("#emptyTip");
    const count = $("#baseCount");
    const visible = () => cards.filter((c) => !c.classList.contains("is-hidden"));

    /* 【DOM 操作】FLIP 补间：先记录筛选前的旧位置，布局变化后用 transform 把卡片推回旧位置，
       强制读一次布局（offsetWidth）让浏览器认下起点，再立刻归零交给 CSS 过渡完成动画 */
    function flip(firstRects) {
      visible().forEach((card) => {
        const first = firstRects.get(card.dataset.id);
        if (!first) {
          /* 新出现的卡片：从淡出状态过渡进来 */
          card.classList.add("is-entering");
          void card.offsetWidth;
          card.classList.remove("is-entering");
          return;
        }
        const last = card.getBoundingClientRect();
        const dx = first.left - last.left;
        const dy = first.top - last.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
        card.style.transition = "none";
        card.style.transform = `translate(${dx}px, ${dy}px)`;
        void card.offsetWidth;                 /* 强制重排，确认起始位置已生效 */
        card.style.transition = "";
        card.style.transform = "";
        /* 兜底：万一过渡没有正常播放完，700ms 后强制落到最终位置 */
        setTimeout(() => {
          card.style.transition = "none";
          card.style.transform = "";
          void card.offsetWidth;
          card.style.transition = "";
        }, 700);
      });
    }

    function apply(mode) {
      /* 第一步：记录即将变化的卡片位置 */
      const firstRects = new Map();
      cards.forEach((c) => {
        if (!c.classList.contains("is-hidden")) firstRects.set(c.dataset.id, c.getBoundingClientRect());
      });

      /* 第二步：切换显示状态，触发一次布局变化 */
      let shown = 0;
      cards.forEach((c) => {
        const ok = mode === "全部" || c.dataset.mode === mode;
        c.classList.toggle("is-hidden", !ok);
        if (ok) shown++;
      });

      if (empty) empty.classList.toggle("show", shown === 0);
      if (count) count.textContent = shown;
      /* 只剩一两块时切成大图排布，避免网格留下大片空洞 */
      grid.classList.toggle("sparse", shown > 0 && shown <= 2);

      /* 第三步：补间回放 */
      flip(firstRects);

      /* 抽屉里正看着的基地被筛掉了，就收起来 */
      if (currentId && !visible().some((c) => c.dataset.id === currentId)) closeDrawer();
      else if (drawer && drawer.classList.contains("open")) updateNav();
    }

    /* 【事件委托】筛选按钮统一挂在 .filters 上，动态增删按钮也不用重新绑定 */
    const bar = $("#filters");
    if (bar) {
      bar.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-mode]");
        if (!btn) return;
        $$("button[data-mode]", bar).forEach((b) => b.setAttribute("aria-pressed", "false"));
        btn.setAttribute("aria-pressed", "true");
        apply(btn.dataset.mode);
      });
    }

    /* 【键盘事件】按几何方位找最近的一张，拼块大小不一样也不会跳错 */
    function nearest(from, key, list) {
      const base = from.getBoundingClientRect();
      const cx = base.left + base.width / 2;
      const cy = base.top + base.height / 2;
      let best = null;
      let bestScore = Infinity;
      list.forEach((c) => {
        if (c === from) return;
        const r = c.getBoundingClientRect();
        const dx = r.left + r.width / 2 - cx;
        const dy = r.top + r.height / 2 - cy;
        let ok = false;
        let dist = 0;
        if (key === "ArrowRight") { ok = dx > 4; dist = dx + Math.abs(dy) * 2; }
        if (key === "ArrowLeft") { ok = dx < -4; dist = -dx + Math.abs(dy) * 2; }
        if (key === "ArrowDown") { ok = dy > 4; dist = dy + Math.abs(dx) * 2; }
        if (key === "ArrowUp") { ok = dy < -4; dist = -dy + Math.abs(dx) * 2; }
        if (ok && dist < bestScore) { bestScore = dist; best = c; }
      });
      return best;
    }

    grid.addEventListener("keydown", (e) => {
      const cur = e.target.closest(".base-card");
      if (!cur) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "ArrowUp") {
        const next = nearest(cur, e.key, visible());
        if (next) { e.preventDefault(); next.focus(); }
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openBase(cur.dataset.id);
      }
    });

    /* 【事件委托】点击任意卡片打开右侧档案 */
    grid.addEventListener("click", (e) => {
      const card = e.target.closest(".base-card");
      if (card) openBase(card.dataset.id);
    });

    /* ---------- 档案抽屉 ---------- */
    function openBase(id) {
      const b = BASES.find((x) => x.id === id);
      if (!b || !drawer) return;
      currentId = id;
      $("#drawerImg").src = b.img;
      $("#drawerImg").alt = b.title;
      $("#drawerMode").textContent = b.mode;
      $("#drawerTitle").textContent = b.title;
      $("#drawerMeta").textContent = `${b.region} ｜ ${b.meta}`;
      $("#drawerDesc").textContent = b.desc;
      $("#drawerSoil").textContent = b.soil;
      $("#drawerYield").textContent = b.yield + "%";
      drawer.classList.add("open");
      scrim.classList.add("open");
      document.body.style.overflow = "hidden";
      updateNav();
      $("#drawerClose").focus({ preventScroll: true });
    }

    function closeDrawer() {
      if (!drawer) return;
      const back = cards.find((c) => c.dataset.id === currentId);
      drawer.classList.remove("open");
      scrim.classList.remove("open");
      document.body.style.overflow = "";
      currentId = null;
      if (back) back.focus({ preventScroll: true });
    }

    /* 在可见基地之间循环切换 */
    function step(dir) {
      const list = visible().map((c) => c.dataset.id);
      if (!list.length) return;
      let i = list.indexOf(currentId);
      i = (i + dir + list.length) % list.length;
      openBase(list[i]);
    }

    function updateNav() {
      const list = visible().map((c) => c.dataset.id);
      const i = Math.max(0, list.indexOf(currentId));
      const idx = $("#drawerIdx");
      if (idx) idx.textContent = `${String(i + 1).padStart(2, "0")} / ${String(list.length).padStart(2, "0")}`;
      const prev = $("#drawerPrev");
      const next = $("#drawerNext");
      if (prev) prev.disabled = list.length < 2;
      if (next) next.disabled = list.length < 2;
    }

    $("#drawerClose").addEventListener("click", closeDrawer);
    if (scrim) scrim.addEventListener("click", closeDrawer);
    $("#drawerPrev").addEventListener("click", () => step(-1));
    $("#drawerNext").addEventListener("click", () => step(1));

    /* 【键盘事件】抽屉打开时：Esc 关闭，左右键换基地 */
    document.addEventListener("keydown", (e) => {
      if (!drawer || !drawer.classList.contains("open")) return;
      if (e.key === "Escape") { e.preventDefault(); closeDrawer(); }
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    });

    apply("全部");
  }

  /* ============ 折叠面板 ============ */
  function initAccordion() {
    const acc = $("#acc");
    if (!acc) return;

    acc.addEventListener("click", (e) => {
      const head = e.target.closest(".acc-head");
      if (!head) return;
      const item = head.parentElement;
      const body = $(".acc-body", item);
      const isOpen = item.classList.contains("open");

      /* 单开模式：先关掉其它项，再展开当前项 */
      $$(".acc-item", acc).forEach((it) => {
        it.classList.remove("open");
        $(".acc-body", it).style.maxHeight = null;
        $(".acc-head", it).setAttribute("aria-expanded", "false");
      });

      if (!isOpen) {
        item.classList.add("open");
        body.style.maxHeight = body.scrollHeight + "px";   /* 【CSS 过渡】max-height 平滑展开 */
        head.setAttribute("aria-expanded", "true");
      }
    });
  }

  /* ============ 页签（知耕课堂） ============ */
  function initTabs() {
    const wrap = $("#lessonTabs");
    if (!wrap) return;
    const tabs = $$(".tab", wrap);
    const panels = $$(".tab-panel");

    function select(i) {
      tabs.forEach((t, k) => {
        const on = k === i;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach((p, k) => p.classList.toggle("is-active", k === i));
    }

    wrap.addEventListener("click", (e) => {
      const tab = e.target.closest(".tab");
      if (!tab) return;
      select(tabs.indexOf(tab));
      tab.focus();
    });

    /* 【键盘事件】左右键在页签之间切换，符合无障碍习惯 */
    wrap.addEventListener("keydown", (e) => {
      const cur = document.activeElement;
      const i = tabs.indexOf(cur);
      if (i < 0) return;
      if (e.key === "ArrowRight") { const n = (i + 1) % tabs.length; select(n); tabs[n].focus(); e.preventDefault(); }
      if (e.key === "ArrowLeft") { const n = (i - 1 + tabs.length) % tabs.length; select(n); tabs[n].focus(); e.preventDefault(); }
    });

    select(0);
  }

  /* ============ 两个小计算器（learn 页） ============ */
  function initCalc() {
    /* 计算器一：秸秆还田量估算 */
    const yieldRange = $("#calcYield");
    if (yieldRange) {
      const areaRange = $("#calcArea");
      const outY = $("#outYield");
      const outA = $("#outArea");
      const res = $("#calcRes");
      const note = $("#calcNote");

      function update() {
        const y = Number(yieldRange.value);      /* 亩产 kg */
        const a = Number(areaRange.value);       /* 面积 亩 */
        const straw = y * 1.1;                   /* 籽粒与秸秆比按 1 : 1.1 估算 */
        const total = (straw * a) / 1000;        /* 吨 */
        const carbon = total * 0.45;             /* 秸秆含碳约 45% */
        outY.textContent = y + " kg/亩";
        outA.textContent = a + " 亩";
        res.innerHTML = `${total.toFixed(1)}<small>吨秸秆还田</small>`;
        note.textContent = `按草谷比 1 : 1.1 折算，约相当于固碳 ${carbon.toFixed(1)} 吨；若全部焚烧，这部分碳将直接排入大气。`;
      }
      /* 【事件监听】input 事件实时响应拖动，而不是等松手 */
      yieldRange.addEventListener("input", update);
      areaRange.addEventListener("input", update);
      update();
    }

    /* 计算器二：变量施肥节肥测算 */
    const nRange = $("#calcN");
    if (nRange) {
      const areaRange = $("#calcNArea");
      const outN = $("#outN");
      const outNA = $("#outNArea");
      const res = $("#calcNRes");
      const note = $("#calcNNote");

      function update() {
        const n = Number(nRange.value);       /* 当前亩施纯氮 kg */
        const a = Number(areaRange.value);    /* 面积 亩 */
        const save = n * 0.36;                /* 示范田平均节肥 36% */
        const totalSave = (save * a) / 1000;  /* 吨 */
        outN.textContent = n + " kg/亩";
        outNA.textContent = a + " 亩";
        res.innerHTML = `${totalSave.toFixed(2)}<small>吨纯氮可减</small>`;
        note.textContent = `按亩施纯氮 ${n} kg、节肥 36% 估算，${a} 亩地可少用纯氮 ${totalSave.toFixed(2)} 吨，折合尿素约 ${(totalSave / 0.46).toFixed(2)} 吨。`;
      }
      nRange.addEventListener("input", update);
      areaRange.addEventListener("input", update);
      update();
    }
  }

/* ============ 影像短片：章节跳转 ============ */
  function initFilm() {
    const v = $("#archiveFilm");
    if (!v) return;
    const btns = $$("#filmChapters button");
    btns.forEach((b) => b.addEventListener("click", () => {
      v.currentTime = Number(b.dataset.t);
      v.play().catch(() => {});
    }));
    v.addEventListener("timeupdate", () => {
      const t = v.currentTime;
      let k = 0;
      btns.forEach((b, i) => { if (t >= Number(b.dataset.t)) k = i; });
      btns.forEach((b, i) => b.classList.toggle("on", i === k));
    });
  }

/* ============ 影像档案：取景器、看点、胶片条 ============ */
  function initViewfinder() {
    const stage = $("#viewer");
    if (!stage || typeof GALLERY === "undefined") return;

    const img = $("#viewerImg"), no = $("#vNo"), title = $("#vTitle"), place = $("#vPlace"),
      cap = $("#viewerCap"), count = $("#vCount"), spots = $("#spots"), film = $("#film"), card = $("#spotCard");
    const pad = (n) => String(n).padStart(2, "0");
    const spotsList = () => $$(".spot", spots);
    let idx = 0;
    let pinned = null;

    /* 【DOM 操作】按 GALLERY 生成胶片条；每格带编号与穿孔 */
    film.innerHTML = GALLERY.map((g, i) => `
      <button class="film-item" role="tab" aria-selected="${i === 0}" data-i="${i}" aria-label="${g.title}" title="${g.title}">
        <img src="${g.img}" alt="${g.title}"><b>${pad(i + 1)}</b>
      </button>`).join("");

    function hideCard() {
      card.classList.remove("show");
      pinned = null;
      spotsList().forEach((s) => s.setAttribute("aria-expanded", "false"));
    }

    function showCard(btn) {
      const x = Number(btn.dataset.x), y = Number(btn.dataset.y);
      card.textContent = btn.dataset.t;
      card.style.left = x + "%";
      card.style.top = y + "%";
      card.classList.toggle("flip-x", x > 56);
      card.classList.toggle("flip-y", y > 58);
      card.classList.add("show");
      spotsList().forEach((s) => s.setAttribute("aria-expanded", String(s === btn)));
      pinned = btn;
    }

    function render(scroll) {
      const g = GALLERY[idx];
      img.src = g.img;
      img.alt = g.cap;
      img.dataset.zoom = g.img;
      img.dataset.title = g.title + " · " + g.cap;
      no.textContent = "NO." + pad(idx + 1);
      title.textContent = g.title;
      place.textContent = g.place || "";
      cap.textContent = g.cap;
      count.textContent = pad(idx + 1) + " / " + pad(GALLERY.length);

      /* 【DOM 操作】图上看点按百分比绝对定位，跟着图片缩放 */
      spots.innerHTML = (g.focus || []).map((f, j) => `
        <button class="spot" style="left:${f.x}%;top:${f.y}%" data-x="${f.x}" data-y="${f.y}" data-t="${f.t}"
                aria-expanded="false" aria-label="看点 ${j + 1}：${f.t}"><i></i></button>`).join("");
      hideCard();

      const active = $('.film-item[aria-selected="true"]', film);
      $$(".film-item", film).forEach((b, i) => b.setAttribute("aria-selected", String(i === idx)));
      if (scroll && active) active.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    }

    function go(n) {
      idx = (n + GALLERY.length) % GALLERY.length;
      render(true);
    }

    film.addEventListener("click", (e) => {
      const b = e.target.closest(".film-item");
      if (b) { idx = Number(b.dataset.i); render(true); }
    });

    if ($("#vPrev")) $("#vPrev").addEventListener("click", () => go(idx - 1));
    if ($("#vNext")) $("#vNext").addEventListener("click", () => go(idx + 1));

    spots.addEventListener("click", (e) => {
      const b = e.target.closest(".spot");
      if (!b) return;
      if (pinned === b) hideCard(); else showCard(b);
    });
    spots.addEventListener("mouseover", (e) => {
      const b = e.target.closest(".spot");
      if (b && !pinned) showCard(b);
    });
    spots.addEventListener("mouseout", (e) => {
      const b = e.target.closest(".spot");
      if (b && !pinned) card.classList.remove("show");
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".spot") && !e.target.closest("#spotCard")) hideCard();
    });

    /* 【键盘事件】← → 翻片；灯箱打开时交给灯箱处理 */
    document.addEventListener("keydown", (e) => {
      if (e.target.matches("input, textarea, select")) return;
      if ($("#lightbox") && $("#lightbox").classList.contains("show")) return;
      if (e.key === "ArrowLeft") go(idx - 1);
      if (e.key === "ArrowRight") go(idx + 1);
    });

    render(false);
  }

  /* ============ 灯箱（暗房） ============ */
  function initLightbox() {
    const lb = $("#lightbox");
    if (!lb) return;
    const img = $("img", lb);
    const cap = $(".cap", lb);
    const counter = $("#lbCount");
    let items = null;
    let at = 0;

    /* 影像档案页按 GALLERY 顺序连播，其余页面只放大单张 */
    function sourceList() {
      if ($("#viewerImg") && typeof GALLERY !== "undefined") {
        return GALLERY.map((g) => ({ src: g.img, cap: g.title + " · " + g.cap }));
      }
      return null;
    }

    function paint() {
      const it = items[at];
      img.src = it.src;
      img.alt = it.cap;
      if (cap) cap.textContent = it.cap;
      if (counter) counter.textContent = String(at + 1).padStart(2, "0") + " / " + String(items.length).padStart(2, "0");
      lb.classList.toggle("single", items.length < 2);
    }

    function step(d) {
      if (!items) return;
      at = (at + d + items.length) % items.length;
      paint();
    }

    function open(src, t) {
      items = sourceList();
      if (items) {
        const i = items.findIndex((it) => it.src === src);
        at = i >= 0 ? i : 0;
        paint();
      } else {
        img.src = src;
        img.alt = t;
        if (cap) cap.textContent = t;
        lb.classList.add("single");
      }
      lb.classList.add("show");
      document.body.style.overflow = "hidden";
    }

    function close() {
      lb.classList.remove("show");
      document.body.style.overflow = "";
    }

    /* 【事件委托】文档级监听，图带、取景器、其他页面的图片都能复用 */
    document.addEventListener("click", (e) => {
      if (e.target.closest("#lightbox .lb-nav.next")) { step(1); return; }
      if (e.target.closest("#lightbox .lb-nav.prev")) { step(-1); return; }

      const trigger = e.target.closest("[data-zoom]");
      if (trigger && !e.target.closest("#lightbox")) {
        open(trigger.dataset.zoom, trigger.dataset.title || "");
        return;
      }
      if (e.target.closest("#lightbox .close") || e.target === lb) close();
    });

    /* 【键盘事件】Esc 关闭；← → 在暗房里翻片 */
    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("show")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    });
  }

  /* ============ 表单校验 + 作业回执 ============ */
  function initForm() {
    const form = $("#applyForm");
    if (!form) return;
    const msg = $("#formMsg");

    function tip(text, ok) {
      if (!msg) return;
      msg.textContent = text;
      msg.className = "form-msg " + (ok ? "ok" : "err");
    }

    /* 回执单：校验通过后把表单内容整理成一张可打印的回执 */
    const modal = $("#receiptModal");
    const rcList = $("#rcList");
    const rcNo = $("#rcNo");
    let lastFocus = null;

    const TYPE_TEXT = { tech: "技术指导", data: "数据服务", base: "基地共建", visit: "研学参观" };
    const NEED_TEXT = { notill: "免耕播种作业", soil: "测土配方", monitor: "墒情监测", drone: "无人机植保", train: "现场培训" };
    const escapeHTML = (s) => String(s).replace(/[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    function openReceipt(data) {
      if (!modal || !rcList || !rcNo) return;
      rcNo.textContent = data.no;
      rcList.innerHTML = data.rows
        .map(([k, v]) => `<div><dt>${escapeHTML(k)}</dt><dd>${escapeHTML(v)}</dd></div>`)
        .join("");
      lastFocus = document.activeElement;
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      const printBtn = $("#rcPrint");
      if (printBtn) printBtn.focus({ preventScroll: true });
    }

    function closeReceipt() {
      if (!modal || modal.hidden) return;
      modal.hidden = true;
      document.body.style.overflow = "";
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }

    if (modal) {
      modal.querySelectorAll("[data-receipt-close]").forEach((el) => el.addEventListener("click", closeReceipt));
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !modal.hidden) closeReceipt();
      });
      const printBtn = $("#rcPrint");
      if (printBtn) printBtn.addEventListener("click", () => window.print());
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();                      /* 纯静态站点：拦截默认提交 */

      const name = $("#name").value.trim();
      const org = $("#org").value.trim();
      const phone = $("#phone").value.trim();
      const area = $("#area").value;
      const date = $("#visitDate").value;
      const type = form.querySelector('input[name="type"]:checked');
      const needs = form.querySelectorAll('input[name="need"]:checked');

      if (name.length < 2) { tip("请填写申请人姓名，至少 2 个字。", false); $("#name").focus({preventScroll:true}); return; }
      if (org.length < 2) { tip("请填写合作社或单位名称。", false); $("#org").focus({preventScroll:true}); return; }
      if (!/^1[3-9]\d{9}$/.test(phone)) { tip("请填写 11 位有效手机号，便于农技员回电。", false); $("#phone").focus({preventScroll:true}); return; }
      if (!area || Number(area) <= 0) { tip("请填写计划服务面积（亩）。", false); $("#area").focus({preventScroll:true}); return; }
      if (!type) { tip("请选择合作类型。", false); return; }
      if (!date) { tip("请选择希望的到田日期。", false); $("#visitDate").focus({preventScroll:true}); return; }
      if (needs.length === 0) { tip("请至少勾选一项需要的服务。", false); return; }

      /* 编号规则：HD + 年月日 + 4 位尾号，答辩时可解释成“日期 + 顺序码” */
      const now = new Date();
      const pad = (n) => String(n).padStart(2, "0");
      const day = String(now.getFullYear()).slice(2) + pad(now.getMonth() + 1) + pad(now.getDate());
      const no = "HD-" + day + "-" + String(Date.now()).slice(-4);

      const needText = Array.from(needs).map((el) => NEED_TEXT[el.value] || el.value).join("、");

      openReceipt({
        no,
        rows: [
          ["申请人 / 单位", name + " · " + org],
          ["回电号码", phone.replace(/(\d{3})\d{4}(\d{4})/, "$1****$2")],
          ["计划服务面积", area + " 亩"],
          ["合作类型", TYPE_TEXT[type.value] || type.value],
          ["希望的到田日期", date],
          ["需要服务", needText],
          ["受理时间", `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`]
        ]
      });
      tip(`提交成功，申请编号 ${no}。回执已生成，可关闭或打印留存。`, true);
      form.reset();
    });

    /* 【事件监听】重置按钮同时清除提示 */
    const resetBtn = $("#resetBtn");
    if (resetBtn) resetBtn.addEventListener("click", () => { msg.className = "form-msg"; msg.textContent = ""; });
  }

  /* ============ 滚动进场 + 返回顶部 ============ */
  function initReveal() {
    const items = $$(".reveal");
    if (!items.length) return;

    /* 浏览器不支持 IntersectionObserver 时直接显示，避免整页空白 */
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("in"));
      return;
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach((el) => io.observe(el));

    /* 兜底：若 1.2 秒内一个都没进场，说明观察器未生效，统一显示 */
    setTimeout(() => {
      if ($(".reveal.in")) return;
      items.forEach((el) => { el.classList.add("in"); io.unobserve(el); });
    }, 1200);
  }

  function initBackTop() {
    const btn = $("#backTop");
    if (!btn) return;
    const onScroll = () => btn.classList.toggle("show", window.scrollY > 460);
    window.addEventListener("scroll", onScroll, { passive: true });
    btn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    onScroll();
  }

  function initYear() {
    $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
  }

  /* ============ 卡片翻转：触屏点击切换，键盘 Enter/空格 ============ */
  function initFlips() {
    const cards = $$(".flip");
    if (!cards.length) return;
    const noHover = window.matchMedia("(hover: none)").matches;

    cards.forEach((card) => {
      card.setAttribute("role", "button");
      card.setAttribute("aria-pressed", "false");

      card.addEventListener("click", (e) => {
        if (e.target.closest("a")) return; /* 背面链接照常跳转 */
        /* 有 hover 的设备上悬停即翻，点击用于固定住背面 */
        card.classList.toggle("is-flipped");
        card.setAttribute("aria-pressed", card.classList.contains("is-flipped") ? "true" : "false");
      });

      card.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        card.classList.toggle("is-flipped");
        card.setAttribute("aria-pressed", card.classList.contains("is-flipped") ? "true" : "false");
      });

      /* 指针移出时清掉固定状态，避免和 hover 打架 */
      if (!noHover) {
        card.addEventListener("mouseleave", () => {
          card.classList.remove("is-flipped");
          card.setAttribute("aria-pressed", "false");
        });
      }
    });
  }

  /* ============ 七棱柱：七个侧面 = 七项技术，可按钮/圆点/键盘/拖拽旋转 ============ */
  function initPrism() {
    const stage = $("#prismStage");
    const prism = $("#prism");
    if (!stage || !prism) return;
    const faces = $$(".prism-face", prism);
    const dots = $$("#prismDots button", stage.parentNode);
    const n = faces.length;
    if (!n) return;
    const step = 360 / n;
    let idx = 0;

    const setDeg = (deg) => prism.style.setProperty("--ry", deg + "deg");

    function go(i, animate) {
      idx = ((i % n) + n) % n;
      prism.classList.toggle("dragging", animate === false);
      setDeg(-idx * step);
      faces.forEach((f, k) => f.classList.toggle("is-on", k === idx));
      dots.forEach((d, k) => d.setAttribute("aria-current", k === idx ? "true" : "false"));
    }
    go(0, false);

    const prev = $("#prismPrev");
    const next = $("#prismNext");
    if (prev) prev.addEventListener("click", () => go(idx - 1));
    if (next) next.addEventListener("click", () => go(idx + 1));
    dots.forEach((d) => d.addEventListener("click", () => go(+d.dataset.i)));

    stage.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); go(idx - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); go(idx + 1); }
    });

    /* 拖拽旋转：松手后吸附到最近一面 */
    let dragging = false, startX = 0, moved = 0;
    stage.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button, a")) return;
      dragging = true; startX = e.clientX; moved = 0;
      prism.classList.add("dragging");
      stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      moved = e.clientX - startX;
      setDeg(-idx * step + moved * 0.35);
    });
    const release = () => {
      if (!dragging) return;
      dragging = false;
      prism.classList.remove("dragging");
      go(idx - Math.round(moved / 110));
    };
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);
  }

  /* ============ 按页面分流初始化 ============ */
  document.addEventListener("DOMContentLoaded", () => {
    const safe = (fn) => { try { fn(); } catch (e) { console.error("[init]", fn.name, e); } };
    safe(initNav);
    safe(initReveal);
    safe(initBackTop);
    safe(initYear);
    safe(initStrips);
    safe(initLightbox);
    safe(initFlips);

    if (PAGE === "home") { safe(initHero); safe(initCounters); safe(initCharts); }
    if (PAGE === "data") { safe(initCharts); safe(initCounters); }
    if (PAGE === "bases") { safe(initBases); }
    if (PAGE === "tech") { safe(initPrism); safe(initAccordion); }
    if (PAGE === "learn") { safe(initTabs); safe(initCalc); }
    if (PAGE === "join") { safe(initForm); }
    if (PAGE === "gallery") { safe(initFilm); safe(initViewfinder); }
  });
})();