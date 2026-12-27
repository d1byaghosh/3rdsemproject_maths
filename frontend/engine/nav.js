/* engine/nav.js — keyboard, hash routing, controls, blank screen, inert/aria (no top-level DOM mutations) */
(function (global) {
  'use strict';

  var Deck = global.Deck = global.Deck || {};
  var digitBuffer = '';
  var digitTimer = null;
  var controlsTimer = null;
  var controlsEl = null;
  var counterEl = null;
  var blankEl = null;

  function parseHashIndex() {
    var hash = global.location.hash || '';
    if (hash === '#presenter') return 0;
    var m = hash.match(/^#\/(\d+)$/);
    if (!m) return 0;
    var n = parseInt(m[1], 10);
    if (!isFinite(n) || n < 1) return 0;
    return Math.min(Math.max(0, Deck.state.total - 1), n - 1);
  }

  function slideHeading(slide, idx) {
    var h = slide.querySelector('h1, h2, h3');
    if (h && h.textContent.trim()) return h.textContent.trim();
    return 'Slide ' + (idx + 1);
  }

  function showControls() {
    if (!controlsEl) return;
    controlsEl.classList.remove('hidden');
    if (controlsTimer) global.clearTimeout(controlsTimer);
    controlsTimer = global.setTimeout(function () {
      if (controlsEl && !controlsEl.contains(document.activeElement)) {
        controlsEl.classList.add('hidden');
      }
    }, 1200);
  }

  function buildOverlays() {
    var vp = Deck.getViewport();

    blankEl = vp.querySelector('.blank');
    if (!blankEl) {
      blankEl = document.createElement('div');
      blankEl.className = 'blank';
      blankEl.setAttribute('aria-hidden', 'true');
      vp.appendChild(blankEl);
    }

    if (Deck.state.isPresenter) return;

    controlsEl = vp.querySelector('.controls');
    if (!controlsEl) {
      controlsEl = document.createElement('nav');
      controlsEl.className = 'controls';
      controlsEl.setAttribute('aria-label', 'Slide controls');

      var prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.textContent = '\u2039';
      prevBtn.title = 'Previous slide';
      prevBtn.setAttribute('aria-label', 'Previous slide');
      prevBtn.addEventListener('click', function () { prev(); });

      counterEl = document.createElement('span');
      counterEl.className = 'counter';
      counterEl.textContent = '1 / ' + Deck.state.total;

      var nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.textContent = '\u203A';
      nextBtn.title = 'Next slide';
      nextBtn.setAttribute('aria-label', 'Next slide');
      nextBtn.addEventListener('click', function () { next(); });

      var fsBtn = document.createElement('button');
      fsBtn.type = 'button';
      fsBtn.textContent = 'Full';
      fsBtn.title = 'Fullscreen (F)';
      fsBtn.setAttribute('aria-label', 'Toggle fullscreen');
      fsBtn.addEventListener('click', function () { toggleFullscreen(); });

      var presBtn = document.createElement('button');
      presBtn.type = 'button';
      presBtn.textContent = 'Notes';
      presBtn.title = 'Presenter view (S)';
      presBtn.setAttribute('aria-label', 'Open presenter view');
      presBtn.addEventListener('click', function () {
        if (Deck.presenter && typeof Deck.presenter.open === 'function') {
          Deck.presenter.open();
        }
      });

      var printBtn = document.createElement('button');
      printBtn.type = 'button';
      printBtn.textContent = 'Print';
      printBtn.title = 'Print / Save PDF (P)';
      printBtn.setAttribute('aria-label', 'Print slides');
      printBtn.addEventListener('click', function () {
        if (Deck.print && typeof Deck.print.print === 'function') {
          Deck.print.print();
        }
      });

      controlsEl.appendChild(prevBtn);
      controlsEl.appendChild(counterEl);
      controlsEl.appendChild(nextBtn);
      controlsEl.appendChild(fsBtn);
      controlsEl.appendChild(presBtn);
      controlsEl.appendChild(printBtn);
      vp.appendChild(controlsEl);
    }

    document.addEventListener('mousemove', showControls);
    document.addEventListener('touchstart', showControls, { passive: true });
    controlsEl.addEventListener('focusin', showControls);
    showControls();
  }

  function setBlank(on, opts) {
    Deck.state.blank = !!on;
    if (blankEl) {
      blankEl.classList.toggle('active', Deck.state.blank);
      blankEl.setAttribute('aria-hidden', String(!Deck.state.blank));
    }
    if (!(opts && opts.fromRemote) && Deck.presenter && typeof Deck.presenter.notifyState === 'function') {
      Deck.presenter.notifyState();
    }
  }

  function toggleBlank() {
    setBlank(!Deck.state.blank);
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      var exitP = document.exitFullscreen && document.exitFullscreen();
      if (exitP && typeof exitP.catch === 'function') exitP.catch(function () {});
    } else {
      var target = Deck.getViewport();
      if (target && typeof target.requestFullscreen === 'function') {
        var reqP = target.requestFullscreen();
        if (reqP && typeof reqP.catch === 'function') reqP.catch(function () {});
      }
    }
  }

  function go(index, opts) {
    var slides = Deck.state.slides;
    var total = slides.length;
    if (!total) return;

    var target = Math.max(0, Math.min(total - 1, index));
    var prevSlide = slides[Deck.state.index];
    if (prevSlide && prevSlide !== slides[target] && Deck.media && typeof Deck.media.onSlideLeave === 'function') {
      Deck.media.onSlideLeave(prevSlide);
    }

    Deck.state.index = target;

    slides.forEach(function (slide, i) {
      var active = i === target;
      slide.classList.toggle('active', active);
      slide.inert = !active;
      slide.setAttribute('aria-hidden', String(!active));
    });

    if (counterEl) {
      counterEl.textContent = (target + 1) + ' / ' + total;
    }

    var current = slides[target];
    if (Deck.media && typeof Deck.media.onSlideEnter === 'function') {
      Deck.media.onSlideEnter(current);
    }

    /* Skip URL hash writes in presenter mode */
    if (!Deck.state.isPresenter && !(opts && opts.skipHash)) {
      var desired = '#/' + (target + 1);
      if (global.location.hash !== desired) {
        try {
          global.history.replaceState(null, '', desired);
        } catch (_) {
          global.location.hash = desired;
        }
      }
    }

    if (!Deck.state.isPresenter) {
      Deck.announce('Slide ' + (target + 1) + ' of ' + total + ': ' + slideHeading(current, target));
    }

    if (!(opts && opts.fromRemote) && Deck.presenter && typeof Deck.presenter.notifyState === 'function') {
      Deck.presenter.notifyState();
    }
  }

  function next() {
    go(Deck.state.index + 1);
  }

  function prev() {
    go(Deck.state.index - 1);
  }

  function first() {
    go(0);
  }

  function last() {
    go(Deck.state.total - 1);
  }

  function clearDigitBuffer() {
    digitBuffer = '';
    if (digitTimer) {
      global.clearTimeout(digitTimer);
      digitTimer = null;
    }
  }

  function shouldIgnoreKey(e) {
    var el = e.target;
    if (!el || !el.tagName) return false;
    var tag = el.tagName.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
    if (el.isContentEditable) return true;
    if (tag === 'video') {
      return e.key !== 'k' && e.key !== 'K';
    }
    return false;
  }

  function onKeyDown(e) {
    /* In presenter mode, presenter.js handles forwarding keys */
    if (Deck.state.isPresenter) return;

    var key = e.key;
    var lower = typeof key === 'string' ? key.toLowerCase() : '';

    /* Ignore Ctrl/Meta/Alt combos except Ctrl/Cmd+P */
    if (e.ctrlKey || e.metaKey || e.altKey) {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && lower === 'p') {
        e.preventDefault();
        if (Deck.print && typeof Deck.print.print === 'function') {
          Deck.print.print();
        }
      }
      return;
    }

    if (shouldIgnoreKey(e)) return;

    if (key === 'ArrowRight' || key === 'ArrowDown' || key === ' ' || key === 'PageDown') {
      e.preventDefault();
      clearDigitBuffer();
      next();
      return;
    }
    if (key === 'ArrowLeft' || key === 'ArrowUp' || key === 'PageUp' || key === 'Backspace') {
      e.preventDefault();
      clearDigitBuffer();
      prev();
      return;
    }
    if (key === 'Home') {
      e.preventDefault();
      clearDigitBuffer();
      first();
      return;
    }
    if (key === 'End') {
      e.preventDefault();
      clearDigitBuffer();
      last();
      return;
    }
    if (/^[0-9]$/.test(key)) {
      digitBuffer += key;
      if (digitTimer) global.clearTimeout(digitTimer);
      digitTimer = global.setTimeout(clearDigitBuffer, 1500);
      return;
    }
    if (key === 'Enter' && digitBuffer.length > 0) {
      e.preventDefault();
      var num = parseInt(digitBuffer, 10);
      clearDigitBuffer();
      if (isFinite(num) && num >= 1 && num <= Deck.state.total) {
        go(num - 1);
      }
      return;
    }
    if (key === '[') {
      if (Deck.pdf && typeof Deck.pdf.prevPage === 'function') Deck.pdf.prevPage();
      return;
    }
    if (key === ']') {
      if (Deck.pdf && typeof Deck.pdf.nextPage === 'function') Deck.pdf.nextPage();
      return;
    }
    if (lower === 'k') {
      if (Deck.media && typeof Deck.media.toggleActiveVideo === 'function') {
        Deck.media.toggleActiveVideo();
      }
      return;
    }
    if (lower === 'b' || key === '.' || e.code === 'Period') {
      e.preventDefault();
      toggleBlank();
      return;
    }
    if (key === 'Escape') {
      if (Deck.state.blank) {
        e.preventDefault();
        setBlank(false);
      }
      var panel = document.querySelector('.warn-panel.active');
      if (panel) {
        panel.classList.remove('active');
        var badge = document.querySelector('.warn-badge');
        if (badge) badge.setAttribute('aria-expanded', 'false');
      }
      return;
    }
    if (lower === 'f') {
      e.preventDefault();
      toggleFullscreen();
      return;
    }
    if (lower === 's') {
      e.preventDefault();
      if (Deck.presenter && typeof Deck.presenter.open === 'function') {
        Deck.presenter.open();
      }
      return;
    }
    if (lower === 'p') {
      e.preventDefault();
      if (Deck.print && typeof Deck.print.print === 'function') {
        Deck.print.print();
      }
    }
  }

  function onHashChange() {
    if (Deck.state.isPresenter) return;
    if (global.location.hash === '#presenter') return;
    var idx = parseHashIndex();
    if (idx !== Deck.state.index) {
      go(idx, { skipHash: true });
    }
  }

  function init() {
    Deck.state.slides = Deck.getSlides();
    Deck.state.total = Deck.state.slides.length;
    Deck.state.isPresenter = Deck.isPresenterMode();

    Deck.ensureAnnouncer();
    buildOverlays();

    var initialIdx = Deck.state.isPresenter ? 0 : parseHashIndex();
    go(initialIdx, { skipHash: Deck.state.isPresenter });

    document.addEventListener('keydown', onKeyDown);
    global.addEventListener('hashchange', onHashChange);
  }

  Deck.nav = {
    init: init,
    go: go,
    next: next,
    prev: prev,
    first: first,
    last: last,
    toggleBlank: toggleBlank,
    setBlank: setBlank,
    toggleFullscreen: toggleFullscreen
  };
})(window);
