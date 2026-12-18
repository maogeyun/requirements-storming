(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nav = document.getElementById('promoNav');
  var progressFill = document.getElementById('scrollProgressFill');
  var navSteam = document.getElementById('navSteamCta');
  var menuToggle = document.getElementById('menuToggle');
  var menuClose = document.getElementById('menuClose');
  var drawer = document.getElementById('promoDrawer');
  var hero = document.getElementById('hero');
  var spyLinks = Array.prototype.slice.call(document.querySelectorAll('[data-spy]'));
  var sections = ['hero', 'gameplay', 'screenshots', 'roadmap'].map(function (id) {
    return document.getElementById(id);
  }).filter(Boolean);

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function updateScrollChrome() {
    var doc = document.documentElement;
    var max = Math.max(1, doc.scrollHeight - window.innerHeight);
    var pct = clamp((window.scrollY / max) * 100, 0, 100);
    progressFill.style.width = pct + '%';
    if (hero) {
      var past = window.scrollY > hero.offsetTop + hero.offsetHeight - 80;
      nav.classList.toggle('is-past-hero', past);
    }
    var active = 'hero';
    var marker = window.scrollY + nav.offsetHeight + 28;
    sections.forEach(function (sec) {
      if (sec.offsetTop <= marker) active = sec.id;
    });
    spyLinks.forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('data-spy') === active);
    });
  }

  function closeDrawer() {
    drawer.hidden = true;
    menuToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  function openDrawer() {
    drawer.hidden = false;
    menuToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  menuToggle.addEventListener('click', function () {
    if (drawer.hidden) openDrawer();
    else closeDrawer();
  });
  menuClose.addEventListener('click', closeDrawer);
  drawer.addEventListener('click', function (e) {
    if (e.target === drawer) closeDrawer();
  });
  drawer.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () {
      closeDrawer();
    });
  });

  window.addEventListener('scroll', updateScrollChrome, { passive: true });
  window.addEventListener('resize', updateScrollChrome);
  updateScrollChrome();

  // ── Stamp cards + combo ──
  var fan = document.getElementById('playFan');
  var live = document.getElementById('stampLive');
  var cards = Array.prototype.slice.call(fan.querySelectorAll('.play-card'));
  var current = null;
  var seen = {};
  var combo = document.getElementById('warCombo');
  var receipt = document.getElementById('warReceipt');
  var receiptProgress = document.getElementById('receiptProgress');
  var receiptHours = document.getElementById('receiptHours');
  var receiptBadge = document.getElementById('receiptBadge');
  var receiptTitle = document.getElementById('receiptTitle');
  var receiptSub = document.getElementById('receiptSub');
  var receiptFill = document.getElementById('receiptFill');
  var receiptCaution = document.getElementById('receiptCaution');

  var RECEIPTS = {
    default: {
      progress: 68,
      hoursHtml: '剩 <b>24h</b>',
      badge: '待出牌',
      badgeClass: '',
      title: '点上方任意一张牌，试一回合真实 Sprint',
      sub: '每回合 40h 工时预算，一边把需求推到 200，一边抢唯一 MVP。',
      fill: '34%',
      caution: false
    },
    'S-01': {
      progress: 74,
      hoursHtml: '剩 <b>8h</b>',
      badge: '已合入',
      badgeClass: 'is-cobalt',
      title: '核心模块落地：需求 68 → 74，工时 24h → 8h',
      sub: '稳扎稳打推进主轨，距离下一个里程碑还差 26 点。',
      fill: '37%',
      caution: false
    },
    'B-02': {
      progress: 68,
      hoursHtml: '剩 <b>32h</b>',
      badge: '续命 +8h',
      badgeClass: 'is-orange',
      title: '冰美式续命成功：剩余工时 24h → 32h',
      sub: '0h 消耗白嫖 8 小时额度，这回合还能再打一张大牌。',
      fill: '34%',
      caution: false
    },
    'C-14': {
      progress: 68,
      hoursHtml: '剩 <b>24h</b>',
      badge: '反制生效',
      badgeClass: 'is-crimson',
      title: '当场拦截产品经理甩锅，背刺伤害归零！',
      sub: '0h 瞬发反制，保住本回合工时和绩效评分。',
      fill: '34%',
      caution: false
    },
    'E-03': {
      progress: 68,
      hoursHtml: '临时轨 <b>+20</b>',
      badge: 'P0 加塞!',
      badgeClass: 'is-crimson',
      title: '老板临时加塞 20 点紧急轨：先完成额外 +3 分！',
      sub: '全队工时告急，不接掉绩效，接了冲 MVP。',
      fill: '34%',
      caution: true
    }
  };

  function animateNumber(el, to) {
    var from = parseInt(el.textContent, 10);
    if (isNaN(from) || reduce || from === to) {
      el.textContent = String(to);
      return;
    }
    var start = performance.now();
    var dur = 280;
    function frame(now) {
      var t = clamp((now - start) / dur, 0, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = String(Math.round(from + (to - from) * eased));
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function applyReceipt(key) {
    var state = RECEIPTS[key] || RECEIPTS.default;
    receipt.setAttribute('data-state', key);
    animateNumber(receiptProgress, state.progress);
    receiptHours.innerHTML = state.hoursHtml;
    receiptBadge.textContent = state.badge;
    receiptBadge.className = 'war-receipt-badge' + (state.badgeClass ? ' ' + state.badgeClass : '');
    receiptTitle.textContent = state.title;
    receiptSub.textContent = state.sub;
    receiptFill.style.width = state.fill;
    if (state.caution) {
      receiptCaution.hidden = false;
      receiptCaution.style.left = state.fill;
      receiptCaution.style.width = '10%';
    } else {
      receiptCaution.hidden = true;
    }
  }

  function hitReceipt() {
    receipt.classList.remove('is-hit');
    void receipt.offsetWidth;
    if (!reduce) receipt.classList.add('is-hit');
  }

  var legendSlot = document.getElementById('legendSlot');
  var legendCard = document.getElementById('legendCard');
  var legendDismiss = document.getElementById('legendDismiss');
  var legendModal = document.getElementById('legendModal');
  var legendDialog = legendModal ? legendModal.querySelector('.promo-legend-modal-dialog') : null;
  var legendModalClose = document.getElementById('legendModalClose');
  var legendUnlocked = false;
  var legendOpen = false;
  var legendLastFocus = null;
  var legendEnterTimer = null;

  function markLegendCardSelected() {
    if (!legendCard) return;
    var stamp = legendCard.querySelector('.stamp');
    legendCard.classList.add('is-selected');
    legendCard.setAttribute('aria-pressed', 'true');
    if (stamp) {
      stamp.classList.remove('is-out');
      void stamp.offsetWidth;
      stamp.classList.add('is-on');
    }
  }

  function closeLegendModal() {
    if (!legendModal || !legendOpen) return;
    legendOpen = false;
    clearTimeout(legendEnterTimer);
    legendModal.classList.remove('is-enter');
    legendModal.hidden = true;
    document.body.style.overflow = '';
    if (legendLastFocus && typeof legendLastFocus.focus === 'function') {
      try { legendLastFocus.focus(); } catch (err) { /* ignore */ }
    }
    legendLastFocus = null;
  }

  function openLegendModal() {
    if (!legendModal) return;
    if (bossMode && !bossMode.hidden) return;
    if (boss && !boss.hidden) closeBoss();
    if (!lightbox.hidden) closeLightbox();
    if (!drawer.hidden) closeDrawer();
    clearTimeout(legendEnterTimer);
    legendLastFocus = document.activeElement;
    legendOpen = true;
    legendModal.hidden = false;
    document.body.style.overflow = 'hidden';
    markLegendCardSelected();
    live.textContent = '已揭开传说卡：X-99 需求冻结令';
    // Restart entrance without leftover animation class / duplicate timers
    legendModal.classList.remove('is-enter');
    void legendModal.offsetWidth;
    if (!reduce) legendModal.classList.add('is-enter');
    legendEnterTimer = window.setTimeout(function () {
      if (legendModal) legendModal.classList.remove('is-enter');
    }, reduce ? 0 : 720);
    var focusTarget = legendModalClose || legendDialog;
    if (focusTarget && typeof focusTarget.focus === 'function') {
      try { focusTarget.focus(); } catch (err) { /* ignore */ }
    }
  }

  function unlockLegend() {
    if (legendUnlocked) return;
    legendUnlocked = true;
    combo.hidden = false;
    if (legendSlot) legendSlot.hidden = false;
    live.textContent = '4/4 连击解锁隐藏传说卡：X-99 需求冻结令';
    openLegendModal();
  }

  function maybeCombo() {
    if (Object.keys(seen).length >= 4) unlockLegend();
  }

  if (legendCard) {
    legendCard.addEventListener('click', function () {
      openLegendModal();
    });
  }
  if (legendDismiss) {
    legendDismiss.addEventListener('click', function () {
      closeLegendModal();
      if (legendSlot) legendSlot.hidden = true;
      if (legendCard) {
        legendCard.classList.remove('is-selected');
        legendCard.setAttribute('aria-pressed', 'false');
        var stamp = legendCard.querySelector('.stamp');
        if (stamp) stamp.classList.remove('is-on', 'is-out');
      }
    });
  }
  if (legendModal) {
    legendModal.querySelectorAll('[data-legend-close]').forEach(function (el) {
      el.addEventListener('click', closeLegendModal);
    });
  }

  function clearStamps(prev) {
    cards.forEach(function (c) {
      c.classList.remove('is-selected', 'is-slam');
      c.setAttribute('aria-pressed', 'false');
      var st = c.querySelector('.stamp');
      st.classList.remove('is-on', 'is-out');
    });
    if (prev) prev.querySelector('.stamp').classList.add('is-out');
  }

  function resetPlay() {
    var prev = current;
    clearStamps(prev);
    current = null;
    fan.classList.remove('is-picking');
    applyReceipt('default');
    live.textContent = '已收回出牌，回执回到待出牌';
  }

  function slam(card) {
    if (current === card) {
      resetPlay();
      return;
    }
    var prev = current;
    clearStamps(prev);
    current = card;
    fan.classList.add('is-picking');
    card.classList.add('is-selected');
    card.setAttribute('aria-pressed', 'true');
    var stamp = card.querySelector('.stamp');
    void stamp.offsetWidth;
    stamp.classList.add('is-on');
    if (!reduce) card.classList.add('is-slam');
    var id = card.getAttribute('data-id');
    seen[id] = true;
    applyReceipt(id);
    hitReceipt();
    maybeCombo();
    live.textContent = '已打出 ' + card.getAttribute('data-name') + '：' + card.getAttribute('data-stamp');
  }

  cards.forEach(function (card) {
    card.setAttribute('aria-pressed', 'false');
    card.addEventListener('click', function () { slam(card); });
    card.addEventListener('animationend', function (e) {
      if (e.animationName === 'promoDeal') card.classList.add('is-dealt');
    });
    // Safety: force opaque steady state even if animation is interrupted
    window.setTimeout(function () { card.classList.add('is-dealt'); }, 900);
  });
  applyReceipt('default');

  // ── Flip cards ──
  Array.prototype.slice.call(document.querySelectorAll('.promo-flip')).forEach(function (card) {
    function toggle() {
      var on = card.classList.toggle('is-flipped');
      card.setAttribute('aria-pressed', on ? 'true' : 'false');
      var back = card.querySelector('.promo-flip-back');
      var front = card.querySelector('.promo-flip-front');
      if (back) back.setAttribute('aria-hidden', on ? 'false' : 'true');
      if (front) front.setAttribute('aria-hidden', on ? 'true' : 'false');
    }
    card.addEventListener('click', function (e) {
      e.preventDefault();
      toggle();
    });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      }
    });
  });

  // ── Hotspots ──
  Array.prototype.slice.call(document.querySelectorAll('.promo-shot-frame')).forEach(function (frame) {
    var tip = frame.querySelector('.promo-hotspot-tip');
    var spots = Array.prototype.slice.call(frame.querySelectorAll('.promo-hotspot'));

    function placeTip(spot) {
      tip.textContent = spot.getAttribute('data-tip') || '';
      tip.hidden = false;
      tip.style.left = '8px';
      tip.style.top = '8px';
      tip.style.right = 'auto';
      tip.style.bottom = 'auto';
      var fr = frame.getBoundingClientRect();
      var sr = spot.getBoundingClientRect();
      var tr = tip.getBoundingClientRect();
      var left = sr.left - fr.left + sr.width / 2 - tr.width / 2;
      var top = sr.top - fr.top - tr.height - 10;
      left = clamp(left, 8, fr.width - tr.width - 8);
      if (top < 8) top = sr.top - fr.top + sr.height + 10;
      top = clamp(top, 8, fr.height - tr.height - 8);
      tip.style.left = left + 'px';
      tip.style.top = top + 'px';
    }

    function hideTip() { tip.hidden = true; }

    spots.forEach(function (spot) {
      spot.addEventListener('mouseenter', function () { placeTip(spot); });
      spot.addEventListener('mouseleave', hideTip);
      spot.addEventListener('focus', function () { placeTip(spot); });
      spot.addEventListener('blur', hideTip);
      spot.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!tip.hidden && tip.textContent === spot.getAttribute('data-tip')) hideTip();
        else placeTip(spot);
      });
    });
  });

  // ── Lightbox ──
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');

  function openLightbox(src, alt) {
    lightboxImg.src = src;
    lightboxImg.alt = alt || '';
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.hidden = true;
    lightboxImg.removeAttribute('src');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-lightbox-open]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var frame = btn.closest('.promo-shot-frame');
      openLightbox(frame.getAttribute('data-lightbox-src'), frame.getAttribute('data-lightbox-alt'));
    });
  });
  document.querySelectorAll('.promo-shot-frame').forEach(function (frame) {
    frame.addEventListener('click', function (e) {
      if (e.target.closest('.promo-hotspot') || e.target.closest('.promo-zoom-btn') || e.target.closest('.promo-hotspot-tip')) return;
      openLightbox(frame.getAttribute('data-lightbox-src'), frame.getAttribute('data-lightbox-alt'));
    });
  });
  lightbox.querySelectorAll('[data-lightbox-close]').forEach(function (el) {
    el.addEventListener('click', closeLightbox);
  });

  // ── Scroll reveal + roadmap ──
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.promo-reveal'));
  var roadTrack = document.getElementById('roadTrack');

  function revealNow(el) {
    el.classList.add('is-in');
    if (el.id === 'roadmap' && roadTrack) roadTrack.classList.add('is-run');
  }

  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach(revealNow);
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          revealNow(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) revealNow(el);
      else io.observe(el);
    });
  }

  // ── Steam stamp + toast ──
  var steamBtn = document.getElementById('steamStampBtn');
  var steamCard = document.getElementById('steamExtraCard');
  var toast = document.getElementById('promoToast');
  var toastTimer = null;

  function showToast(msg) {
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.hidden = true; }, 2600);
  }

  function stampSteam() {
    steamBtn.classList.add('is-done');
    steamBtn.textContent = '已盯紧进度 · 上线即冲 ✓';
    steamCard.classList.remove('is-stamp');
    void steamCard.offsetWidth;
    if (!reduce) steamCard.classList.add('is-stamp');
    showToast('已盯紧 Steam 上线进度 · 商店页筹备中');
  }

  steamBtn.addEventListener('click', stampSteam);
  function goSteamSoon(e) {
    if (e) e.preventDefault();
    var target = document.getElementById('steam-soon');
    if (target) target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    setTimeout(stampSteam, reduce ? 0 : 420);
  }
  if (navSteam) navSteam.addEventListener('click', goSteamSoon);

  // ── Easter ① Boss P0 popup + ③ Boss Mode ──
  var bolt = document.getElementById('brandBolt');
  var hazardTape = document.getElementById('hazardTape');
  var boss = document.getElementById('bossPopup');
  var bossPanel = boss ? boss.querySelector('.promo-boss-panel') : null;
  var bossSeal = document.getElementById('bossSeal');
  var bossAccept = document.getElementById('bossAccept');
  var bossCounter = document.getElementById('bossCounter');
  var bossMode = document.getElementById('bossMode');
  var bossModeBtn = document.getElementById('bossModeBtn');
  var bossModeExit = document.getElementById('bossModeExit');
  var footerBrand = document.getElementById('footerBrand');
  var tripleClicks = 0;
  var tripleTimer = null;
  var bossBusy = false;
  var bossCloseTimer = null;

  function resetBossUi() {
    if (!bossPanel || !bossSeal) return;
    bossPanel.classList.remove('is-shake');
    bossSeal.hidden = true;
    bossSeal.className = 'promo-boss-seal';
    bossSeal.textContent = '';
    bossSeal.setAttribute('aria-hidden', 'true');
    if (bossAccept) bossAccept.disabled = false;
    if (bossCounter) bossCounter.disabled = false;
    bossBusy = false;
  }

  function closeBoss() {
    if (!boss) return;
    clearTimeout(bossCloseTimer);
    boss.hidden = true;
    if (!legendOpen) document.body.style.overflow = '';
    resetBossUi();
  }

  function openBoss() {
    if (!boss) return;
    if (bossMode && !bossMode.hidden) return;
    if (legendOpen) closeLegendModal();
    resetBossUi();
    boss.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeBossMode() {
    if (!bossMode) return;
    bossMode.hidden = true;
    if (!legendOpen) document.body.style.overflow = '';
  }

  function openBossMode() {
    if (!bossMode) return;
    if (legendOpen) closeLegendModal();
    if (boss && !boss.hidden) closeBoss();
    if (!lightbox.hidden) closeLightbox();
    if (!drawer.hidden) closeDrawer();
    bossMode.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function tallyTriple(openFn) {
    tripleClicks += 1;
    clearTimeout(tripleTimer);
    tripleTimer = setTimeout(function () { tripleClicks = 0; }, 900);
    if (tripleClicks >= 3) {
      tripleClicks = 0;
      openFn();
    }
  }

  function resolveBoss(kind) {
    if (bossBusy || !bossSeal || !bossPanel) return;
    bossBusy = true;
    if (bossAccept) bossAccept.disabled = true;
    if (bossCounter) bossCounter.disabled = true;
    bossSeal.hidden = false;
    bossSeal.setAttribute('aria-hidden', 'false');
    if (kind === 'accept') {
      bossSeal.className = 'promo-boss-seal is-accept';
      bossSeal.textContent = '已背锅 · 进度 +0';
    } else {
      bossSeal.className = 'promo-boss-seal is-counter';
      bossSeal.textContent = '反制成功！需求反弹给隔壁组';
    }
    if (!reduce) {
      void bossPanel.offsetWidth;
      bossPanel.classList.add('is-shake');
    }
    // 180ms shake, then briefly hold seal so copy is readable
    clearTimeout(bossCloseTimer);
    bossCloseTimer = window.setTimeout(closeBoss, reduce ? 80 : 720);
  }

  if (bolt) {
    bolt.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      tallyTriple(openBoss);
    });
  }
  if (hazardTape) {
    hazardTape.addEventListener('click', function () { tallyTriple(openBoss); });
    hazardTape.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        tallyTriple(openBoss);
      }
    });
  }
  if (bossAccept) bossAccept.addEventListener('click', function () { resolveBoss('accept'); });
  if (bossCounter) bossCounter.addEventListener('click', function () { resolveBoss('counter'); });
  if (boss) {
    boss.querySelectorAll('[data-boss-close]').forEach(function (el) {
      el.addEventListener('click', closeBoss);
    });
  }

  if (bossModeBtn) bossModeBtn.addEventListener('click', openBossMode);
  if (bossModeExit) bossModeExit.addEventListener('click', closeBossMode);
  if (footerBrand) {
    footerBrand.addEventListener('dblclick', function (e) {
      e.preventDefault();
      openBossMode();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (bossMode && !bossMode.hidden) {
        closeBossMode();
        return;
      }
      if (legendOpen) {
        closeLegendModal();
        return;
      }
      if (!lightbox.hidden) closeLightbox();
      if (boss && !boss.hidden) closeBoss();
      if (!drawer.hidden) closeDrawer();
      return;
    }
    if ((e.key === 'p' || e.key === 'P') && e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
      var tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
      e.preventDefault();
      openBoss();
    }
  });
})();
