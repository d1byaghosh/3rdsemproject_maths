/* engine/boot.js — the ONLY script that performs initialization */
(function (global) {
  'use strict';

  var Deck = global.Deck = global.Deck || {};

  function validateMarkup() {
    var errors = [];

    /* 1. Forbidden elements anywhere inside #stage (or deck body) */
    ['source', 'track', 'iframe'].forEach(function (tag) {
      var found = document.querySelectorAll('#stage ' + tag);
      if (found.length > 0) {
        errors.push('Forbidden <' + tag + '> element found (' + found.length + ').');
      }
    });

    /* 2. Forbidden url(...) inside inline style attributes or data-bg / data-color */
    var styled = document.querySelectorAll('#stage [style]');
    Array.prototype.forEach.call(styled, function (el) {
      var s = el.getAttribute('style') || '';
      if (/url\s*\(/i.test(s)) {
        errors.push('Forbidden CSS url() found inside inline style on <' + el.tagName.toLowerCase() + '>.');
      }
    });

    var slides = Deck.getSlides();
    slides.forEach(function (slide, idx) {
      ['data-bg', 'data-color'].forEach(function (attr) {
        var val = slide.getAttribute(attr);
        if (val && /url\s*\(/i.test(val)) {
          errors.push('Slide ' + (idx + 1) + ': forbidden url() inside ' + attr + '="' + val + '".');
        }
      });
    });

    /* 3. Validate PDFs: name format, data presence, data-page syntax */
    var pdfNodes = document.querySelectorAll('#stage .pdf');
    Array.prototype.forEach.call(pdfNodes, function (el) {
      var name = el.getAttribute('data-pdf') || '';
      if (!/^[a-z0-9-]+$/.test(name)) {
        errors.push('Invalid data-pdf="' + name + '" (must match [a-z0-9-]+).');
      } else if (!Deck.state.pdfDataMap[name]) {
        errors.push('Missing PDF data script for data-pdf="' + name + '" (expected assets/' + name + '.pdf.js).');
      }
      var pageRaw = el.getAttribute('data-page');
      if (pageRaw !== null) {
        var p = parseInt(pageRaw, 10);
        if (!/^\d+$/.test(pageRaw.trim()) || !isFinite(p) || p < 1) {
          errors.push('PDF "' + name + '" has invalid data-page="' + pageRaw + '".');
        }
      }
    });

    /* 4. Validate <video> poster attribute */
    var videos = document.querySelectorAll('#stage video');
    Array.prototype.forEach.call(videos, function (video, idx) {
      var poster = video.getAttribute('poster');
      if (!poster || !poster.trim()) {
        errors.push('Video #' + (idx + 1) + ' is missing a required poster="..." attribute.');
      }
    });

    return errors;
  }

  function waitForImages() {
    var imgs = document.querySelectorAll('#stage img');
    var promises = Array.prototype.map.call(imgs, function (img) {
      if (img.complete) return Promise.resolve();
      return new Promise(function (resolve) {
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', resolve, { once: true });
      });
    });
    return Promise.all(promises);
  }

  function runSoftWarnings() {
    var slides = Deck.getSlides();
    if (slides.length > 0) {
      var firstType = slides[0].getAttribute('data-type') || 'content';
      var lastType = slides[slides.length - 1].getAttribute('data-type') || 'content';
      if (firstType !== 'front') {
        Deck.addWarning('First slide has data-type="' + firstType + '" (expected "front").');
      }
      if (lastType !== 'end') {
        Deck.addWarning('Last slide has data-type="' + lastType + '" (expected "end").');
      }
    }

    waitForImages().then(function () {
      var imgs = document.querySelectorAll('#stage img:not(.print-only)');
      Array.prototype.forEach.call(imgs, function (img) {
        if (!img.hasAttribute('alt') || img.getAttribute('alt').trim() === '') {
          var src = img.getAttribute('src') || 'image';
          Deck.addWarning('Image "' + src + '" is missing descriptive alt text.');
        }
      });

      slides.forEach(function (slide, idx) {
        if (slide.scrollHeight > slide.clientHeight + 1) {
          Deck.addWarning('Slide ' + (idx + 1) + ' overflows vertically (' + slide.scrollHeight + 'px > ' + slide.clientHeight + 'px).');
        }
        if (slide.scrollWidth > slide.clientWidth + 1) {
          Deck.addWarning('Slide ' + (idx + 1) + ' overflows horizontally (' + slide.scrollWidth + 'px > ' + slide.clientWidth + 'px).');
        }
      });
    });
  }

  function boot() {
    Deck.state.slides = Deck.getSlides();
    Deck.state.total = Deck.state.slides.length;
    Deck.state.isPresenter = Deck.isPresenterMode();

    /* 1. Validate first */
    var errors = validateMarkup();
    if (errors.length > 0) {
      Deck.showErrors(errors);
      return;
    }

    /* Apply arbitrary non-token data-bg / data-color overrides */
    Deck.applyCustomAttrs(Deck.state.slides);

    /* 2. Stage scaling */
    Deck.stage.init();

    /* 3. Media */
    Deck.media.init();

    /* 4. PDF */
    Deck.pdf.init();

    /* 5. Navigation */
    Deck.nav.init();

    /* 6. Presenter */
    Deck.presenter.init();

    /* 7. Soft warnings (after images load/error/complete) */
    if (!Deck.state.isPresenter) {
      runSoftWarnings();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
