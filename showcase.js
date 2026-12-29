(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const observer = new IntersectionObserver((entries, activeObserver) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        activeObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
    revealItems.forEach(item => observer.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add("is-visible"));
  }

  const progress = document.getElementById("readingProgress");
  let ticking = false;
  const updateProgress = () => {
    if (!progress) return;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    progress.style.width = (ratio * 100).toFixed(2) + "%";
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateProgress);
  }, { passive: true });
  updateProgress();

  const chapterArt = document.querySelector(".chapter-art");
  if (chapterArt && !reduceMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    chapterArt.addEventListener("pointermove", event => {
      const rect = chapterArt.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      chapterArt.style.setProperty("--art-x", (x * 12).toFixed(2) + "px");
      chapterArt.style.setProperty("--art-y", (y * 10).toFixed(2) + "px");
    });
    chapterArt.addEventListener("pointerleave", () => {
      chapterArt.style.removeProperty("--art-x");
      chapterArt.style.removeProperty("--art-y");
    });
  }

  document.querySelectorAll(".tech-card").forEach((card, index) => {
    card.style.setProperty("--card-order", String(index));
  });
})();
