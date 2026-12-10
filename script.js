(() => {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  const preloader = $("#temple-preloader");

  // Header state + top scroll progress hairline.
  const header = $("#site-header");
  const scrollProgressFill = $("#scroll-progress-fill");
  const updateScrollUI = () => {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    header?.classList.toggle("is-scrolled", scrollY > 24);
    if (scrollProgressFill) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, scrollY / maxScroll));
      scrollProgressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
  };
  updateScrollUI();
  window.addEventListener("scroll", updateScrollUI, { passive: true });
  window.addEventListener("resize", updateScrollUI, { passive: true });

  // Smooth scrolling: Lenis is connected to GSAP's ticker and ScrollTrigger.
  let lenis = null;
  const initLenis = () => {
    if (reducedMotion || !window.Lenis || lenis) return;
    try {
      lenis = new Lenis({
        lerp: 0.09,
        smoothWheel: true,
        syncTouch: false,
        wheelMultiplier: 0.9,
        touchMultiplier: 1.05
      });
      if (window.gsap) {
        lenis.on("scroll", () => window.ScrollTrigger?.update());
        gsap.ticker.add(time => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
      } else {
        const raf = time => { lenis.raf(time); requestAnimationFrame(raf); };
        requestAnimationFrame(raf);
      }
      if (document.body.classList.contains("is-locked")) lenis.stop();
    } catch (error) {
      console.warn("Lenis could not be initialized. Native scrolling will be used.", error);
      lenis = null;
    }
  };

  // Anchor scrolling also works when external animation libraries are unavailable.
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute("href");
    if (!hash || hash === "#") return;
    const target = hash === "#top" ? document.body : $(hash);
    if (!target) return;
    event.preventDefault();
    if (lenis) lenis.scrollTo(target, { offset: -18 });
    else target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  });

  // Active navigation link tracking while scrolling.
  const navLinks = $$(".desktop-nav .nav-link");
  const observedSections = navLinks
    .map(link => {
      const id = link.getAttribute("href");
      return id && id.startsWith("#") ? $(id) : null;
    })
    .filter(Boolean);

  if (observedSections.length && "IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver(entries => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      const activeId = `#${visible.target.id}`;
      navLinks.forEach(link => {
        link.classList.toggle("is-active", link.getAttribute("href") === activeId);
      });
    }, { rootMargin: "-35% 0px -45% 0px", threshold: [0.1, 0.35, 0.6] });
    observedSections.forEach(section => navObserver.observe(section));
  }

  // Mobile navigation.
  const menuToggle = $("#menu-toggle");
  const mobileNav = $("#mobile-nav");
  const closeMenu = () => {
    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Open navigation menu");
    mobileNav?.classList.remove("is-open");
    mobileNav?.setAttribute("aria-hidden", "true");
    if (!preloader) {
      document.body.classList.remove("is-locked");
      lenis?.start();
    }
  };
  menuToggle?.addEventListener("click", () => {
    const opening = menuToggle.getAttribute("aria-expanded") !== "true";
    menuToggle.setAttribute("aria-expanded", String(opening));
    menuToggle.setAttribute("aria-label", opening ? "Close navigation menu" : "Open navigation menu");
    mobileNav?.classList.toggle("is-open", opening);
    mobileNav?.setAttribute("aria-hidden", String(!opening));
    document.body.classList.toggle("is-locked", opening);
    if (opening) lenis?.stop(); else lenis?.start();
  });
  $$("#mobile-nav a").forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });

  // Split the hero heading into word masks so Gujarati conjuncts are not split by character.
  const splitHeroHeading = (force = false) => {
    const heading = $("#hero-title");
    if (!heading || (heading.dataset.split === "true" && !force)) return;
    const source = heading.innerHTML.replace(/<br\s*\/?\s*>/gi, "\n");
    const lines = source.split("\n");
    heading.innerHTML = lines.map(line => {
      const clean = line.replace(/<[^>]*>/g, "").trim();
      const words = clean.split(/\s+/).filter(Boolean).map(word =>
        `<span class="hero-word-mask"><span class="hero-word">${word}</span></span>`
      ).join("");
      return `<span class="hero-title-line">${words}</span>`;
    }).join("");
    heading.dataset.split = "true";
  };

  // Simple English/Gujarati switch. All copy remains in HTML data attributes.
  const languageToggle = $("#language-toggle");
  let currentLanguage = document.documentElement.lang === "gu" ? "gu" : "en";
  languageToggle?.addEventListener("click", () => {
    currentLanguage = currentLanguage === "en" ? "gu" : "en";
    document.documentElement.lang = currentLanguage;
    $$('[data-en][data-gu]').forEach(node => { node.innerHTML = node.dataset[currentLanguage]; });
    splitHeroHeading(true);
    $(".language-en")?.classList.toggle("is-current", currentLanguage === "en");
    $(".language-gu")?.classList.toggle("is-current", currentLanguage === "gu");
    languageToggle.setAttribute("aria-label", currentLanguage === "en" ? "Switch to Gujarati" : "Switch to English");
    if (typeof renderMusicState === "function") renderMusicState(musicState);
    if (typeof syncDroneButtons === "function") syncDroneButtons();
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });

  // Desktop subtle custom cursor & magnetic buttons.
  
