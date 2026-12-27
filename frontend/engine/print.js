/* engine/print.js — print wait barrier for PDFs (no top-level DOM mutations) */
(function (global) {
  'use strict';

  var Deck = global.Deck = global.Deck || {};
  var printing = false;

  function print() {
    if (printing) return;
    printing = true;

    var wait = (Deck.pdf && typeof Deck.pdf.waitAllPrintReady === 'function')
      ? Deck.pdf.waitAllPrintReady(8000)
      : Promise.resolve();

    wait.then(function () {
      printing = false;
      global.print();
    }, function () {
      printing = false;
      global.print();
    });
  }

  function init() {
    /* Nothing to bind at load time; triggered via Deck.print.print() */
  }

  Deck.print = {
    init: init,
    print: print
  };
})(window);
