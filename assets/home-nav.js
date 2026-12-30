// 导航行为取自 Gothsec/dark-minimal 的 nav.astro（MIT），首页和两篇案例共用。
(() => {
  const nav = document.getElementById("main-nav");
  const maxScroll = 1000;
  let rafId = null;

  function updateNav() {
    if (window.scrollY > 0) {
      nav.classList.add("scrolling");
      const scrollProgress = Math.min(window.scrollY / maxScroll, 1);
      const easeProgress = 1 - Math.pow(1 - scrollProgress, 4);
      const minWidth = 528;
      const maxWidth = window.innerWidth * 0.8;
      const currentWidth = maxWidth - (maxWidth - minWidth) * easeProgress;
      if (window.innerWidth >= 768) nav.style.setProperty("width", `${currentWidth}px`);
    } else {
      nav.classList.remove("scrolling");
      nav.style.setProperty("width", "80%");
    }
    rafId = null;
  }
  addEventListener("scroll", () => { if (!rafId) rafId = requestAnimationFrame(updateNav); }, { passive: true });
  addEventListener("resize", updateNav);
  updateNav();

  // 以下只在首页起作用：案例页的导航指向另一个文件，没有 # 开头的链接。
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  if (!links.length) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const sections = links.map((a) => document.getElementById(a.hash.slice(1)));

  function mark(hash) {
    links.forEach((a) => {
      const on = a.hash === hash;
      a.classList.toggle("active", on);
      on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
    });
  }

  // 点了导航就先亮被点的那项；最后一节太短、滚不到判定线时也不会跳回上一项。访客自己再滚动才恢复自动判断。
  let pinned = null;
  links.forEach((a) => a.addEventListener("click", (e) => {
    const target = document.getElementById(a.hash.slice(1));
    if (!target) return;
    e.preventDefault();
    history.replaceState(null, "", a.hash);
    pinned = a.hash;
    mark(pinned);
    // 键盘用户跳过去以后，接着按 Tab 要从这一节往下走
    target.tabIndex = -1;
    target.style.outline = "none";
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" });
  }));
  ["pointerdown", "wheel", "touchstart", "keydown"].forEach((type) =>
    addEventListener(type, () => { pinned = null; }, { passive: true }));

  // 首页一节很短，看屏幕中线会在刚打开时就亮“项目”。改成：页顶亮第一项，页底亮最后一项，其余看哪一节的顶端越过屏幕上三分之一。
  function current() {
    const doc = document.documentElement;
    if (scrollY <= 8) return links[0].hash;
    if (scrollY + innerHeight >= doc.scrollHeight - 8) return links[links.length - 1].hash;
    const line = innerHeight / 3;
    let hash = links[0].hash;
    sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= line) hash = links[i].hash; });
    return hash;
  }
  let spyId = null;
  function spy() {
    spyId = null;
    mark(pinned || current());
  }
  addEventListener("scroll", () => { if (!spyId) spyId = requestAnimationFrame(spy); }, { passive: true });
  addEventListener("resize", spy);
  spy();
})();