// ========================================
// PREMIUM DUAL CUSTOM CURSOR
// ========================================

const customCursor = $("#custom-cursor");
const cursorDot = $("#cursor-dot");

if (
    customCursor &&
    cursorDot &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !reducedMotion
) {
    let mouseX = -100;
    let mouseY = -100;

    let circleX = -100;
    let circleY = -100;

    let cursorRaf = 0;

    const tickCursor = () => {
        circleX += (mouseX - circleX) * 0.13;
        circleY += (mouseY - circleY) * 0.13;

        customCursor.style.left = `${circleX}px`;
        customCursor.style.top = `${circleY}px`;

        if (
            Math.abs(mouseX - circleX) > 0.1 ||
            Math.abs(mouseY - circleY) > 0.1
        ) {
            cursorRaf = requestAnimationFrame(tickCursor);
        } else {
            cursorRaf = 0;
        }
    };

    window.addEventListener("pointermove", e => {
        mouseX = e.clientX;
        mouseY = e.clientY;

        // Dot follows pointer instantly
        cursorDot.style.left = `${mouseX}px`;
        cursorDot.style.top = `${mouseY}px`;

        customCursor.classList.add("is-visible");
        cursorDot.classList.add("is-visible");

        if (!cursorRaf) {
            cursorRaf = requestAnimationFrame(tickCursor);
        }
    }, { passive: true });

    document.addEventListener("mouseleave", () => {
        customCursor.classList.remove("is-visible");
        cursorDot.classList.remove("is-visible");
    });

    // Interactive hover targets
    const hoverTargets = [
        "a",
        "button",
        "input",
        "textarea",
        "select",
        "[role='button']",
        ".stat-card",
        ".thumbnail",
        ".gallery-main",
        "#music-toggle",
        "#drone-play-toggle",
        "#drone-mute-toggle",
        "#drone-fullscreen-btn"
    ].join(", ");

    document.addEventListener("pointerover", e => {
        if (e.target.closest(hoverTargets)) {
            customCursor.classList.add("is-active");
        }
    });

    document.addEventListener("pointerout", e => {
        const leaving = e.target.closest(hoverTargets);
        const entering = e.relatedTarget?.closest(hoverTargets);

        if (leaving && !entering) {
            customCursor.classList.remove("is-active");
        }
    });

    // Magnetic buttons
    $$(".magnetic").forEach(el => {
        el.addEventListener("pointermove", e => {
            const rect = el.getBoundingClientRect();

            const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
            const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.16;

            el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
        });

        el.addEventListener("pointerleave", () => {
            el.style.transform = "";
        });
    });
}

  // Background music.
  const siteAudio = $("#site-audio");
  const musicButton = $("#music-toggle");
  const musicLabel = $("#music-toggle-label");
  const musicHint = $("#music-toggle-hint");
  const musicStatus = $("#music-status");
  const MUSIC_STORAGE_KEY = "bahucharaji-music-preference";
  const MUSIC_VOLUME = 0.38;
  let musicState = "off";
  let musicFadeFrame = 0;
  let musicUnavailable = false;

  const musicCopy = {
    en: {
      playing: ["Pause music", "NOW PLAYING", "Pause temple music", "Background music is playing."],
      off: ["Play music", "TEMPLE AMBIENCE", "Play temple music", "Background music is paused."],
      blocked: ["Tap to play", "TAP TO LISTEN", "Tap to start temple music", "Automatic playback was blocked. Tap the music button to listen."],
      unavailable: ["Music unavailable", "ADD MP3 FILE", "Temple music file is unavailable", "Add assets/audio/temple-ambient.mp3 to enable music."]
    },
    gu: {
      playing: ["સંગીત બંધ કરો", "હમણાં વાગે છે", "મંદિરનું સંગીત બંધ કરો", "પૃષ્ઠભૂમિ સંગીત વાગી રહ્યું છે."],
      off: ["સંગીત શરૂ કરો", "મંદિરનું સંગીત", "મંદિરનું સંગીત શરૂ કરો", "પૃષ્ઠભૂમિ સંગીત બંધ છે."],
      blocked: ["સાંભળવા ટૅપ કરો", "સાંભળવા ટૅપ કરો", "મંદિરનું સંગીત શરૂ કરવા ટૅપ કરો", "બ્રાઉઝરે આપમેળે સંગીત શરૂ થવા દીધું નથી. સંગીત બટન દબાવો."],
      unavailable: ["સંગીત ઉપલબ્ધ નથી", "MP3 ફાઇલ ઉમેરો", "મંદિરની સંગીત ફાઇલ ઉપલબ્ધ નથી", "સંગીત માટે assets/audio/temple-ambient.mp3 ઉમેરો."]
    }
  };

  const saveMusicPreference = value => {
    try { localStorage.setItem(MUSIC_STORAGE_KEY, value); } catch (_) { /* Storage may be disabled. */ }
  };
  const readMusicPreference = () => {
    try { return localStorage.getItem(MUSIC_STORAGE_KEY) || "auto"; } catch (_) { return "auto"; }
  };

  const renderMusicState = state => {
    musicState = state;
    if (!musicButton) return;
    const language = currentLanguage === "gu" ? "gu" : "en";
    const copy = musicCopy[language][state] || musicCopy.en[state];
    musicButton.classList.toggle("is-playing", state === "playing");
    musicButton.classList.toggle("is-unavailable", state === "unavailable");
    musicButton.setAttribute("aria-pressed", String(state === "playing"));
    musicButton.setAttribute("aria-label", copy[2]);
    musicButton.title = copy[2];
    if (musicLabel) musicLabel.textContent = copy[0];
    if (musicHint) musicHint.textContent = copy[1];
    if (musicStatus) musicStatus.textContent = copy[3];
  };

  const fadeMusicTo = (target, duration = 650) => new Promise(resolve => {
    if (!siteAudio) { resolve(); return; }
    window.cancelAnimationFrame(musicFadeFrame);
    const from = siteAudio.volume;
    const started = performance.now();
    const tick = now => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      siteAudio.volume = Math.max(0, Math.min(1, from + (target - from) * eased));
      if (progress < 1) musicFadeFrame = window.requestAnimationFrame(tick);
      else { musicFadeFrame = 0; resolve(); }
    };
    musicFadeFrame = window.requestAnimationFrame(tick);
  });

  const markMusicUnavailable = () => {
    musicUnavailable = true;
    renderMusicState("unavailable");
  };

  const playTempleMusic = async userInitiated => {
    if (!siteAudio || musicUnavailable) return;
    try {
      window.cancelAnimationFrame(musicFadeFrame);
      musicFadeFrame = 0;
      siteAudio.volume = 0;
      const playRequest = siteAudio.play();
      if (playRequest && typeof playRequest.then === "function") await playRequest;
      renderMusicState("playing");
      if (userInitiated) saveMusicPreference("on");
      fadeMusicTo(MUSIC_VOLUME, 850);
    } catch (error) {
      if (error && error.name === "NotAllowedError") {
        renderMusicState("blocked");
      } else {
        markMusicUnavailable();
        console.warn("Temple music could not be played. Check the local MP3 path.", error);
      }
    }
  };

  const pauseTempleMusic = async () => {
    if (!siteAudio) return;
    saveMusicPreference("off");
    renderMusicState("off");
    await fadeMusicTo(0, 260);
    siteAudio.pause();
  };

  if (siteAudio && musicButton) {
    siteAudio.volume = 0;
    siteAudio.addEventListener("error", markMusicUnavailable);
    musicButton.addEventListener("click", () => {
      if (!siteAudio.paused) pauseTempleMusic();
      else playTempleMusic(true);
    });
    renderMusicState("off");
  }

  // ==========================================================================
  // LIVING LEGACY COUNTERS (2000, 5000, 35, 300+)
  // ==========================================================================
  const statsSection = $("#legacy-stats");
  const statNumbers = $$(".stat-number");
  let statsAnimated = false;

  const animateStats = () => {
    if (statsAnimated || !statNumbers.length) return;
    statsAnimated = true;

    statNumbers.forEach((el, idx) => {
      const target = Number(el.dataset.target || 0);
      const suffix = el.dataset.suffix || "";
      const card = el.closest(".stat-card");
      card?.classList.add("is-counted");

      if (reducedMotion) {
        el.textContent = `${target}${suffix}`;
        return;
      }

      const duration = 2000 + idx * 140;
      const startTime = performance.now();

      const step = now => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);
        // Smooth expo-out curve for luxury deceleration near the final figure.
        const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        const currentVal = Math.round(eased * target);
        el.textContent = `${currentVal}${t === 1 ? suffix : ""}`;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  };

  // ==========================================================================
  // AERIAL DRONE VIDEO CONTROLS & FALLBACK
  // ==========================================================================
  const aerialFrame = $("#aerial-frame");
  const droneVideo = $("#drone-video");
  const dronePlayToggle = $("#drone-play-toggle");
  const dronePlayIcon = $("#drone-play-icon");
  const dronePlayText = $("#drone-play-text");
  const droneMuteToggle = $("#drone-mute-toggle");
  const droneMuteIcon = $("#drone-mute-icon");
  const droneMuteText = $("#drone-mute-text");
  const droneFullscreenBtn = $("#drone-fullscreen-btn");
  let droneHasStream = false;
  let droneManuallyPaused = false;

  const syncDroneButtons = () => {
    const lang = currentLanguage === "gu" ? "gu" : "en";
    if (droneVideo && dronePlayToggle) {
      const playing = !droneVideo.paused && droneHasStream;
      dronePlayToggle.setAttribute("aria-pressed", String(playing));
      if (dronePlayIcon) dronePlayIcon.textContent = playing ? "❚❚" : "▶";
      if (dronePlayText) {
        dronePlayText.textContent = playing
          ? (lang === "gu" ? "થોભો" : "Pause")
          : (lang === "gu" ? "ચલાવો" : "Play");
      }
      dronePlayToggle.setAttribute("aria-label", playing ? "Pause aerial film" : "Play aerial film");
    }
    if (droneVideo && droneMuteToggle) {
      const muted = droneVideo.muted;
      droneMuteToggle.setAttribute("aria-pressed", String(!muted));
      if (droneMuteIcon) droneMuteIcon.textContent = muted ? "🔇" : "🔊";
      if (droneMuteText) {
        droneMuteText.textContent = muted
          ? (lang === "gu" ? "મ્યૂટ" : "Muted")
          : (lang === "gu" ? "અવાજ ચાલુ" : "Sound On");
      }
      droneMuteToggle.setAttribute("aria-label", muted ? "Unmute aerial film" : "Mute aerial film");
    }
  };

  if (droneVideo && aerialFrame) {
    const markVideoReady = () => {
      droneHasStream = true;
      aerialFrame.classList.add("has-video");
      syncDroneButtons();
    };
    const markVideoFallback = () => {
      droneHasStream = false;
      aerialFrame.classList.remove("has-video");
      syncDroneButtons();
    };

    droneVideo.addEventListener("loadeddata", markVideoReady);
    droneVideo.addEventListener("canplay", markVideoReady);
    droneVideo.addEventListener("error", markVideoFallback);
    $$("source", droneVideo).forEach(src => src.addEventListener("error", markVideoFallback));
    droneVideo.addEventListener("play", syncDroneButtons);
    droneVideo.addEventListener("pause", syncDroneButtons);

    if (droneVideo.readyState >= 2) markVideoReady();

    dronePlayToggle?.addEventListener("click", async () => {
      if (!droneHasStream) return;
      if (droneVideo.paused) {
        droneManuallyPaused = false;
        try { await droneVideo.play(); } catch (_) { /* Autoplay policy fallback */ }
      } else {
        droneManuallyPaused = true;
        droneVideo.pause();
      }
      syncDroneButtons();
    });

    droneMuteToggle?.addEventListener("click", () => {
      droneVideo.muted = !droneVideo.muted;
      syncDroneButtons();
    });

    droneFullscreenBtn?.addEventListener("click", () => {
      if (document.fullscreenElement) {
        document.exitFullscreen?.();
      } else if (aerialFrame.requestFullscreen) {
        aerialFrame.requestFullscreen().catch(() => {});
      }
    });

    if ("IntersectionObserver" in window) {
      const videoObserver = new IntersectionObserver(entries => {
        const entry = entries[0];
        if (!entry || !droneHasStream) return;
        if (entry.isIntersecting && !droneManuallyPaused) {
          droneVideo.play().catch(() => {});
        } else if (!entry.isIntersecting && !droneVideo.paused) {
          droneVideo.pause();
        }
      }, { threshold: 0.25 });
      videoObserver.observe(aerialFrame);
    }
    syncDroneButtons();
  }

  // ==========================================================================
  // HERO & SCROLL CHOREOGRAPHY (runs when preloader parts)
  // ==========================================================================
  const animateHeroEntrance = () => {
    if (reducedMotion || !window.gsap) return;
    const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
    intro
      .from(".site-header", { yPercent: -105, duration: 0.9 }, 0)
      .from(".hero-eyebrow", { y: 18, autoAlpha: 0, duration: 0.65 }, 0.12)
      .from(".hero-word", { yPercent: 118, duration: 1.2, stagger: 0.1, ease: "power4.out" }, 0.2)
      .from(".hero-subtitle, .hero-description, .hero-buttons", { y: 22, autoAlpha: 0, duration: 0.8, stagger: 0.12 }, 0.65)
      .from(".hero-caption, .scroll-cue", { y: 12, autoAlpha: 0, duration: 0.65, stagger: 0.1 }, 0.95);
  };

  const initScrollAnimations = () => {
    if (!reducedMotion && window.gsap && window.ScrollTrigger) {
      root.classList.add("has-gsap");
      gsap.registerPlugin(ScrollTrigger);

      gsap.to(".hero-image", {
        yPercent: 12,
        scale: 1.13,
        ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
      });
      gsap.to(".hero-ornament", {
        rotation: 115,
        ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 1.2 }
      });

      $$(".reveal").forEach(element => {
        gsap.fromTo(element,
          { y: 34, autoAlpha: 0 },
          {
            y: 0, autoAlpha: 1, duration: 0.95, ease: "power3.out",
            scrollTrigger: { trigger: element, start: "top 86%", once: true }
          }
        );
      });

      gsap.fromTo(".quick-item",
        { y: 20, autoAlpha: 0 },
        {
          y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.12, ease: "power3.out",
          scrollTrigger: { trigger: ".quick-info", start: "top 90%", once: true }
        }
      );

      $$(".bandhani-divider").forEach(divider => {
        gsap.fromTo(divider, { scaleX: 0 }, {
          scaleX: 1, duration: 1.4, ease: "power3.inOut",
          scrollTrigger: { trigger: divider, start: "top 92%", once: true }
        });
      });

      gsap.fromTo(".heritage-photo-frame", { clipPath: "inset(0 0 100% 0)" }, {
        clipPath: "inset(0 0 0% 0)", duration: 1.35, ease: "power4.inOut",
        scrollTrigger: { trigger: ".heritage-visual", start: "top 78%", once: true }
      });

      if (statsSection) {
        ScrollTrigger.create({
          trigger: statsSection,
          start: "top 80%",
          once: true,
          onEnter: animateStats
        });
      }

      if (aerialFrame) {
        gsap.fromTo(aerialFrame,
          { clipPath: "inset(4% 4% 4% 4% round 24px)", scale: 0.97 },
          {
            clipPath: "inset(0% 0% 0% 0% round 20px)",
            scale: 1,
            duration: 1.25,
            ease: "power3.out",
            scrollTrigger: { trigger: aerialFrame, start: "top 82%", once: true }
          }
        );
      }

      gsap.to(".visit-card-pattern", {
        rotation: 45, ease: "none",
        scrollTrigger: { trigger: ".visit-card", start: "top bottom", end: "bottom top", scrub: 1 }
      });

      ScrollTrigger.refresh();
    } else if (statsSection && "IntersectionObserver" in window) {
      const statsObserver = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          animateStats();
          statsObserver.disconnect();
        }
      }, { threshold: 0.25 });
      statsObserver.observe(statsSection);
    } else {
      animateStats();
    }
  };

  // ==========================================================================
  // FULL-LOAD PRELOADER CONTROLLER
  // Opens ONLY after window load, fonts, and eager visual assets finish loading.
  // ==========================================================================
  const runFullLoadPreloader = () => {
    splitHeroHeading();

    if (!preloader) {
      document.body.classList.remove("is-locked");
      root.classList.remove("js-loading");
      initLenis();
      initScrollAnimations();
      animateHeroEntrance();
      return;
    }

    const percentNode = $("#preloader-percent");
    const barNode = $("#preloader-bar");
    const ringNode = $("#preloader-ring-progress");
    const statusNode = $("#preloader-status-text");
    const ringCircumference = 452.39;

    const eagerImages = $$("img").filter(img => img.loading !== "lazy");
    const totalTasks = Math.max(3, eagerImages.length + 2); // eager images + fonts + window.load
    let completedTasks = 0;
    let allLoaded = false;
    let displayedProgress = 0;
    let opened = false;

    const markTaskDone = () => {
      completedTasks = Math.min(totalTasks, completedTasks + 1);
    };

    // 1. Track eager images (resolving cleanly on either load or error so missing files never hang).
    eagerImages.forEach(img => {
      if (img.complete) {
        markTaskDone();
      } else {
        const done = () => {
          img.removeEventListener("load", done);
          img.removeEventListener("error", done);
          markTaskDone();
        };
        img.addEventListener("load", done);
        img.addEventListener("error", done);
      }
    });

    // 2. Track webfont loading.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(markTaskDone).catch(markTaskDone);
    } else {
      markTaskDone();
    }

    // 3. Track window load (all stylesheets, scripts, eager assets).
    const finalizeLoad = () => {
      if (allLoaded) return;
      allLoaded = true;
      completedTasks = totalTasks;
      if (statusNode) {
        statusNode.textContent = currentLanguage === "gu" ? "દર્શન તૈયાર છે" : "SANCTUARY READY";
      }
    };

    if (document.readyState === "complete") {
      finalizeLoad();
    } else {
      window.addEventListener("load", finalizeLoad, { once: true });
    }

    // Safety fallback timeout (9s) so an unresponsive external network cannot trap the user.
    const safetyTimer = window.setTimeout(finalizeLoad, 9000);

    const openSite = () => {
      if (opened) return;
      opened = true;
      window.clearTimeout(safetyTimer);
      preloader.classList.add("is-done");
      document.body.classList.remove("is-locked");
      root.classList.remove("js-loading");

      initLenis();
      initScrollAnimations();

      if (readMusicPreference() !== "off" && siteAudio && musicButton) {
        window.setTimeout(() => playTempleMusic(false), 450);
      }

      if (!reducedMotion && window.gsap) {
        const exitTl = gsap.timeline({
          onComplete: () => preloader.remove()
        });
        exitTl
          .to(".preloader-center, .preloader-coordinate, .preloader-frame", {
            y: -18,
            autoAlpha: 0,
            duration: 0.45,
            ease: "power2.in"
          }, 0)
          .to(".preloader-curtain-top", {
            yPercent: -102,
            duration: 0.9,
            ease: "power4.inOut",
            onStart: animateHeroEntrance
          }, 0.18)
          .to(".preloader-curtain-bottom", {
            yPercent: 102,
            duration: 0.9,
            ease: "power4.inOut"
          }, 0.18)
          .to(preloader, {
            autoAlpha: 0,
            duration: 0.25
          }, 0.92);
      } else {
        preloader.style.opacity = "0";
        window.setTimeout(() => preloader.remove(), 450);
      }
    };

    const renderProgress = () => {
      const targetProgress = allLoaded
        ? 100
        : Math.min(92, Math.round((completedTasks / totalTasks) * 92));

      displayedProgress += (targetProgress - displayedProgress) * (allLoaded ? 0.18 : 0.12);
      if (allLoaded && displayedProgress > 99.3) displayedProgress = 100;

      const rounded = Math.round(displayedProgress);
      if (percentNode) percentNode.textContent = `${String(rounded).padStart(2, "0")}%`;
      if (barNode) barNode.style.transform = `scaleX(${(displayedProgress / 100).toFixed(4)})`;
      if (ringNode) {
        ringNode.style.strokeDashoffset = String(
          ringCircumference * (1 - displayedProgress / 100)
        );
      }

      if (allLoaded && rounded >= 100) {
        window.setTimeout(openSite, reducedMotion ? 80 : 260);
        return;
      }
      requestAnimationFrame(renderProgress);
    };

    requestAnimationFrame(renderProgress);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runFullLoadPreloader, { once: true });
  } else {
    runFullLoadPreloader();
  }

  // ==========================================================================
  // GALLERY SLIDESHOW & LIGHTBOX
  // ==========================================================================
  const slides = [
    {
      src: "assets/images/imggallery 1.png",
      alt: ""
    
    },
    {
      src: "assets/images/imaggallery2.jpeg",
      alt: ""
      
    },
    {
      src: "assets/images/bg.png",
      alt: ""
      
    },
    {
      src: "assets/images/imaggallery4.jpeg",
      alt: ""
      
    }
  ];

  const galleryViewer = $("#gallery-viewer");
  const galleryImage = $("#gallery-image");
  const galleryTitle = $("#gallery-title");
  const galleryCaption = $("#gallery-caption");
  const galleryCurrent = $("#gallery-current");
  const galleryTotal = $("#gallery-total");
  const galleryProgress = $("#gallery-progress-bar");
  const thumbnails = $$(".thumbnail");
  const galleryMeta = $(".gallery-meta");
  let activeSlide = 0;
  let busy = false;
  let galleryVisible = false;
  let galleryHovered = false;
  let progressTween = null;
  let autoplayFallback = null;
  const autoplayDelay = 5.4;

  if (galleryTotal) galleryTotal.textContent = String(slides.length).padStart(2, "0");

  const syncGalleryText = index => {
    const slide = slides[index];
    if (!slide || !galleryImage) return;
    galleryImage.src = slide.src;
    galleryImage.alt = slide.alt;
    if (galleryTitle) galleryTitle.textContent = slide.title;
    if (galleryCaption) galleryCaption.textContent = slide.caption;
    if (galleryCurrent) galleryCurrent.textContent = String(index + 1).padStart(2, "0");
    thumbnails.forEach((button, i) => {
      button.classList.toggle("is-current", i === index);
      button.setAttribute("aria-pressed", String(i === index));
    });
    if (galleryProgress && window.gsap) gsap.set(galleryProgress, { scaleX: 0 });
    else if (galleryProgress) galleryProgress.style.transform = "scaleX(0)";
  };

  const stopAutoplay = () => {
    progressTween?.kill();
    progressTween = null;
    if (autoplayFallback) window.clearTimeout(autoplayFallback);
    autoplayFallback = null;
  };

  const canAutoplay = () => !reducedMotion && galleryVisible && !galleryHovered && !document.hidden && !$("#lightbox")?.classList.contains("is-open");
  const startAutoplay = () => {
    stopAutoplay();
    if (!canAutoplay() || !galleryProgress) return;
    if (window.gsap) {
      progressTween = gsap.to(galleryProgress, {
        scaleX: 1,
        duration: autoplayDelay,
        ease: "none",
        onComplete: () => goToSlide(activeSlide + 1)
      });
    } else {
      autoplayFallback = window.setTimeout(() => goToSlide(activeSlide + 1), autoplayDelay * 1000);
    }
  };

  const updateLightboxImage = () => {
    const slide = slides[activeSlide];
    const lightboxImage = $("#lightbox-image");
    const lightboxCaption = $("#lightbox-caption");
    if (lightboxImage && slide) {
      lightboxImage.src = slide.src;
      lightboxImage.alt = slide.alt;
    }
    if (lightboxCaption && slide) lightboxCaption.textContent = slide.title;
  };

  function goToSlide(index) {
    if (!slides.length || !galleryImage || busy) return;
    const nextIndex = (index + slides.length) % slides.length;
    if (nextIndex === activeSlide) { startAutoplay(); return; }
    stopAutoplay();
    busy = true;
    activeSlide = nextIndex;

    const applyNewSlide = () => {
      syncGalleryText(activeSlide);
      updateLightboxImage();
      if (reducedMotion || !window.gsap) {
        busy = false;
        startAutoplay();
        return;
      }
      gsap.set(galleryImage, { clipPath: "inset(0 0 0 100%)", scale: 1.14, opacity: 1 });
      const timeline = gsap.timeline({ onComplete: () => { busy = false; startAutoplay(); } });
      timeline
        .to(galleryImage, { clipPath: "inset(0 0 0 0%)", duration: 1.05, ease: "power4.inOut" }, 0)
        .to(galleryImage, { scale: 1, duration: 1.8, ease: "power3.out" }, 0)
        .fromTo(galleryMeta, { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: "power3.out" }, 0.35);
    };

    if (window.gsap && !reducedMotion) {
      gsap.to(galleryImage, { opacity: 0.15, duration: 0.18, ease: "power1.out", onComplete: applyNewSlide });
    } else {
      applyNewSlide();
    }
  }

  if (thumbnails.length) {
    thumbnails.forEach((button, index) => {
      button.addEventListener("click", () => { goToSlide(index); });
    });
  }
  $("#gallery-next")?.addEventListener("click", () => goToSlide(activeSlide + 1));
  $("#gallery-prev")?.addEventListener("click", () => goToSlide(activeSlide - 1));
  $("#gallery-next-mobile")?.addEventListener("click", () => goToSlide(activeSlide + 1));
  $("#gallery-prev-mobile")?.addEventListener("click", () => goToSlide(activeSlide - 1));

  galleryViewer?.addEventListener("mouseenter", () => { galleryHovered = true; stopAutoplay(); });
  galleryViewer?.addEventListener("mouseleave", () => { galleryHovered = false; startAutoplay(); });
  galleryViewer?.addEventListener("focusin", () => { galleryHovered = true; stopAutoplay(); });
  galleryViewer?.addEventListener("focusout", event => {
    if (!galleryViewer.contains(event.relatedTarget)) { galleryHovered = false; startAutoplay(); }
  });
  galleryViewer?.addEventListener("keydown", event => {
    if (event.key === "ArrowRight") goToSlide(activeSlide + 1);
    if (event.key === "ArrowLeft") goToSlide(activeSlide - 1);
  });

  let touchStartX = 0;
  galleryViewer?.addEventListener("touchstart", event => { touchStartX = event.changedTouches[0].clientX; }, { passive: true });
  galleryViewer?.addEventListener("touchend", event => {
    const distance = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(distance) > 45) goToSlide(activeSlide + (distance < 0 ? 1 : -1));
  }, { passive: true });

  if (galleryViewer && "IntersectionObserver" in window) {
    const galleryObserver = new IntersectionObserver(entries => {
      galleryVisible = entries.some(entry => entry.isIntersecting);
      if (galleryVisible) startAutoplay(); else stopAutoplay();
    }, { threshold: 0.18 });
    galleryObserver.observe(galleryViewer);
  } else {
    galleryVisible = Boolean(galleryViewer);
  }
  document.addEventListener("visibilitychange", () => document.hidden ? stopAutoplay() : startAutoplay());
  syncGalleryText(0);

  // Accessible full-screen gallery lightbox.
  const lightbox = $("#lightbox");
  const openLightbox = () => {
    if (!lightbox) return;
    updateLightboxImage();
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
    lenis?.stop();
    stopAutoplay();
    $("#lightbox-close")?.focus();
  };
  const closeLightbox = () => {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
    lenis?.start();
    startAutoplay();
    $("#gallery-open")?.focus();
  };
  $("#gallery-open")?.addEventListener("click", openLightbox);
  $("#lightbox-close")?.addEventListener("click", closeLightbox);
  $("#lightbox-prev")?.addEventListener("click", () => goToSlide(activeSlide - 1));
  $("#lightbox-next")?.addEventListener("click", () => goToSlide(activeSlide + 1));
  lightbox?.addEventListener("click", event => { if (event.target === lightbox) closeLightbox(); });
  document.addEventListener("keydown", event => {
    if (!lightbox?.classList.contains("is-open")) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowRight") goToSlide(activeSlide + 1);
    if (event.key === "ArrowLeft") goToSlide(activeSlide - 1);
  });

  // Footer year.
  const year = $("#current-year");
  if (year) year.textContent = new Date().getFullYear();
})();
