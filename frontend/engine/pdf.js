/* engine/pdf.js — PDF.js viewer via centralized Deck.openPdf (no top-level DOM mutations) */
(function (global) {
  'use strict';

  var Deck = global.Deck = global.Deck || {};

  function isCancelled(err) {
    return !!(err && err.name === 'RenderingCancelledException');
  }

  function showPdfError(inst, message) {
    if (!inst.stage) return;
    var existing = inst.stage.querySelector('.pdf-error');
    if (!existing) {
      existing = document.createElement('div');
      existing.className = 'pdf-error';
      existing.setAttribute('role', 'alert');
      inst.stage.appendChild(existing);
    }
    existing.textContent = message;
  }

  function updateBar(inst) {
    if (!inst.label) return;
    var total = inst.numPages || '?';
    inst.label.textContent = 'Page ' + inst.page + ' / ' + total;
    if (inst.prevBtn) inst.prevBtn.disabled = inst.page <= 1;
    if (inst.nextBtn) inst.nextBtn.disabled = !!(inst.numPages && inst.page >= inst.numPages);
  }

  function renderCanvas(pdfDoc, pageNum, canvas, targetW, targetH, backingScale) {
    return pdfDoc.getPage(pageNum).then(function (page) {
      var baseViewport = page.getViewport({ scale: 1 });
      var fitScale = Math.min(targetW / baseViewport.width, targetH / baseViewport.height);
      if (!isFinite(fitScale) || fitScale <= 0) fitScale = 1;
      var cssW = Math.max(1, Math.floor(baseViewport.width * fitScale));
      var cssH = Math.max(1, Math.floor(baseViewport.height * fitScale));
      var renderViewport = page.getViewport({ scale: fitScale * backingScale });

      canvas.width = Math.max(1, Math.floor(renderViewport.width));
      canvas.height = Math.max(1, Math.floor(renderViewport.height));
      canvas.style.width = cssW + 'px';
      canvas.style.height = cssH + 'px';

      var ctx = canvas.getContext('2d');
      var task = page.render({
        canvasContext: ctx,
        viewport: renderViewport,
        intent: 'print'
      });
      return task;
    });
  }

  function renderInstance(inst) {
    if (!inst.doc) return Promise.resolve();

    if (inst.renderTask && typeof inst.renderTask.cancel === 'function') {
      try {
        inst.renderTask.cancel();
      } catch (_) { /* ignore */ }
      inst.renderTask = null;
    }

    var boxW = inst.stage.clientWidth || 1600;
    var boxH = inst.stage.clientHeight || 800;
    var backingScale = Math.min((Deck.state.scale || 1) * (global.devicePixelRatio || 1), 2);
    if (!isFinite(backingScale) || backingScale <= 0) backingScale = 1;

    var interactive = renderCanvas(inst.doc, inst.page, inst.canvas, boxW, boxH, backingScale)
      .then(function (task) {
        inst.renderTask = task;
        return task.promise;
      })
      .then(function () {
        inst.renderTask = null;
      })
      .catch(function (err) {
        if (isCancelled(err)) return;
        console.error('[Deck PDF]', err);
        showPdfError(inst, 'Could not render PDF "' + inst.name + '" page ' + inst.page + '.');
      });

    var printPromise = renderPrintCanvas(inst, boxW, boxH);
    Deck.state.pdfPrintPromises.push(printPromise);

    updateBar(inst);
    return interactive;
  }

  function renderPrintCanvas(inst, boxW, boxH) {
    if (!inst.doc || !inst.printCanvas) return Promise.resolve();
    if (inst.printRenderedPage === inst.page) return Promise.resolve();

    if (inst.printTask && typeof inst.printTask.cancel === 'function') {
      try {
        inst.printTask.cancel();
      } catch (_) { /* ignore */ }
      inst.printTask = null;
    }

    var pageNum = inst.page;
    return renderCanvas(inst.doc, pageNum, inst.printCanvas, boxW, boxH, 2)
      .then(function (task) {
        inst.printTask = task;
        return task.promise;
      })
      .then(function () {
        inst.printTask = null;
        inst.printRenderedPage = pageNum;
      })
      .catch(function (err) {
        if (isCancelled(err)) return;
        console.error('[Deck PDF Print]', err);
      });
  }

  function setPage(inst, pageNum) {
    var max = inst.numPages || 1;
    var target = Math.max(1, Math.min(max, pageNum));
    if (target === inst.page && inst.doc) return;
    inst.page = target;
    inst.el.setAttribute('data-page', String(target));
    renderInstance(inst);
  }

  function findActiveInstance() {
    var active = Deck.state.slides[Deck.state.index];
    if (!active) return null;
    for (var i = 0; i < Deck.state.pdfInstances.length; i++) {
      if (active.contains(Deck.state.pdfInstances[i].el)) {
        return Deck.state.pdfInstances[i];
      }
    }
    return null;
  }

  function prevPage() {
    var inst = findActiveInstance();
    if (!inst) return false;
    setPage(inst, inst.page - 1);
    return true;
  }

  function nextPage() {
    var inst = findActiveInstance();
    if (!inst) return false;
    setPage(inst, inst.page + 1);
    return true;
  }

  function rerenderActive() {
    var inst = findActiveInstance();
    if (inst && inst.doc) {
      renderInstance(inst);
    }
  }

  function waitAllPrintReady(timeoutMs) {
    var list = Deck.state.pdfPrintPromises.slice();
    var settled = Promise.allSettled(list);
    var timeout = new Promise(function (resolve) {
      global.setTimeout(resolve, timeoutMs || 8000);
    });
    return Promise.race([settled, timeout]);
  }

  function init() {
    var nodes = document.querySelectorAll('#stage .pdf');
    Deck.state.pdfInstances = [];
    Deck.state.pdfPrintPromises = [];

    if (!nodes.length) return;

    Array.prototype.forEach.call(nodes, function (el) {
      var name = el.getAttribute('data-pdf') || '';
      var initialPage = parseInt(el.getAttribute('data-page') || '1', 10);
      if (!isFinite(initialPage) || initialPage < 1) initialPage = 1;

      el.innerHTML = '';

      var stage = document.createElement('div');
      stage.className = 'pdf-stage';

      var canvas = document.createElement('canvas');
      var printCanvas = document.createElement('canvas');
      printCanvas.className = 'print-only';

      stage.appendChild(canvas);
      stage.appendChild(printCanvas);
      el.appendChild(stage);

      var bar = document.createElement('div');
      bar.className = 'bar';

      var prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.textContent = 'Prev';
      prevBtn.setAttribute('aria-label', 'Previous PDF page');

      var label = document.createElement('span');
      label.textContent = 'Page ' + initialPage;

      var nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.textContent = 'Next';
      nextBtn.setAttribute('aria-label', 'Next PDF page');

      bar.appendChild(prevBtn);
      bar.appendChild(label);
      bar.appendChild(nextBtn);
      el.appendChild(bar);

      var inst = {
        el: el,
        name: name,
        page: initialPage,
        numPages: 0,
        doc: null,
        stage: stage,
        canvas: canvas,
        printCanvas: printCanvas,
        prevBtn: prevBtn,
        nextBtn: nextBtn,
        label: label,
        renderTask: null,
        printTask: null,
        printRenderedPage: 0
      };

      prevBtn.addEventListener('click', function () {
        setPage(inst, inst.page - 1);
      });
      nextBtn.addEventListener('click', function () {
        setPage(inst, inst.page + 1);
      });

      Deck.state.pdfInstances.push(inst);

      var openPromise = Deck.openPdf(name)
        .then(function (pdfDoc) {
          inst.doc = pdfDoc;
          inst.numPages = pdfDoc.numPages;
          if (inst.page < 1 || inst.page > inst.numPages) {
            Deck.showErrors([
              'PDF "' + name + '" data-page="' + inst.page + '" is out of range (1..' + inst.numPages + ').'
            ]);
            inst.page = Math.max(1, Math.min(inst.numPages, inst.page));
          }
          updateBar(inst);
          return renderInstance(inst);
        })
        .catch(function (err) {
          console.error('[Deck PDF]', err);
          showPdfError(inst, 'Failed to open PDF "' + name + '": ' + (err && err.message ? err.message : String(err)));
        });

      Deck.state.pdfPrintPromises.push(openPromise);
    });
  }

  Deck.pdf = {
    init: init,
    renderInstance: renderInstance,
    prevPage: prevPage,
    nextPage: nextPage,
    rerenderActive: rerenderActive,
    waitAllPrintReady: waitAllPrintReady
  };
})(window);
