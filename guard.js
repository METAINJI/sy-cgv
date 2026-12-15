// 개발자 도구 차단: 열려 있는 동안 화면을 덮고 조작을 막음 (닫으면 원래 화면 그대로 복귀)
// 브라우저 쪽 방어는 우회할 수 있으므로 보조 수단. 실제 보안은 서버(Worker)가 담당
(() => {
  if (["localhost", "127.0.0.1", ""].includes(location.hostname)) return; // 내 PC 개발 중에는 꺼 둠

  const root = document.documentElement;
  const touch = matchMedia("(hover:none)").matches && navigator.maxTouchPoints > 0; // 폰·태블릿은 제외 (터치 노트북은 포함)
  const STYLE = "position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:20px;background:var(--bg,#fff);color:var(--ink,#111827);font:16px/1.65 var(--font,system-ui,sans-serif);text-align:center;word-break:keep-all";
  let open = false, box = null, hit = false;

  // 콘솔이 열리면 브라우저가 이 객체의 id를 읽으며 hit가 true가 됨 (Chrome 계열)
  const probe = new Image();
  Object.defineProperty(probe, "id", { get() { hit = true; return ""; } });

  function makeBox() {
    const el = document.createElement("div");
    el.setAttribute("style", STYLE);
    el.attachShadow({ mode: "closed" }).innerHTML =
      '<div><p style="margin:0;font-size:1.25rem;font-weight:700">개발자 도구를 닫아 주세요</p>' +
      '<p style="margin:8px 0 0;font-size:.9rem;opacity:.7">개발자 도구가 열려 있는 동안에는 화면을 사용할 수 없습니다.<br>닫으면 이어서 사용할 수 있습니다.</p></div>';
    return el;
  }

  // 현재 상태(open)에 화면을 맞춤. 덮개를 지우거나 inert를 풀어도 바로 되돌림
  function render() {
    if (open) {
      box ||= makeBox();
      if (box.getAttribute("style") !== STYLE) box.setAttribute("style", STYLE);
      if (!box.isConnected) root.append(box);
    } else if (box) { box.remove(); box = null; }
    if (document.body && document.body.inert !== open) document.body.inert = open;
  }

  // 디버거 감지: 개발자 도구가 열려 있으면 debugger 문에서 멈춰 시간이 오래 걸림 (크기·콘솔로 못 잡을 때 사용)
  const dbg = new Function("debugger");
  function paused() { const t = performance.now(); dbg(); return performance.now() - t > 100; }

  function check() {
    if (document.hidden) return;
    hit = false;
    if (!touch) { console.log(probe); console.clear(); }
    // 창 크기: 한쪽 축만 크게 줄었을 때만 도구가 붙은 것으로 판단 (브라우저 확대는 두 축이 함께 줄어 제외)
    const w = outerWidth - innerWidth > 160, h = outerHeight - innerHeight > 160;
    const next = hit || (!touch && w !== h) || (!touch && paused());
    if (next !== open) { open = next; render(); }
  }

  new MutationObserver(() => open && render()).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["inert", "style"] });

  // 단축키: F12, Ctrl/Cmd+Shift+I·J·C, Cmd+Option+I·J·C, Ctrl/Cmd+U
  addEventListener("keydown", (e) => {
    const k = String(e.key).toLowerCase(), c = e.ctrlKey || e.metaKey;
    if (open || k === "f12" || (c && (e.shiftKey || e.altKey) && "ijc".includes(k)) || (c && k === "u")) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  // 열려 있는 동안 클릭·제출 등 모든 입력 차단 (화면 전환 방지)
  ["click", "pointerdown", "mousedown", "touchstart", "submit", "input"].forEach((t) =>
    addEventListener(t, (e) => { if (open) { e.preventDefault(); e.stopImmediatePropagation(); } }, true));

  addEventListener("resize", check);
  document.addEventListener("DOMContentLoaded", render);
  setInterval(check, 500);
  check();
})();
