/* engine/core.js — shared namespace and helpers (no top-level DOM mutations) */
(function (global) {
  'use strict';

  var Deck = global.Deck = global.Deck || {};

  Deck.state = Deck.state || {
    index: 0,
    total: 0,
    slides: [],
    scale: 1,
    isPresenter: false,
    blank: false,
    startMs: Date.now(),
    warnings: [],
    errors: [],
    pdfDataMap: Object.create(null),
    pdfDocs: Object.create(null),
    pdfInstances: [],
    pdfPrintPromises: []
  };

  Deck.pdfData = function (name, base64) {
    if (typeof name === 'string' && typeof base64 === 'string') {
      Deck.state.pdfDataMap[name] = base64;
    }
  };

  Deck.base64ToBytes = function (base64) {
    var clean = String(base64 || '').replace(/\s+/g, '');
    var binary = global.atob(clean);
    var len = binary.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  };

  /* Single centralized PDF open helper (CVE-2024-4367 mitigation) */
  Deck.openPdf = function (name) {
    if (Deck.state.pdfDocs[name]) {
      return Deck.state.pdfDocs[name];
    }
    var b64 = Deck.state.pdfDataMap[name];
    if (!b64) {
      return Promise.reject(new Error('Missing PDF data for "' + name + '".'));
    }
    if (!global.pdfjsLib || typeof global.pdfjsLib.getDocument !== 'function') {
      return Promise.reject(new Error('pdfjsLib is not loaded.'));
    }
    var bytes;
    try {
      bytes = Deck.base64ToBytes(b64);
    } catch (err) {
      return Promise.reject(new Error('Corrupt base64 data for PDF "' + name + '".'));
    }
    var loadingTask = global.pdfjsLib.getDocument({
      data: bytes,
      isEvalSupported: false
    });
    var promise = loadingTask.promise.catch(function (err) {
      delete Deck.state.pdfDocs[name];
      throw err;
    });
    Deck.state.pdfDocs[name] = promise;
    return promise;
  };

  Deck.getSlides = function () {
    return Array.prototype.slice.call(document.querySelectorAll('#stage > .slide'));
  };

  Deck.isPresenterMode = function () {
    return global.location.hash === '#presenter';
  };

  Deck.getViewport = function () {
    return document.getElementById('viewport') || document.body;
  };

  Deck.applyCustomAttrs = function (slides) {
    var bgTokens = { bg: 1, front: 1, end: 1, panel: 1, sage: 1, rose: 1 };
    var colorTokens = { text: 1, muted: 1, inverse: 1, accent: 1, 'accent-end': 1 };
    slides.forEach(function (slide) {
      var bg = slide.getAttribute('data-bg');
      if (bg && !bgTokens[bg] && !/url\s*\(/i.test(bg)) {
        slide.style.backgroundColor = bg;
      }
      var color = slide.getAttribute('data-color');
      if (color && !colorTokens[color] && !/url\s*\(/i.test(color)) {
        slide.style.color = color;
      }
    });
  };

  Deck.ensureAnnouncer = function () {
    var el = document.getElementById('deck-announcer');
    if (!el) {
      el = document.createElement('div');
      el.id = 'deck-announcer';
      el.className = 'sr-only';
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'true');
      Deck.getViewport().appendChild(el);
    }
    return el;
  };

  Deck.announce = function (msg) {
    var el = Deck.ensureAnnouncer();
    el.textContent = '';
    global.setTimeout(function () {
      el.textContent = msg;
    }, 10);
  };

  Deck.showErrors = function (errors) {
    if (!errors || !errors.length) return;
    Deck.state.errors = errors.slice();
    var vp = Deck.getViewport();
    var overlay = vp.querySelector('.error-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'error-overlay';
      overlay.setAttribute('role', 'alert');
      vp.appendChild(overlay);
    }
    overlay.innerHTML = '';
    var h1 = document.createElement('h1');
    h1.textContent = 'Deck Validation Errors (' + errors.length + ')';
    overlay.appendChild(h1);
    var p = document.createElement('p');
    p.textContent = 'Fix the following issues in index.html and reload:';
    overlay.appendChild(p);
    var ul = document.createElement('ul');
    errors.forEach(function (msg) {
      var li = document.createElement('li');
      li.textContent = msg;
      ul.appendChild(li);
    });
    overlay.appendChild(ul);
    overlay.classList.add('active');
    errors.forEach(function (msg) {
      console.error('[Deck Error]', msg);
    });
  };

  Deck.addWarning = function (msg) {
    if (Deck.state.warnings.indexOf(msg) === -1) {
      Deck.state.warnings.push(msg);
      console.warn('[Deck Warning]', msg);
    }
    Deck.renderWarnings();
  };

  Deck.renderWarnings = function () {
    var list = Deck.state.warnings;
    var vp = Deck.getViewport();
    var badge = vp.querySelector('.warn-badge');
    var panel = vp.querySelector('.warn-panel');
    if (!list.length) {
      if (badge) badge.classList.remove('active');
      if (panel) panel.classList.remove('active');
      return;
    }
    if (!badge) {
      badge = document.createElement('button');
      badge.type = 'button';
      badge.className = 'warn-badge';
      badge.setAttribute('aria-expanded', 'false');
      badge.addEventListener('click', function () {
        var open = panel.classList.toggle('active');
        badge.setAttribute('aria-expanded', String(open));
      });
      vp.appendChild(badge);
    }
    if (!panel) {
      panel = document.createElement('div');
      panel.className = 'warn-panel';
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-label', 'Deck warnings');
      vp.appendChild(panel);
    }
    badge.textContent = list.length + (list.length === 1 ? ' warning' : ' warnings');
    badge.classList.add('active');
    panel.innerHTML = '';
    var h3 = document.createElement('h3');
    h3.textContent = 'Deck Warnings';
    panel.appendChild(h3);
    var ul = document.createElement('ul');
    list.forEach(function (msg) {
      var li = document.createElement('li');
      li.textContent = msg;
      ul.appendChild(li);
    });
    panel.appendChild(ul);
  };
})(window);
