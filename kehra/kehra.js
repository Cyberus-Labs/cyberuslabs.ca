// Grows each [data-grow] section as it scrolls toward the middle of the screen,
// then shrinks it again as it scrolls away.
// Sets a --grow custom property (0 to 1) that kehra.css uses for scale, opacity and glow.
(() => {
  const sections = Array.from(document.querySelectorAll("[data-grow]"));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!sections.length) {
    return;
  }

  let ticking = false;

  const update = () => {
    ticking = false;
    const viewport = window.innerHeight;

    sections.forEach((section) => {
      if (reduceMotion.matches) {
        section.style.setProperty("--grow", "1");
        return;
      }

      const rect = section.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      // Distance of the section's centre from the middle of the screen:
      // 0 at the middle, 1 at the top or bottom edge.
      const distance = Math.abs(center - viewport / 2) / (viewport / 2);
      // Full size while within 20% of the middle, shrinking to 0 by the edge.
      const grow = Math.min(1, Math.max(0, (1 - distance) / 0.8));
      section.style.setProperty("--grow", grow.toFixed(3));
    });
  };

  const requestUpdate = () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  };

  update();
  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  reduceMotion.addEventListener("change", requestUpdate);
})();

// Click-to-enlarge: any img[data-zoom] opens full size in the lightbox dialog.
(() => {
  const lightbox = document.querySelector("[data-lightbox]");
  const lightboxImg = document.querySelector("[data-lightbox-img]");
  const closeButton = document.querySelector("[data-lightbox-close]");
  const images = Array.from(document.querySelectorAll("img[data-zoom]"));

  if (!lightbox || !lightboxImg || typeof lightbox.showModal !== "function") {
    return;
  }

  let lastFocused = null;

  const open = (img) => {
    lastFocused = img;
    lightboxImg.src = img.currentSrc || img.src;
    lightboxImg.alt = img.alt;
    lightbox.showModal();
    closeButton.focus();
  };

  const close = () => {
    lightbox.close();
  };

  // Expand icon: two arrows pointing out to the NE and SW corners.
  const iconSvg =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" ' +
    'stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<polyline points="14 4 20 4 20 10"/><line x1="20" y1="4" x2="13.5" y2="10.5"/>' +
    '<polyline points="10 20 4 20 4 14"/><line x1="4" y1="20" x2="10.5" y2="13.5"/></svg>';

  images.forEach((img) => {
    // Wrap each screenshot so the icon can sit in its corner.
    const wrap = document.createElement("span");
    wrap.className = "zoom-wrap";
    img.parentNode.insertBefore(wrap, img);
    wrap.appendChild(img);
    const icon = document.createElement("span");
    icon.className = "zoom-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = iconSvg;
    wrap.appendChild(icon);

    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", `Enlarge screenshot: ${img.alt}`);
    img.addEventListener("click", () => open(img));
    img.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open(img);
      }
    });
  });

  // Clicking anywhere (image, backdrop or close button) closes it; Escape is handled by <dialog>.
  lightbox.addEventListener("click", close);
  lightbox.addEventListener("close", () => {
    lightboxImg.src = "";
    if (lastFocused) {
      lastFocused.focus({ preventScroll: true });
    }
  });
})();
