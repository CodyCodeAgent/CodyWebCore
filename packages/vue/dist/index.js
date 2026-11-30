import { defineComponent as X, ref as P, watch as ae, nextTick as ne, onMounted as ue, onBeforeUnmount as me, openBlock as i, createElementBlock as d, withModifiers as ce, createElementVNode as u, createCommentVNode as D, computed as O, Fragment as R, createVNode as N, reactive as Pe, toDisplayString as $, renderList as _, createTextVNode as se, normalizeClass as pe, withDirectives as Me, withKeys as _e, vModelDynamic as je, renderSlot as oe, unref as B, h as ie, useId as Ve, createBlock as ye, vShow as We, shallowRef as He, getCurrentScope as Ke, onScopeDispose as Ne } from "vue";
import { parseAttachmentText as re, attachmentDownloadUrl as ke, composerHasContent as Ge, isImageAttachment as be, removeComposerTrigger as Qe, findComposerTrigger as Ze } from "@codycodeagent/cody-web-core/composer";
import { buildApprovalRiskSummary as Xe, toolStatusTone as he, buildToolOutputPreview as Ye, isToolOutputTruncated as Je, toolOutputToggleLabel as et } from "@codycodeagent/cody-web-core/presentation";
import De from "dompurify";
import tt from "markdown-it";
import ot from "markdown-it-footnote";
import at from "markdown-it-task-lists";
import { conversationFeedFromState as nt, formatTurnDuration as st, createConversationState as de } from "@codycodeagent/cody-web-core/conversation";
import { createConversationController as lt } from "@codycodeagent/cody-web-core/client";
const Y = {
  zoomOut: "缩小",
  fit: "适应",
  zoomIn: "放大",
  source: "源码",
  fullscreen: "全屏",
  rendering: (e) => `正在渲染 ${e}…`,
  diagramAria: (e) => `${e} 技术图`,
  wrap: "换行",
  scroll: "滚动",
  copy: "复制",
  save: "保存",
  dataTable: "数据表格",
  copyCsv: "复制 CSV",
  openFile: (e) => `打开 ${e}`,
  lineCount: (e) => `${String(e)} 行`,
  expandCode: (e) => `展开全部 · 共 ${String(e)} 行`,
  collapseCode: "收起代码"
}, I = new tt({ breaks: !0, html: !1, linkify: !0, typographer: !1 }), it = I.validateLink;
I.validateLink = (e) => it(e) || !!fe(e);
I.use(at, { enabled: !1, label: !0, labelAfter: !0 });
I.use(ot);
function V(e, o) {
  return `<button type="button" class="markdown-tool-button" data-markdown-action="${e}" aria-label="${o}" title="${o}">${o}</button>`;
}
function Ee(e, o = "", a = Y) {
  const n = o.toLowerCase();
  if (n === "mermaid" || n === "plantuml" || n === "puml") {
    const T = n === "mermaid" ? "mermaid" : "plantuml";
    return `<div class="markdown-diagram-shell" data-diagram-engine="${T}"><header class="markdown-diagram-toolbar"><span>${T}</span><span class="markdown-diagram-actions">${V("diagram-zoom-out", a.zoomOut)}${V("diagram-fit", a.fit)}${V("diagram-zoom-in", a.zoomIn)}${V("diagram-source", a.source)}${V("diagram-fullscreen", a.fullscreen)}${V("diagram-export-svg", "SVG")}${V("diagram-export-png", "PNG")}</span></header><div class="markdown-diagram-stage" role="img" aria-label="${a.diagramAria(T)}" style="color:#111827;background:#fff"><p class="markdown-diagram-status">${a.rendering(T)}</p></div><pre class="markdown-diagram-source" hidden><code>${I.utils.escapeHtml(e)}</code></pre></div>
`;
  }
  const t = e.replace(/\n$/u, "").split(`
`), c = t.length <= 2 && t.every((T) => T.length <= 96), y = t.length > 10, m = o || "text", h = [c ? "is-compact-code" : "", /^[A-Za-z0-9_-]+$/u.test(o) ? `language-${o}` : ""].filter(Boolean).join(" "), C = h ? ` class="${h}"` : "", g = [c ? "is-compact" : "", y ? "is-collapsible is-collapsed" : ""].filter(Boolean).join(" "), v = y ? `${m} · ${a.lineCount(t.length)}` : m, s = y ? `<button type="button" class="markdown-tool-button markdown-code-collapse" data-markdown-action="toggle-code" aria-label="${a.collapseCode}" title="${a.collapseCode}" aria-expanded="false">${a.collapseCode}</button>` : "", x = y ? `<div class="markdown-code-expand"><button type="button" data-markdown-action="toggle-code" aria-expanded="false">${a.expandCode(t.length)}</button></div>` : "";
  return `<div class="markdown-code-host"><div class="markdown-code-shell${g ? ` ${g}` : ""}" data-language="${m}" data-code-lines="${String(t.length)}"><header class="markdown-code-toolbar"><span>${v}</span><span class="markdown-code-actions">${s}${V("wrap-code", a.wrap)}${V("copy-code", a.copy)}${V("save-code", a.save)}</span></header><pre class="markdown-code-block${c ? " is-compact" : ""}"><code${C}>${I.utils.escapeHtml(e)}</code></pre>${x}</div></div>
`;
}
I.renderer.rules.fence = (e, o, a, n) => {
  const t = e[o];
  return Ee(t.content, t.info.trim().split(/\s+/u)[0] ?? "", n.labels);
};
I.renderer.rules.code_block = (e, o, a, n) => Ee(e[o].content, "", n.labels);
I.renderer.rules.table_open = (e, o, a, n) => {
  const t = n.labels ?? Y;
  return `<section class="markdown-table-shell" role="region" aria-label="${t.dataTable}" tabindex="0"><header class="markdown-table-toolbar">${V("copy-table", t.copyCsv)}</header><div class="markdown-table-scroll"><table>
`;
};
I.renderer.rules.table_close = () => `</table></div></section>
`;
const $e = I.renderer.rules.code_inline;
I.renderer.rules.code_inline = (e, o, a, n, t) => {
  const c = e[o].content, y = c.match(/^(.+?\.[A-Za-z0-9_-]{1,12})(?::(\d+))?$/u);
  if (!y || /\s/u.test(c) || Te(e, o)) return $e ? $e(e, o, a, n, t) : t.renderToken(e, o, a);
  const m = I.utils.escapeHtml(y[1]), h = y[2] ?? "", C = n.labels ?? Y;
  return `<button type="button" class="markdown-file-link" data-markdown-action="open-file" data-file-path="${m}" data-file-line="${h}" title="${C.openFile(m)}"><code>${I.utils.escapeHtml(c)}</code></button>`;
};
function fe(e) {
  const o = e.match(/^file:\/\/(?:localhost)?(\/(?!\/)[^?#]+)(?:#L?(\d+))?$/iu);
  if (o)
    try {
      const a = decodeURIComponent(o[1]);
      return a.startsWith("//") || /[\u0000-\u001f\u007f\\]/u.test(a) ? void 0 : { path: a, line: o[2] ?? "" };
    } catch {
      return;
    }
}
function Ue(e) {
  if (/^file:/iu.test(e)) return fe(e);
  if (!e || /^(?:[A-Za-z][A-Za-z\d+.-]*:|\/\/|#)/u.test(e)) return;
  const o = e.match(/^(.*?)(?:#L?(\d+))?$/u), a = (o == null ? void 0 : o[1]) ?? e, n = (o == null ? void 0 : o[2]) ?? "";
  if (/[?#]/u.test(a)) return;
  const t = a.startsWith("/") || a.startsWith("./") || a.startsWith("../"), c = /(?:^|\/)[^/?#]+\.[A-Za-z\d_-]{1,12}$/u.test(a);
  if (!(!t && !c))
    return { path: a, line: n };
}
function Te(e, o) {
  let a = 0;
  for (let n = o - 1; n >= 0; n -= 1)
    if (e[n].type === "link_close" && (a += 1), e[n].type === "link_open") {
      if (a === 0) return e[n];
      a -= 1;
    }
}
const we = I.renderer.rules.link_open;
I.renderer.rules.link_open = (e, o, a, n, t) => {
  const c = e[o], y = c.attrGet("href") ?? "", m = Ue(y);
  if (m) {
    const h = n.labels ?? Y, C = I.utils.escapeHtml(m.path), g = I.utils.escapeHtml(h.openFile(m.path));
    return `<button type="button" class="markdown-file-link" data-markdown-action="open-file" data-file-path="${C}" data-file-line="${m.line}" title="${g}">`;
  }
  return /^https?:\/\//u.test(y) && (c.attrSet("target", "_blank"), c.attrSet("rel", "noopener noreferrer")), we ? we(e, o, a, n, t) : t.renderToken(e, o, a);
};
const Ce = I.renderer.rules.link_close;
I.renderer.rules.link_close = (e, o, a, n, t) => {
  var y;
  const c = ((y = Te(e, o)) == null ? void 0 : y.attrGet("href")) ?? "";
  return Ue(c) ? "</button>" : Ce ? Ce(e, o, a, n, t) : t.renderToken(e, o, a);
};
const Se = I.renderer.rules.image;
I.renderer.rules.image = (e, o, a, n, t) => {
  const c = e[o];
  return fe(c.attrGet("src") ?? "") ? I.utils.escapeHtml(t.renderInlineAsText(c.children ?? [], a, n)) : Se ? Se(e, o, a, n, t) : t.renderToken(e, o, a);
};
function xe(e, o = Y) {
  return De.sanitize(I.render(e, { labels: o }), {
    ADD_ATTR: ["target"],
    ADD_TAGS: ["table", "thead", "tbody", "tr", "th", "td", "h1", "h2", "h3", "h4", "h5", "h6"],
    FORBID_TAGS: ["script", "style", "iframe", "object", "embed"]
  });
}
function Ae(e) {
  var o;
  return (((o = e.match(/^\s*```/gmu)) == null ? void 0 : o.length) ?? 0) % 2 === 1 ? `${e}

\`\`\`` : e;
}
let rt = 0, Le = Promise.resolve();
const dt = async () => import("mermaid");
async function ct(e, o, a = dt) {
  const n = `cody-diagram-${String(++rt)}`, t = Le.then(async () => {
    var c, y, m;
    try {
      const { default: h } = await a();
      return h.initialize({
        startOnLoad: !1,
        securityLevel: "strict",
        suppressErrorRendering: !0,
        theme: "default",
        themeVariables: { background: "#ffffff" },
        htmlLabels: !1,
        flowchart: { htmlLabels: !1, useMaxWidth: !1 }
      }), (await h.render(n, e, o)).svg;
    } finally {
      (c = document.getElementById(n)) == null || c.remove(), (y = document.getElementById(`d${n}`)) == null || y.remove(), (m = document.getElementById(`i${n}`)) == null || m.remove();
    }
  });
  return Le = t.then(() => {
  }, () => {
  }), t;
}
const ut = ["aria-label"], mt = ["src", "alt"], Ie = /* @__PURE__ */ X({
  __name: "CodyImagePreviewDialog",
  props: {
    src: {},
    alt: { default: "图片预览" }
  },
  emits: ["dismiss"],
  setup(e, { emit: o }) {
    const a = e, n = o, t = P(null);
    ae(() => a.src, async (m) => {
      var h;
      m && (await ne(), (h = t.value) == null || h.focus());
    }, { flush: "post" });
    function c() {
      n("dismiss");
    }
    function y(m) {
      m.key === "Escape" && a.src && (m.preventDefault(), c());
    }
    return ue(() => window.addEventListener("keydown", y)), me(() => window.removeEventListener("keydown", y)), (m, h) => e.src ? (i(), d("div", {
      key: 0,
      ref_key: "dialogRef",
      ref: t,
      class: "cody-image-preview-dialog",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": e.alt,
      tabindex: "-1",
      onClick: ce(c, ["self"])
    }, [
      u("button", {
        type: "button",
        "aria-label": "关闭图片预览",
        onClick: c
      }, "×"),
      u("img", {
        src: e.src,
        alt: e.alt
      }, null, 8, mt)
    ], 8, ut)) : D("", !0);
  }
}), pt = ["innerHTML"], qe = /* @__PURE__ */ X({
  __name: "CodyMarkdown",
  props: {
    text: {},
    cwd: {},
    labels: {},
    dark: { type: Boolean, default: !1 },
    renderDelay: { default: 75 },
    resolveAssetUrl: {},
    renderDiagram: {}
  },
  emits: ["openFile"],
  setup(e, { emit: o }) {
    const a = e, n = o, t = O(() => a.labels ?? Y), c = P(null), y = P(xe(Ae(a.text), t.value)), m = P(""), h = /* @__PURE__ */ new Set();
    let C = 0;
    const g = {
      javascript: () => import("highlight.js/lib/languages/javascript"),
      typescript: () => import("highlight.js/lib/languages/typescript"),
      python: () => import("highlight.js/lib/languages/python"),
      go: () => import("highlight.js/lib/languages/go"),
      rust: () => import("highlight.js/lib/languages/rust"),
      json: () => import("highlight.js/lib/languages/json"),
      bash: () => import("highlight.js/lib/languages/bash"),
      sql: () => import("highlight.js/lib/languages/sql")
    };
    async function v(f) {
      window.clearTimeout(C), C = window.setTimeout(async () => {
        y.value = xe(Ae(f), t.value), await ne(), s();
      }, a.renderDelay);
    }
    async function s() {
      var L, b, k, q, S, H;
      for (const M of Array.from(((L = c.value) == null ? void 0 : L.querySelectorAll("td")) ?? []))
        /^-?[\d,.]+%?$/u.test(((b = M.textContent) == null ? void 0 : b.trim()) ?? "") && (M.dataset.numeric = "true");
      for (const M of Array.from(((k = c.value) == null ? void 0 : k.querySelectorAll("img")) ?? []))
        M.addEventListener("error", () => {
          M.alt = M.alt || "图片加载失败", M.classList.add("is-load-error");
        }, { once: !0 });
      x();
      for (const [M, E] of Array.from(((q = c.value) == null ? void 0 : q.querySelectorAll(".markdown-code-shell")) ?? []).entries()) {
        E.dataset.codeIndex = String(M), E.classList.contains("is-collapsible") && h.has(M) && E.classList.remove("is-collapsed");
        for (const z of Array.from(E.querySelectorAll('[data-markdown-action="toggle-code"]')))
          z.setAttribute("aria-expanded", String(!E.classList.contains("is-collapsed")));
        const j = E.querySelector("pre"), U = E.querySelector('[data-markdown-action="wrap-code"]');
        j && U && (U.hidden = j.scrollWidth <= j.clientWidth + 2, U.setAttribute("aria-pressed", String(E.classList.contains("is-wrapped"))));
      }
      await T();
      const f = Array.from(((S = c.value) == null ? void 0 : S.querySelectorAll('pre code[class*="language-"]')) ?? []);
      if (f.length === 0) return;
      const w = (await import("highlight.js/lib/core")).default;
      for (const M of f) {
        const E = ((H = Array.from(M.classList).find((z) => z.startsWith("language-"))) == null ? void 0 : H.slice(9)) ?? "", j = g[E];
        if (!j || M.dataset.highlighted === "yes") continue;
        const U = await j();
        w.getLanguage(E) || w.registerLanguage(E, U.default), M.innerHTML = w.highlight(M.textContent ?? "", { language: E }).value, M.dataset.highlighted = "yes";
      }
    }
    function x() {
      var w;
      if (!a.resolveAssetUrl) return;
      const f = /\.(?:svg|png|jpe?g|gif|webp)(?:[?#].*)?$/iu;
      for (const L of Array.from(((w = c.value) == null ? void 0 : w.querySelectorAll("a[href]")) ?? [])) {
        const b = L.getAttribute("href") ?? "";
        if (!f.test(b) || /^(?:data|blob):/iu.test(b)) continue;
        const k = a.resolveAssetUrl(b);
        k && (L.href = k, L.target = "_blank", L.rel = "noopener noreferrer");
      }
    }
    async function T() {
      var w, L, b, k;
      const f = Array.from(((w = c.value) == null ? void 0 : w.querySelectorAll(".markdown-diagram-shell:not([data-rendered])")) ?? []);
      for (const q of f) {
        q.dataset.rendered = "loading";
        const S = q.dataset.diagramEngine === "plantuml" ? "plantuml" : "mermaid", H = ((L = q.querySelector("code")) == null ? void 0 : L.textContent) ?? "", M = q.querySelector(".markdown-diagram-stage");
        if (M) {
          M.style.setProperty("color", "#111827"), M.style.setProperty("background", "#ffffff");
          try {
            let E = await ((b = a.renderDiagram) == null ? void 0 : b.call(a, { engine: S, source: H, dark: a.dark }));
            if (!E && S === "mermaid" && (E = await ct(H, M)), !E) throw new Error(S === "plantuml" ? "当前环境未配置 PlantUML 渲染器" : "图表渲染失败");
            M.innerHTML = A(E), W(M), q.dataset.rendered = "yes", q.style.setProperty("--diagram-scale", "1");
          } catch (E) {
            M.textContent = E instanceof Error ? E.message : "图表渲染失败", M.classList.add("markdown-diagram-error"), (k = q.querySelector(".markdown-diagram-source")) == null || k.removeAttribute("hidden"), q.dataset.rendered = "error";
          }
        }
      }
    }
    function A(f) {
      const w = De.sanitize(f, { USE_PROFILES: { svg: !0, svgFilters: !0, html: !0 }, ADD_TAGS: ["foreignObject"], ADD_ATTR: ["xmlns"] }), L = w.trimStart().startsWith("<svg") ? w : `<svg xmlns="http://www.w3.org/2000/svg">${w}</svg>`, b = new DOMParser().parseFromString(L, "image/svg+xml");
      if (b.querySelector("parsererror")) return "";
      for (const k of b.querySelectorAll("*")) for (const q of Array.from(k.attributes)) /^on/iu.test(q.name) && k.removeAttribute(q.name);
      return b.querySelectorAll("script").forEach((k) => k.remove()), new XMLSerializer().serializeToString(b.documentElement);
    }
    function W(f) {
      if (f.dataset.panReady === "true") return;
      f.dataset.panReady = "true";
      let w = 0, L = 0, b = 0, k = 0;
      f.addEventListener("pointerdown", (S) => {
        S.button === 0 && (w = S.clientX, L = S.clientY, b = f.scrollLeft, k = f.scrollTop, f.setPointerCapture(S.pointerId), f.classList.add("is-panning"));
      }), f.addEventListener("pointermove", (S) => {
        f.hasPointerCapture(S.pointerId) && (f.scrollLeft = b - (S.clientX - w), f.scrollTop = k - (S.clientY - L));
      });
      const q = (S) => {
        f.hasPointerCapture(S.pointerId) && f.releasePointerCapture(S.pointerId), f.classList.remove("is-panning");
      };
      f.addEventListener("pointerup", q), f.addEventListener("pointercancel", q);
    }
    function K(f, w = 0) {
      const L = Number(f.style.getPropertyValue("--diagram-scale") || "1");
      f.style.setProperty("--diagram-scale", String(w === 0 ? 1 : Math.min(2.5, Math.max(0.4, L + w))));
    }
    function J(f, w) {
      const L = document.createElement("a");
      L.href = URL.createObjectURL(f), L.download = w, L.click(), URL.revokeObjectURL(L.href);
    }
    async function ee(f, w) {
      const L = w.textContent;
      try {
        await navigator.clipboard.writeText(f), w.textContent = "已复制";
      } catch {
        const b = document.createElement("textarea");
        b.value = f, b.style.position = "fixed", b.style.opacity = "0", document.body.appendChild(b), b.select();
        const k = document.execCommand("copy");
        b.remove(), w.textContent = k ? "已复制" : "复制失败";
      }
      window.setTimeout(() => {
        w.textContent = L;
      }, 1200);
    }
    function le(f) {
      return Array.from((f == null ? void 0 : f.rows) ?? []).map((w) => Array.from(w.cells).map((L) => {
        var b;
        return `"${((b = L.textContent) == null ? void 0 : b.trim().replace(/"/gu, '""')) ?? ""}"`;
      }).join(",")).join(`
`);
    }
    function G(f) {
      var H, M, E, j;
      const w = f.target, L = w.closest("img");
      if (L) {
        m.value = L.currentSrc || L.src;
        return;
      }
      const b = w.closest("[data-markdown-action]");
      if (!b) return;
      const k = b.closest(".markdown-code-shell, .markdown-table-shell"), q = b.dataset.markdownAction;
      if (q === "copy-code" && ee(((H = k == null ? void 0 : k.querySelector("code")) == null ? void 0 : H.textContent) ?? "", b), q === "wrap-code") {
        const U = (k == null ? void 0 : k.classList.toggle("is-wrapped")) ?? !1;
        b.textContent = U && t.value.scroll || t.value.wrap, b.setAttribute("aria-pressed", String(U));
      }
      if (q === "save-code" && J(new Blob([((M = k == null ? void 0 : k.querySelector("code")) == null ? void 0 : M.textContent) ?? ""], { type: "text/plain" }), `snippet.${(k == null ? void 0 : k.dataset.language) || "txt"}`), q === "toggle-code" && (k != null && k.classList.contains("is-collapsible"))) {
        const U = Number(k.dataset.codeIndex ?? -1), z = !k.classList.toggle("is-collapsed");
        U >= 0 && (z ? h.add(U) : h.delete(U));
        for (const te of Array.from(k.querySelectorAll('[data-markdown-action="toggle-code"]'))) te.setAttribute("aria-expanded", String(z));
      }
      if (q === "copy-table" && ee(le((k == null ? void 0 : k.querySelector("table")) ?? null), b), q === "open-file") {
        const U = b.dataset.filePath ?? "", z = ((E = a.cwd) == null ? void 0 : E.replace(/\/$/u, "")) ?? "", te = U.startsWith("/") && z && U.startsWith(`${z}/`) ? U.slice(z.length + 1) : U.replace(/^\.\//u, "");
        n("openFile", { path: te, line: Number(b.dataset.fileLine || 0) || 1 });
      }
      const S = b.closest(".markdown-diagram-shell");
      if (S && q === "diagram-zoom-in" && K(S, 0.2), S && q === "diagram-zoom-out" && K(S, -0.2), S && q === "diagram-fit" && K(S), S && q === "diagram-source") {
        const U = S.querySelector(".markdown-diagram-source");
        U && (U.hidden = !U.hidden);
      }
      if (S && q === "diagram-fullscreen" && ((j = S.requestFullscreen) == null || j.call(S)), S && q === "diagram-export-svg") {
        const U = S.querySelector("svg");
        U && J(new Blob([new XMLSerializer().serializeToString(U)], { type: "image/svg+xml" }), "diagram.svg");
      }
    }
    return ae(() => [a.text, a.labels], ([f]) => {
      v(f);
    }, { deep: !0 }), ue(() => {
      s();
    }), me(() => window.clearTimeout(C)), (f, w) => (i(), d(R, null, [
      u("div", {
        ref_key: "rootRef",
        ref: c,
        class: "cody-markdown cody-markdown-renderer",
        innerHTML: y.value,
        onClick: G
      }, null, 8, pt),
      N(Ie, {
        src: m.value,
        alt: "Markdown 图片预览",
        onDismiss: w[0] || (w[0] = (L) => m.value = "")
      }, null, 8, ["src"])
    ], 64));
  }
});
function Re(e) {
  if (!e || typeof e != "object") return [];
  const o = e;
  return (Array.isArray(o.questions) ? o.questions : []).flatMap((n, t) => {
    if (!n || typeof n != "object") return [];
    const c = n, y = typeof c.question == "string" ? c.question.trim() : "";
    if (!y) return [];
    const m = Array.isArray(c.options) ? c.options : [];
    return [{
      id: typeof c.id == "string" && c.id.trim() ? c.id.trim() : `question-${String(t + 1)}`,
      header: typeof c.header == "string" ? c.header.trim() : "",
      question: y,
      isOther: c.isOther === !0,
      isSecret: c.isSecret === !0,
      options: m.flatMap((h) => {
        if (!h || typeof h != "object") return [];
        const C = h, g = typeof C.label == "string" ? C.label.trim() : "";
        return g ? [{ label: g, description: typeof C.description == "string" ? C.description.trim() : "" }] : [];
      })
    }];
  });
}
function ft(e) {
  var n;
  if (!e || typeof e != "object") return "Codex 请求执行一项受保护操作。";
  const o = e, a = o.reason ?? o.question ?? o.command;
  return typeof a == "string" && a.trim() ? a : ((n = Re(e)[0]) == null ? void 0 : n.question) ?? "Codex 请求执行一项受保护操作。";
}
function Vo(e) {
  var n;
  const o = [], a = (t) => {
    if (t.kind === "reasoning") {
      o.push({ id: t.id, kind: "reasoning", text: t.text });
      return;
    }
    if (!t.tool.summary && t.tool.details.length === 0 && !t.tool.output && t.tool.kind !== "fileChange") return;
    if (t.tool.kind !== "fileChange") {
      o.push({ id: t.id, kind: "tool", tool: t.tool });
      return;
    }
    const c = `file-group:${t.turnId ?? t.id}`, y = o.at(-1);
    if (!y || y.kind !== "tool" || y.id !== c) {
      const C = [...new Set(t.tool.details)], g = {
        id: c,
        kind: "tool",
        tool: {
          ...t.tool,
          title: C.length > 1 ? `文件变更 · ${String(C.length)} 个文件` : "文件变更",
          summary: C.length ? `${String(C.length)} 个文件已更新` : t.tool.summary,
          details: C
        }
      };
      o.push(g);
      return;
    }
    const m = [.../* @__PURE__ */ new Set([...y.tool.details, ...t.tool.details])], h = [y.tool.output, t.tool.output].filter(Boolean).join(`

`);
    y.tool = {
      ...y.tool,
      status: /fail|error|cancel|reject/iu.test(`${y.tool.status} ${t.tool.status}`) ? "failed" : t.tool.status,
      title: m.length > 1 ? `文件变更 · ${String(m.length)} 个文件` : "文件变更",
      summary: m.length ? `${String(m.length)} 个文件已更新` : t.tool.summary,
      details: m,
      ...h ? { output: h } : {}
    };
  };
  for (const t of nt(e))
    if (t.kind === "message") o.push({ id: t.id, kind: "message", message: t.message });
    else if (t.kind === "timeline") a(t.entry);
    else if (t.kind === "plan") o.push({ id: t.id, kind: "plan", text: t.plan.text });
    else if (t.kind === "request") o.push({ id: t.id, kind: "request", request: t.request });
    else if (t.kind === "turn" && t.status === "failed") o.push({ id: t.id, kind: "failure", text: t.error });
    else {
      if (t.kind === "turn" && t.status === "interrupted") continue;
      t.kind === "turn" && t.status === "completed" ? o.push({ id: t.id, kind: "worked", label: `Worked for ${st(t.durationMs ?? 0)}` }) : t.kind === "activity" && o.push({
        id: t.id,
        kind: "activity",
        title: t.status === "waiting" ? ((n = e.pendingRequests.find((c) => !c.turnId || c.turnId === t.turnId)) == null ? void 0 : n.kind) === "approval" ? "等待你的审批" : "等待你的回答" : t.label,
        detail: t.status === "waiting" ? "处理后 Codex 会继续本次回复" : t.status === "retrying" ? e.connection.status === "disconnected" ? "连接已中断，等待恢复" : "正在恢复本次回复" : e.connection.status === "connected" ? "实时更新中" : "等待恢复连接",
        tone: t.status
      });
    }
  return o;
}
const gt = ["data-kind"], vt = { class: "cody-request-heading" }, yt = { key: 0 }, kt = {
  key: 0,
  class: "cody-question-options"
}, bt = ["onClick"], ht = { key: 0 }, $t = ["onUpdate:modelValue", "type", "placeholder"], wt = { class: "cody-request-actions" }, Ct = ["disabled"], St = { class: "cody-approval-risk-heading" }, xt = ["data-level"], At = { class: "cody-approval-risk-subject" }, Lt = {
  key: 0,
  class: "cody-approval-risk-labels"
}, qt = {
  key: 1,
  class: "cody-approval-risk-details"
}, Mt = { class: "cody-approval-risk-recommendation" }, Dt = { key: 1 }, Et = {
  key: 2,
  class: "cody-request-actions"
}, Ut = /* @__PURE__ */ X({
  __name: "CodyRequestCard",
  props: {
    request: {}
  },
  emits: ["resolveApproval", "resolveQuestion"],
  setup(e, { emit: o }) {
    const a = e, n = o, t = Pe({}), c = O(() => Re(a.request.params)), y = O(() => ft(a.request.params)), m = O(() => a.request.kind === "approval" ? Xe({ method: a.request.method, params: a.request.params }) : null), h = O(() => c.value.length > 0 && c.value.every((g) => {
      var v;
      return !!((v = t[g.id]) != null && v.trim());
    }));
    ae(() => a.request.id, () => {
      for (const g of Object.keys(t)) delete t[g];
    });
    function C() {
      h.value && n("resolveQuestion", a.request.id, Object.fromEntries(c.value.map((g) => [g.id, { answers: [t[g.id].trim()] }])));
    }
    return (g, v) => (i(), d("article", {
      class: "cody-request-card",
      "data-kind": e.request.kind
    }, [
      u("div", vt, [
        u("strong", null, $(e.request.kind === "approval" ? "需要你的确认" : "Codex 需要补充信息"), 1),
        v[2] || (v[2] = u("small", null, "Agent 已暂停等待", -1))
      ]),
      e.request.kind === "question" && c.value.length ? (i(), d(R, { key: 0 }, [
        (i(!0), d(R, null, _(c.value, (s) => (i(), d("fieldset", {
          key: s.id,
          class: "cody-question-field"
        }, [
          u("legend", null, [
            s.header ? (i(), d("span", yt, $(s.header), 1)) : D("", !0),
            se($(s.question), 1)
          ]),
          s.options.length ? (i(), d("div", kt, [
            (i(!0), d(R, null, _(s.options, (x) => (i(), d("button", {
              key: x.label,
              type: "button",
              class: pe({ selected: t[s.id] === x.label }),
              onClick: (T) => t[s.id] = x.label
            }, [
              u("strong", null, $(x.label), 1),
              x.description ? (i(), d("small", ht, $(x.description), 1)) : D("", !0)
            ], 10, bt))), 128))
          ])) : D("", !0),
          s.options.length === 0 || s.isOther ? Me((i(), d("input", {
            key: 1,
            "onUpdate:modelValue": (x) => t[s.id] = x,
            type: s.isSecret ? "password" : "text",
            placeholder: s.options.length ? "其他回答…" : "输入回答…",
            onKeyup: _e(C, ["enter"])
          }, null, 40, $t)), [
            [je, t[s.id]]
          ]) : D("", !0)
        ]))), 128)),
        u("div", wt, [
          u("button", {
            type: "button",
            disabled: !h.value,
            onClick: C
          }, "提交回答", 8, Ct)
        ])
      ], 64)) : (i(), d(R, { key: 1 }, [
        m.value ? (i(), d(R, { key: 0 }, [
          u("div", St, [
            u("div", null, [
              u("strong", null, $(m.value.title), 1),
              u("p", null, $(m.value.description), 1)
            ]),
            u("span", {
              class: "cody-approval-risk-level",
              "data-level": m.value.level
            }, $(m.value.level), 9, xt)
          ]),
          u("code", At, $(m.value.subject), 1),
          m.value.riskLabels.length ? (i(), d("ul", Lt, [
            (i(!0), d(R, null, _(m.value.riskLabels, (s) => (i(), d("li", { key: s }, $(s), 1))), 128))
          ])) : D("", !0),
          m.value.impacts.length ? (i(), d("details", qt, [
            v[3] || (v[3] = u("summary", null, "查看影响", -1)),
            u("ul", null, [
              (i(!0), d(R, null, _(m.value.impacts, (s) => (i(), d("li", { key: s }, $(s), 1))), 128))
            ])
          ])) : D("", !0),
          u("p", Mt, $(m.value.recommendation), 1)
        ], 64)) : (i(), d("p", Dt, $(y.value), 1)),
        e.request.kind === "approval" ? (i(), d("div", Et, [
          u("button", {
            type: "button",
            onClick: v[0] || (v[0] = (s) => n("resolveApproval", e.request.id, "accept"))
          }, "允许一次"),
          u("button", {
            type: "button",
            "data-tone": "danger",
            onClick: v[1] || (v[1] = (s) => n("resolveApproval", e.request.id, "decline"))
          }, "拒绝")
        ])) : D("", !0)
      ], 64))
    ], 8, gt));
  }
}), Tt = ["data-variant"], It = {
  key: 0,
  class: "cody-conversation-loading",
  role: "status"
}, Rt = {
  key: 1,
  class: "cody-conversation-empty"
}, Bt = {
  key: 0,
  class: "cody-worked-divider"
}, Ot = ["data-role"], Ft = ["data-role"], zt = { class: "cody-message-stack" }, Pt = { class: "cody-message-label" }, _t = {
  key: 0,
  class: "cody-message-skills"
}, jt = {
  key: 1,
  class: "cody-message-body"
}, Vt = {
  key: 2,
  class: "cody-message-files",
  "aria-label": "消息附件"
}, Wt = ["href", "download"], Ht = { key: 0 }, Kt = { key: 1 }, Nt = {
  key: 3,
  class: "cody-message-images"
}, Gt = ["onClick"], Qt = ["src"], Zt = ["onClick"], Xt = ["onClick"], Yt = ["data-tone", "open"], Jt = { key: 0 }, eo = ["onClick"], to = {
  key: 3,
  class: "cody-reasoning-card"
}, oo = {
  key: 4,
  class: "cody-plan-card",
  open: ""
}, ao = {
  key: 6,
  class: "cody-failure-card"
}, no = {
  key: 7,
  class: "cody-interrupted-card",
  role: "status"
}, so = ["data-tone"], Wo = /* @__PURE__ */ X({
  __name: "CodyConversation",
  props: {
    entries: {},
    loading: { type: Boolean },
    variant: { default: "standalone" }
  },
  emits: ["copy", "openFile", "retryMessage", "resolveApproval", "resolveQuestion"],
  setup(e, { emit: o }) {
    const a = o;
    function n(g) {
      return g.role === "user" ? re(g.text).text : g.text;
    }
    const t = P({}), c = P("");
    function y(g, v) {
      return g === "failed" ? `发送失败${v ? `：${v}` : ""}` : g === "queued" ? `已加入发送队列${v ? `：${v}` : ""}` : g === "delivered" ? "已发送给当前任务" : "正在发送…";
    }
    function m(g) {
      t.value = {
        ...t.value,
        [g]: t.value[g] !== !0
      };
    }
    function h(g, v) {
      a("resolveApproval", g, v);
    }
    function C(g, v) {
      a("resolveQuestion", g, v);
    }
    return (g, v) => (i(), d("section", {
      class: "cody-conversation",
      "data-variant": e.variant,
      "data-cody-component": "conversation-surface"
    }, [
      e.loading ? (i(), d("div", It, "正在同步对话…")) : e.entries.length === 0 ? (i(), d("div", Rt, [
        oe(g.$slots, "empty", {}, () => [
          v[3] || (v[3] = se("开始这个需求的开发", -1))
        ])
      ])) : (i(!0), d(R, { key: 2 }, _(e.entries, (s) => {
        var x, T;
        return i(), d(R, {
          key: s.id
        }, [
          s.kind === "worked" ? (i(), d("div", Bt, [
            u("span", null, $(s.label), 1)
          ])) : s.kind === "message" ? (i(), d("article", {
            key: 1,
            class: "cody-message",
            "data-role": s.message.role
          }, [
            u("div", {
              class: "cody-message-identity",
              "data-role": s.message.role
            }, $(s.message.role === "user" ? "你" : "CW"), 9, Ft),
            u("div", zt, [
              u("div", Pt, $(s.message.role === "user" ? "你" : s.message.role === "assistant" ? "Codex Agent" : "系统"), 1),
              (x = s.message.skills) != null && x.length ? (i(), d("ul", _t, [
                (i(!0), d(R, null, _(s.message.skills, (A) => (i(), d("li", {
                  key: `${A.name}:${A.path}`
                }, "$" + $(A.displayName || A.name), 1))), 128))
              ])) : D("", !0),
              s.message.text ? (i(), d("div", jt, [
                oe(g.$slots, "markdown", {
                  message: { ...s.message, text: n(s.message) }
                }, () => [
                  N(qe, {
                    text: n(s.message),
                    onOpenFile: v[0] || (v[0] = (A) => a("openFile", A))
                  }, null, 8, ["text"])
                ])
              ])) : D("", !0),
              s.message.role === "user" && B(re)(s.message.text).attachments.length ? (i(), d("ul", Vt, [
                (i(!0), d(R, null, _(B(re)(s.message.text).attachments, (A) => (i(), d("li", {
                  key: A.id
                }, [
                  B(ke)(A.url) ? (i(), d("a", {
                    key: 0,
                    href: B(ke)(A.url),
                    download: A.name
                  }, [
                    se($(A.name), 1),
                    A.size !== void 0 ? (i(), d("small", Ht, " · " + $(Math.ceil(A.size / 1024)) + " KB", 1)) : D("", !0)
                  ], 8, Wt)) : (i(), d("span", Kt, $(A.name), 1))
                ]))), 128))
              ])) : D("", !0),
              (T = s.message.images) != null && T.length ? (i(), d("div", Nt, [
                (i(!0), d(R, null, _(s.message.images, (A) => (i(), d("button", {
                  key: A,
                  type: "button",
                  "aria-label": "打开对话图片预览",
                  onClick: (W) => c.value = A
                }, [
                  u("img", {
                    src: A,
                    alt: "对话图片",
                    loading: "lazy"
                  }, null, 8, Qt)
                ], 8, Gt))), 128))
              ])) : D("", !0),
              s.message.outbox ? (i(), d("div", {
                key: 4,
                class: pe(["cody-message-outbox", s.message.outbox.status]),
                role: "status"
              }, [
                u("span", null, $(y(s.message.outbox.status, s.message.outbox.lastError)), 1),
                s.message.outbox.status === "failed" ? (i(), d("button", {
                  key: 0,
                  class: "cody-message-retry",
                  type: "button",
                  onClick: (A) => a("retryMessage", s.message)
                }, "重试此消息", 8, Zt)) : D("", !0)
              ], 2)) : D("", !0),
              s.message.text ? (i(), d("button", {
                key: 5,
                class: "cody-copy-button",
                type: "button",
                onClick: (A) => a("copy", s.message.text)
              }, "复制", 8, Xt)) : D("", !0)
            ])
          ], 8, Ot)) : s.kind === "tool" ? (i(), d("details", {
            key: 2,
            class: "cody-tool-card",
            "data-tone": B(he)(s.tool.status),
            open: B(he)(s.tool.status) === "working"
          }, [
            u("summary", null, [
              v[4] || (v[4] = u("span", null, "⌁", -1)),
              u("strong", null, $(s.tool.title), 1),
              u("small", null, $(s.tool.status), 1)
            ]),
            u("p", null, $(s.tool.summary), 1),
            s.tool.details.length ? (i(), d("ul", Jt, [
              (i(!0), d(R, null, _(s.tool.details, (A) => (i(), d("li", { key: A }, $(A), 1))), 128))
            ])) : D("", !0),
            s.tool.output ? (i(), d(R, { key: 1 }, [
              u("pre", null, $(t.value[s.id] ? s.tool.output : B(Ye)(s.tool.output)), 1),
              B(Je)(s.tool.output) ? (i(), d("button", {
                key: 0,
                class: "cody-tool-output-toggle",
                type: "button",
                onClick: (A) => m(s.id)
              }, $(B(et)(t.value[s.id] === !0)), 9, eo)) : D("", !0)
            ], 64)) : D("", !0)
          ], 8, Yt)) : s.kind === "reasoning" ? (i(), d("details", to, [
            u("summary", null, "✦ " + $(s.title || "推理过程"), 1),
            u("pre", null, $(s.text), 1)
          ])) : s.kind === "plan" ? (i(), d("details", oo, [
            v[5] || (v[5] = u("summary", null, "计划", -1)),
            N(qe, {
              text: s.text,
              onOpenFile: v[1] || (v[1] = (A) => a("openFile", A))
            }, null, 8, ["text"])
          ])) : s.kind === "request" ? oe(g.$slots, "request", {
            request: s.request
          }, () => [
            N(Ut, {
              request: s.request,
              onResolveApproval: h,
              onResolveQuestion: C
            }, null, 8, ["request"])
          ], void 0, 5) : s.kind === "failure" ? (i(), d("details", ao, [
            v[6] || (v[6] = u("summary", null, "本次回复失败", -1)),
            u("p", null, $(s.text), 1)
          ])) : s.kind === "interrupted" ? (i(), d("article", no, $(s.text), 1)) : s.kind === "activity" ? (i(), d("article", {
            key: 8,
            class: "cody-conversation-activity",
            "data-tone": s.tone,
            role: "status",
            "aria-live": "polite"
          }, [
            v[7] || (v[7] = u("span", {
              class: "cody-activity-pulse",
              "aria-hidden": "true"
            }, null, -1)),
            u("strong", null, $(s.title), 1),
            u("small", null, $(s.detail), 1)
          ], 8, so)) : D("", !0)
        ], 64);
      }), 128)),
      N(Ie, {
        src: c.value,
        alt: "对话图片预览",
        onDismiss: v[2] || (v[2] = (s) => c.value = "")
      }, null, 8, ["src"])
    ], 8, Tt));
  }
}), lo = ["data-variant", "data-compact"], io = ["data-image-drag-active"], ro = ["accept"], co = {
  key: 0,
  class: "cody-composer-images",
  "aria-label": "已添加附件"
}, uo = ["data-kind"], mo = ["src", "alt"], po = ["title"], fo = ["disabled", "aria-label", "onClick"], go = {
  key: 1,
  class: "cody-composer-selected",
  "aria-label": "已引用 Skills"
}, vo = ["disabled", "aria-label", "onClick"], yo = ["value", "disabled", "placeholder", "aria-expanded", "aria-controls", "aria-activedescendant"], ko = {
  key: 0,
  class: "cody-composer-skill-status"
}, bo = ["id", "aria-selected", "onMouseenter", "onMousedown"], ho = { class: "cody-composer-skill-option-name" }, $o = {
  key: 0,
  class: "cody-composer-skill-option-description"
}, wo = { class: "cody-composer-controls" }, Co = {
  class: "cody-composer-settings",
  "aria-label": "运行设置"
}, So = ["disabled", "aria-label", "title"], xo = { class: "cody-composer-actions" }, Ao = ["disabled"], Lo = ["disabled", "aria-label", "title"], qo = ["aria-expanded", "aria-label", "title"], Mo = {
  viewBox: "0 0 24 24",
  "aria-hidden": "true"
}, Do = ["d"], Eo = {
  key: 3,
  class: "cody-composer-policy"
}, Uo = {
  key: 4,
  class: "cody-composer-image-error",
  role: "alert"
}, To = {
  key: 5,
  class: "cody-composer-image-status",
  role: "status"
}, Ho = /* @__PURE__ */ X({
  __name: "CodyComposer",
  props: {
    draft: {},
    compact: { type: Boolean },
    collapsible: { type: Boolean },
    disabled: { type: Boolean },
    isRunning: { type: Boolean },
    placeholder: { default: "输入消息…" },
    collaborationModes: { default: () => [] },
    selectedCollaborationMode: { default: "" },
    submitModes: { default: () => [] },
    selectedSubmitMode: { default: "" },
    models: { default: () => [] },
    selectedModel: { default: "" },
    reasoningOptions: { default: () => [] },
    selectedReasoning: { default: "" },
    permissionOptions: { default: () => [] },
    selectedPermission: { default: "" },
    skills: { default: () => [] },
    selectedSkills: { default: () => [] },
    images: { default: () => [] },
    attachments: { default: () => [] },
    fileUploadEnabled: { type: Boolean },
    imageUploadEnabled: { type: Boolean },
    isUploadingImages: { type: Boolean },
    imageError: {},
    variant: { default: "standalone" }
  },
  emits: ["update:compact", "update:draft", "update:collaboration-mode", "update:submit-mode", "update:model", "update:reasoning", "update:permission", "update:selected-skills", "attach-files", "remove-attachment", "attach-images", "remove-image", "send", "stop"],
  setup(e, { emit: o }) {
    const a = X({
      name: "CodyComposerSelect",
      props: { label: { type: String, required: !0 }, modelValue: { type: String, required: !0 }, options: { type: Array, required: !0 }, disabled: Boolean },
      emits: ["update:modelValue"],
      setup(l, { emit: r }) {
        return () => ie("label", { class: "cody-composer-compact-control", title: l.label, "data-control": l.label }, [
          ie("select", { value: l.modelValue, disabled: l.disabled, "aria-label": l.label, onChange: (p) => r("update:modelValue", p.target.value) }, l.options.map((p) => ie("option", { value: p.value }, p.label)))
        ]);
      }
    }), n = e, t = o, c = P(null), y = P(null), m = P(n.draft), h = P(null), C = P(0), g = P(0), v = Ve(), s = `${v}-skill-menu`, x = O(() => {
      const l = h.value;
      return l ? n.skills.filter((r) => !n.selectedSkills.includes(r.value)).filter((r) => l.query ? `${r.label}
${r.description ?? ""}`.toLowerCase().includes(l.query) : !0).slice(0, 8) : [];
    }), T = O(() => h.value !== null), A = O(() => T.value && x.value.length ? b(Math.min(C.value, x.value.length - 1)) : void 0), W = O(() => {
      var l;
      return ((l = n.permissionOptions.find((r) => r.value === n.selectedPermission)) == null ? void 0 : l.description) ?? "";
    }), K = O(() => [...n.images, ...n.attachments]), J = O(() => !n.disabled && !n.isUploadingImages && Ge({ text: n.draft, images: K.value, skills: n.selectedSkills })), ee = O(() => n.isRunning ? n.selectedSubmitMode === "steer" ? "发送引导" : n.selectedSubmitMode === "append" ? "追加到当前任务" : "加入队列" : "发送"), le = O(() => (n.imageUploadEnabled || n.fileUploadEnabled) && g.value > 0);
    ae(() => n.draft, (l) => {
      m.value = l;
    });
    function G() {
      const l = c.value;
      l && (l.style.height = "", n.compact && (l.style.height = "0px", l.style.height = `${Math.min(160, Math.max(40, l.scrollHeight))}px`));
    }
    let f;
    ae(() => [n.draft, n.compact], () => {
      ne(G);
    }, { flush: "post" }), ue(() => {
      G();
      let l = 0;
      typeof ResizeObserver < "u" && c.value && (f = new ResizeObserver((r) => {
        var F;
        const p = ((F = r[0]) == null ? void 0 : F.contentRect.width) ?? 0;
        p !== l && (l = p, G());
      }), f.observe(c.value));
    }), me(() => f == null ? void 0 : f.disconnect());
    function w(l, r) {
      var p;
      return ((p = l.find((F) => F.value === r)) == null ? void 0 : p.label) ?? r;
    }
    function L(l) {
      t("update:selected-skills", n.selectedSkills.filter((r) => r !== l));
    }
    function b(l) {
      return `${v}-skill-option-${String(l)}`;
    }
    function k(l, r) {
      h.value = Ze(l, r, "$"), C.value = 0;
    }
    function q(l) {
      const r = l.target;
      m.value = r.value, G(), t("update:draft", r.value), k(r.value, r.selectionStart);
    }
    function S(l) {
      const r = l.target;
      k(r.value, r.selectionStart);
    }
    function H() {
      window.setTimeout(() => {
        h.value = null;
      }, 0);
    }
    function M(l) {
      return Array.from(l).filter((r) => n.fileUploadEnabled || r.type.startsWith("image/"));
    }
    function E(l) {
      if (!(n.imageUploadEnabled || n.fileUploadEnabled) || n.disabled || n.isUploadingImages) return;
      const r = M(l);
      r.length && (n.fileUploadEnabled ? t("attach-files", r) : t("attach-images", r));
    }
    function j() {
      var l;
      (l = y.value) == null || l.click();
    }
    function U(l) {
      const r = l.target;
      r.files && E(r.files), r.value = "";
    }
    function z(l) {
      var p;
      const r = (p = l.clipboardData) == null ? void 0 : p.files;
      !(r != null && r.length) || M(r).length === 0 || (l.preventDefault(), E(r));
    }
    function te(l) {
      var r;
      !(n.imageUploadEnabled || n.fileUploadEnabled) || !Array.from(((r = l.dataTransfer) == null ? void 0 : r.types) ?? []).includes("Files") || (l.preventDefault(), g.value += 1);
    }
    function Be(l) {
      var r;
      !(n.imageUploadEnabled || n.fileUploadEnabled) || !Array.from(((r = l.dataTransfer) == null ? void 0 : r.types) ?? []).includes("Files") || (l.preventDefault(), l.dataTransfer && (l.dataTransfer.dropEffect = "copy"));
    }
    function Oe(l) {
      !(n.imageUploadEnabled || n.fileUploadEnabled) || g.value === 0 || (l.preventDefault(), g.value = Math.max(0, g.value - 1));
    }
    function Fe(l) {
      var r;
      !(n.imageUploadEnabled || n.fileUploadEnabled) || !((r = l.dataTransfer) != null && r.files.length) || M(l.dataTransfer.files).length !== 0 && (l.preventDefault(), g.value = 0, E(l.dataTransfer.files));
    }
    function ge(l) {
      const r = h.value;
      if (!r) return;
      const p = c.value, F = (p == null ? void 0 : p.value) || m.value, Q = Qe(F, r);
      n.selectedSkills.includes(l) || t("update:selected-skills", [...n.selectedSkills, l]), t("update:draft", Q.text), m.value = Q.text, h.value = null, ne(() => {
        const Z = c.value;
        Z == null || Z.focus(), Z == null || Z.setSelectionRange(Q.cursor, Q.cursor);
      });
    }
    function ze(l) {
      if (T.value) {
        if (l.key === "Escape") {
          l.preventDefault(), h.value = null;
          return;
        }
        if (l.key === "ArrowDown" || l.key === "ArrowUp") {
          l.preventDefault();
          const r = x.value.length;
          r && (C.value = (C.value + (l.key === "ArrowDown" ? 1 : -1) + r) % r);
          return;
        }
        if (l.key === "Enter" && !l.ctrlKey && !l.metaKey && x.value.length) {
          l.preventDefault(), ge(x.value[Math.min(C.value, x.value.length - 1)].value);
          return;
        }
      }
      l.key !== "Enter" || l.isComposing || !l.ctrlKey && !l.metaKey || (l.preventDefault(), ve());
    }
    function ve() {
      J.value && t("send");
    }
    return (l, r) => (i(), d("form", {
      class: "cody-composer",
      "data-variant": e.variant,
      "data-compact": e.compact,
      "data-cody-component": "composer-surface",
      onSubmit: ce(ve, ["prevent"])
    }, [
      u("div", {
        class: "cody-composer-shell",
        "data-image-drag-active": le.value,
        onDragenter: te,
        onDragover: Be,
        onDragleave: Oe,
        onDrop: Fe
      }, [
        u("input", {
          ref_key: "imageInputRef",
          ref: y,
          class: "cody-composer-image-input",
          type: "file",
          accept: e.fileUploadEnabled ? void 0 : "image/png,image/jpeg,image/webp,image/gif",
          multiple: "",
          tabindex: "-1",
          "aria-hidden": "true",
          onChange: U
        }, null, 40, ro),
        K.value.length ? (i(), d("ul", co, [
          (i(!0), d(R, null, _(K.value, (p) => (i(), d("li", {
            key: p.id,
            class: "cody-composer-image",
            "data-kind": B(be)(p) ? "image" : "file"
          }, [
            B(be)(p) ? (i(), d("img", {
              key: 0,
              src: p.url,
              alt: p.name || "待发送图片"
            }, null, 8, mo)) : (i(), d("span", {
              key: 1,
              class: "cody-composer-file-name",
              title: p.name
            }, $(p.name), 9, po)),
            u("button", {
              type: "button",
              disabled: e.disabled,
              "aria-label": `移除附件 ${p.name || "附件"}`,
              onClick: (F) => e.fileUploadEnabled ? t("remove-attachment", p.id) : t("remove-image", p.id)
            }, "×", 8, fo)
          ], 8, uo))), 128))
        ])) : D("", !0),
        e.selectedSkills.length ? (i(), d("div", go, [
          (i(!0), d(R, null, _(e.selectedSkills, (p) => (i(), d("span", {
            key: p,
            class: "cody-composer-chip"
          }, [
            se(" $" + $(w(e.skills, p)) + " ", 1),
            u("button", {
              type: "button",
              disabled: e.disabled,
              "aria-label": `移除 Skill ${w(e.skills, p)}`,
              onClick: (F) => L(p)
            }, "×", 8, vo)
          ]))), 128))
        ])) : D("", !0),
        u("textarea", {
          ref_key: "draftInputRef",
          ref: c,
          value: e.draft,
          rows: "1",
          disabled: e.disabled,
          placeholder: e.placeholder,
          "aria-expanded": T.value,
          "aria-controls": T.value ? s : void 0,
          "aria-activedescendant": A.value,
          "aria-autocomplete": "list",
          onInput: q,
          onClick: S,
          onKeyup: S,
          onBlur: H,
          onPaste: z,
          onKeydown: ze
        }, null, 40, yo),
        T.value ? (i(), d("div", {
          key: 2,
          id: s,
          class: "cody-composer-skill-menu",
          role: "listbox",
          "aria-label": "可引用 Skills"
        }, [
          x.value.length === 0 ? (i(), d("p", ko, "没有匹配的 Skill")) : (i(!0), d(R, { key: 1 }, _(x.value, (p, F) => (i(), d("button", {
            id: b(F),
            key: p.value,
            class: pe(["cody-composer-skill-option", { active: F === C.value }]),
            type: "button",
            role: "option",
            "aria-selected": F === C.value,
            onMouseenter: (Q) => C.value = F,
            onMousedown: ce((Q) => ge(p.value), ["prevent"])
          }, [
            u("span", ho, "$" + $(p.label), 1),
            p.description ? (i(), d("span", $o, $(p.description), 1)) : D("", !0)
          ], 42, bo))), 128))
        ])) : D("", !0),
        u("div", wo, [
          Me(u("div", Co, [
            e.imageUploadEnabled || e.fileUploadEnabled ? (i(), d("button", {
              key: 0,
              class: "cody-composer-image-picker",
              type: "button",
              disabled: e.disabled || e.isUploadingImages,
              "aria-label": e.fileUploadEnabled ? "添加附件" : "添加图片",
              title: e.fileUploadEnabled ? "添加附件（任意格式，也可拖拽）" : "添加图片（也可粘贴或拖拽）",
              onClick: j
            }, [...r[7] || (r[7] = [
              u("svg", {
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                u("path", { d: "M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-13Z" }),
                u("circle", {
                  cx: "8.5",
                  cy: "8.5",
                  r: "1.5"
                }),
                u("path", { d: "m5 18 5.1-5.1a1.5 1.5 0 0 1 2.1 0l2.1 2.1 1.1-1.1a1.5 1.5 0 0 1 2.1 0L20 16.4" })
              ], -1)
            ])], 8, So)) : D("", !0),
            oe(l.$slots, "leading"),
            e.collaborationModes.length ? (i(), ye(B(a), {
              key: 1,
              label: "协作模式",
              "model-value": e.selectedCollaborationMode,
              options: e.collaborationModes,
              disabled: e.disabled || e.isRunning,
              "onUpdate:modelValue": r[0] || (r[0] = (p) => t("update:collaboration-mode", p))
            }, null, 8, ["model-value", "options", "disabled"])) : D("", !0),
            N(B(a), {
              label: "提交策略",
              "model-value": e.selectedSubmitMode,
              options: e.submitModes,
              disabled: e.disabled,
              "onUpdate:modelValue": r[1] || (r[1] = (p) => t("update:submit-mode", p))
            }, null, 8, ["model-value", "options", "disabled"]),
            e.models.length ? (i(), ye(B(a), {
              key: 2,
              label: "模型",
              "model-value": e.selectedModel,
              options: e.models,
              disabled: e.disabled || e.isRunning,
              "onUpdate:modelValue": r[2] || (r[2] = (p) => t("update:model", p))
            }, null, 8, ["model-value", "options", "disabled"])) : D("", !0),
            N(B(a), {
              label: "推理强度",
              "model-value": e.selectedReasoning,
              options: e.reasoningOptions,
              disabled: e.disabled || e.isRunning,
              "onUpdate:modelValue": r[3] || (r[3] = (p) => t("update:reasoning", p))
            }, null, 8, ["model-value", "options", "disabled"]),
            N(B(a), {
              label: "权限",
              "model-value": e.selectedPermission,
              options: e.permissionOptions,
              disabled: e.disabled || e.isRunning,
              "onUpdate:modelValue": r[4] || (r[4] = (p) => t("update:permission", p))
            }, null, 8, ["model-value", "options", "disabled"]),
            oe(l.$slots, "controls")
          ], 512), [
            [We, !e.compact]
          ]),
          u("div", xo, [
            e.isRunning ? (i(), d("button", {
              key: 0,
              class: "cody-composer-stop",
              type: "button",
              disabled: e.disabled,
              "aria-label": "停止当前回复",
              title: "停止当前回复",
              onClick: r[5] || (r[5] = (p) => t("stop"))
            }, [...r[8] || (r[8] = [
              u("span", {
                class: "cody-composer-stop-icon",
                "aria-hidden": "true"
              }, null, -1)
            ])], 8, Ao)) : D("", !0),
            u("button", {
              class: "cody-composer-send",
              type: "submit",
              disabled: !J.value,
              "aria-label": ee.value,
              title: ee.value
            }, [...r[9] || (r[9] = [
              u("svg", {
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                u("path", { d: "M12 19V5m0 0-6 6m6-6 6 6" })
              ], -1)
            ])], 8, Lo),
            e.collapsible ? (i(), d("button", {
              key: 1,
              class: "cody-composer-layout-toggle",
              type: "button",
              "aria-expanded": !e.compact,
              "aria-label": e.compact ? "展开输入设置" : "收起输入设置",
              title: e.compact ? "展开输入设置" : "收起输入设置",
              onClick: r[6] || (r[6] = (p) => t("update:compact", !e.compact))
            }, [
              (i(), d("svg", Mo, [
                u("path", {
                  d: e.compact ? "m7 14 5-5 5 5" : "m7 10 5 5 5-5"
                }, null, 8, Do)
              ]))
            ], 8, qo)) : D("", !0)
          ])
        ]),
        !e.compact && W.value ? (i(), d("p", Eo, $(W.value), 1)) : D("", !0),
        e.imageError ? (i(), d("p", Uo, $(e.imageError), 1)) : e.imageUploadEnabled && e.isUploadingImages ? (i(), d("p", To, "正在上传附件…")) : D("", !0)
      ], 40, io)
    ], 40, lo));
  }
});
function Ko() {
  const e = He(de());
  let o = null, a = null, n = 0;
  const t = () => {
    n += 1, a == null || a(), a = null, o == null || o.dispose(), o = null;
  }, c = async (x, T) => {
    t(), e.value = de(x);
    const A = n, W = lt(x, T);
    o = W, a = W.subscribe((K) => {
      o === W && n === A && (e.value = K);
    }), await W.start();
  }, y = async () => {
    await (o == null ? void 0 : o.refresh());
  }, m = async (x, T) => {
    if (!o) throw new Error("Conversation controller is not connected.");
    return o.submitUserMessage(x, T);
  }, h = async (x, T) => {
    if (!o) throw new Error("Conversation controller is not connected.");
    return o.retryFailedUserMessage(x, T);
  }, C = (x) => o == null ? void 0 : o.discardFailedUserMessage(x), g = async () => {
    if (!o) throw new Error("Conversation controller is not connected.");
    await o.interrupt();
  }, v = (x = "") => {
    t(), e.value = de(x);
  }, s = () => {
    t();
  };
  return Ke() && Ne(s), {
    state: O(() => e.value),
    connect: c,
    submitUserMessage: m,
    retryFailedUserMessage: h,
    discardFailedUserMessage: C,
    interrupt: g,
    refresh: y,
    reset: v,
    dispose: s
  };
}
export {
  Ho as CodyComposer,
  Wo as CodyConversation,
  Ie as CodyImagePreviewDialog,
  qe as CodyMarkdown,
  Ut as CodyRequestCard,
  Y as DEFAULT_CODY_MARKDOWN_LABELS,
  Vo as conversationEntriesFromState,
  Re as questionFieldsFromParams,
  xe as renderCodyMarkdown,
  ft as requestSummary,
  Ae as stabilizeStreamingMarkdown,
  Ko as useConversationController
};
