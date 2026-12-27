/* engine/stage.js — fixed 1920x1080 canvas scaling (no top-level DOM mutations) */
(function (global) {
  'use strict';

  var Deck = global.Deck = global.Deck || {};
  var resizeTimer = null;

  function update() {
    var stage = document.getElementById('stage');
    if (!stage) return 1;
    var scale = Math.min(global.innerWidth / 1920, global.innerHeight / 1080);
    if (!isFinite(scale) || scale <= 0) scale = 1;
    Deck.state.scale = scale;
    stage.style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
    return scale;
  }

  function onResize() {
    update();
    if (resizeTimer) global.clearTimeout(resizeTimer);
    resizeTimer = global.setTimeout(function () {
      if (Deck.pdf && typeof Deck.pdf.rerenderActive === 'function') {
        Deck.pdf.rerenderActive();
      }
    }, 120);
  }

  function init() {
    update();
    global.addEventListener('resize', onResize);
    document.addEventListener('fullscreenchange', onResize);
  }

  Deck.stage = {
    init: init,
    update: update
  };
})(window);
