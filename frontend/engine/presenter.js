/* engine/presenter.js — two-way presenter sync with wall-clock timer (no top-level DOM mutations) */
(function (global) {
  'use strict';

  var Deck = global.Deck = global.Deck || {};
  var presenterWin = null;
  var presenterUI = null;
  var timerInterval = null;
  var readyInterval = null;
  var synced = false;

  function formatElapsed(ms) {
    var totalSec = Math.max(0, Math.floor(ms / 1000));
    var h = Math.floor(totalSec / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;
    var mm = m < 10 ? '0' + m : '' + m;
    var ss = s < 10 ? '0' + s : '' + s;
    return h > 0 ? h + ':' + mm + ':' + ss : mm + ':' + ss;
  }

  function extractSlideInfo(slide, idx) {
    if (!slide) return { title: '(End)', snippet: '', notes: '' };
    var heading = slide.querySelector('h1, h2, h3');
    var title = heading ? heading.textContent.trim() : 'Slide ' + (idx + 1);
    var notesEl = slide.querySelector('.notes');
    var notes = notesEl ? notesEl.textContent.trim() : '';
    var parts = [];
    Array.prototype.forEach.call(slide.querySelectorAll('p, li'), function (el) {
      if (el.closest('.notes')) return;
      var t = el.textContent.trim();
      if (t && parts.length < 4) parts.push(t);
    });
    return { title: title, snippet: parts.join(' \u00B7 '), notes: notes };
  }

  function isFromPresenter(event) {
    try {
      if (event.source && event.source === presenterWin) return true;
      if (event.source && event.source.opener === global) return true;
    } catch (_) {
      /* cross-origin or restricted file:// access */
    }
    return false;
  }

  function sendStateToPresenter(target) {
    var win = target || presenterWin;
    if (!win || win.closed) return;
    try {
      win.postMessage({
        app: 'deck',
        type: 'state',
        index: Deck.state.index,
        total: Deck.state.total,
        blank: Deck.state.blank,
        startMs: Deck.state.startMs
      }, '*');
    } catch (_) { /* ignore */ }
  }

  function notifyState() {
    if (Deck.state.isPresenter) return;
    sendStateToPresenter(presenterWin);
  }

  function open() {
    if (Deck.state.isPresenter) return;
    var base = global.location.href.split('#')[0];
    presenterWin = global.open(base + '#presenter', 'deck-presenter', 'width=1100,height=720');
    if (presenterWin) {
      global.setTimeout(function () {
        sendStateToPresenter(presenterWin);
      }, 250);
    }
  }

  function initAudience() {
    global.addEventListener('message', function (event) {
      var data = event.data;
      if (!data || data.app !== 'deck') return;
      if (!isFromPresenter(event)) return;
      if (event.source) presenterWin = event.source;

      if (data.type === 'ready') {
        sendStateToPresenter(event.source);
        return;
      }
      if (data.type === 'cmd') {
        switch (data.cmd) {
          case 'next':
            Deck.nav.next();
            break;
          case 'prev':
            Deck.nav.prev();
            break;
          case 'first':
            Deck.nav.first();
            break;
          case 'last':
            Deck.nav.last();
            break;
          case 'go':
            if (typeof data.index === 'number') Deck.nav.go(data.index);
            break;
          case 'toggleBlank':
            Deck.nav.toggleBlank();
            break;
          case 'setBlank':
            Deck.nav.setBlank(!!data.value);
            break;
          case 'print':
            if (Deck.print && typeof Deck.print.print === 'function') Deck.print.print();
            break;
        }
      }
    });
  }

  function sendToAudience(payload) {
    try {
      if (global.opener && !global.opener.closed) {
        global.opener.postMessage(payload, '*');
      }
    } catch (_) { /* ignore */ }
  }

  function updatePresenterUI() {
    if (!presenterUI) return;
    var slides = Deck.state.slides;
    var idx = Deck.state.index;
    var total = Deck.state.total;
    var cur = extractSlideInfo(slides[idx], idx);
    var nxt = idx + 1 < total ? extractSlideInfo(slides[idx + 1], idx + 1) : null;

    presenterUI.counter.textContent = (idx + 1) + ' / ' + total;
    presenterUI.elapsed.textContent = formatElapsed(Date.now() - Deck.state.startMs);
    presenterUI.status.textContent = Deck.state.blank
      ? 'BLANK SCREEN'
      : (synced ? 'Synced' : 'Waiting for audience...');
    presenterUI.notes.textContent = cur.notes || '(No speaker notes for this slide.)';
    presenterUI.curTitle.textContent = cur.title;
    presenterUI.curSnippet.textContent = cur.snippet;
    presenterUI.nextTitle.textContent = nxt ? nxt.title : 'End of deck';
    presenterUI.nextSnippet.textContent = nxt ? nxt.snippet : '';
    presenterUI.blankBtn.textContent = Deck.state.blank ? 'Unblank (B / .)' : 'Blank (B / .)';
  }

  function buildPresenterUI() {
    document.body.classList.add('presenter-mode');
    var stage = document.getElementById('stage');
    if (stage) {
      stage.inert = true;
      stage.setAttribute('aria-hidden', 'true');
      stage.style.display = 'none';
    }
    var vp = Deck.getViewport();
    var root = document.createElement('div');
    root.id = 'presenter-ui';

    var header = document.createElement('header');
    header.className = 'presenter-header';

    var meta = document.createElement('div');
    meta.className = 'presenter-meta';
    var counter = document.createElement('span');
    var elapsed = document.createElement('span');
    meta.appendChild(counter);
    meta.appendChild(elapsed);

    var status = document.createElement('div');
    status.className = 'presenter-status';

    header.appendChild(meta);
    header.appendChild(status);

    var body = document.createElement('div');
    body.className = 'presenter-body';

    var notesCard = document.createElement('section');
    notesCard.className = 'presenter-notes-card';
    var notesHeading = document.createElement('h2');
    notesHeading.textContent = 'Speaker Notes';
    var notes = document.createElement('div');
    notes.className = 'presenter-notes-text';
    notesCard.appendChild(notesHeading);
    notesCard.appendChild(notes);

    var previews = document.createElement('div');
    previews.className = 'presenter-previews';

    var curBox = document.createElement('section');
    curBox.className = 'presenter-preview-box';
    var curLabel = document.createElement('div');
    curLabel.className = 'label';
    curLabel.textContent = 'Current Slide';
    var curTitle = document.createElement('div');
    curTitle.className = 'preview-title';
    var curSnippet = document.createElement('div');
    curSnippet.className = 'preview-snippet';
    curBox.appendChild(curLabel);
    curBox.appendChild(curTitle);
    curBox.appendChild(curSnippet);

    var nextBox = document.createElement('section');
    nextBox.className = 'presenter-preview-box';
    var nextLabel = document.createElement('div');
    nextLabel.className = 'label';
    nextLabel.textContent = 'Next Slide';
    var nextTitle = document.createElement('div');
    nextTitle.className = 'preview-title';
    var nextSnippet = document.createElement('div');
    nextSnippet.className = 'preview-snippet';
    nextBox.appendChild(nextLabel);
    nextBox.appendChild(nextTitle);
    nextBox.appendChild(nextSnippet);

    previews.appendChild(curBox);
    previews.appendChild(nextBox);

    body.appendChild(notesCard);
    body.appendChild(previews);

    var footer = document.createElement('footer');
    footer.className = 'presenter-footer';

    var navBtns = document.createElement('div');
    navBtns.className = 'presenter-actions';

    var prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.textContent = '\u2039 Prev';
    prevBtn.addEventListener('click', function () {
      Deck.nav.prev();
      sendToAudience({ app: 'deck', type: 'cmd', cmd: 'prev' });
      updatePresenterUI();
    });

    var nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.textContent = 'Next \u203A';
    nextBtn.addEventListener('click', function () {
      Deck.nav.next();
      sendToAudience({ app: 'deck', type: 'cmd', cmd: 'next' });
      updatePresenterUI();
    });

    navBtns.appendChild(prevBtn);
    navBtns.appendChild(nextBtn);

    var rightBtns = document.createElement('div');
    rightBtns.className = 'presenter-actions';

    var blankBtn = document.createElement('button');
    blankBtn.type = 'button';
    blankBtn.textContent = 'Blank (B / .)';
    blankBtn.addEventListener('click', function () {
      Deck.nav.setBlank(!Deck.state.blank, { fromRemote: true });
      sendToAudience({ app: 'deck', type: 'cmd', cmd: 'toggleBlank' });
      updatePresenterUI();
    });

    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.textContent = 'Reset Timer';
    resetBtn.addEventListener('click', function () {
      Deck.state.startMs = Date.now();
      updatePresenterUI();
    });

    rightBtns.appendChild(blankBtn);
    rightBtns.appendChild(resetBtn);

    footer.appendChild(navBtns);
    footer.appendChild(rightBtns);

    root.appendChild(header);
    root.appendChild(body);
    root.appendChild(footer);
    vp.appendChild(root);

    presenterUI = {
      counter: counter,
      elapsed: elapsed,
      status: status,
      notes: notes,
      curTitle: curTitle,
      curSnippet: curSnippet,
      nextTitle: nextTitle,
      nextSnippet: nextSnippet,
      blankBtn: blankBtn
    };
  }

  function initPresenter() {
    if (Deck.media && typeof Deck.media.pauseAll === 'function') {
      Deck.media.pauseAll();
    }
    buildPresenterUI();
    updatePresenterUI();

    var sendReady = function () {
      sendToAudience({ app: 'deck', type: 'ready' });
    };

    /* Send ready on load, visibilitychange (visible), and 1 s interval */
    sendReady();
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') {
        sendReady();
        updatePresenterUI();
      }
    });
    readyInterval = global.setInterval(sendReady, 1000);
    timerInterval = global.setInterval(updatePresenterUI, 1000);

    global.addEventListener('message', function (event) {
      var data = event.data;
      if (!data || data.app !== 'deck' || data.type !== 'state') return;
      synced = true;
      if (typeof data.startMs === 'number' && isFinite(data.startMs)) {
        Deck.state.startMs = data.startMs;
      }
      if (typeof data.blank === 'boolean') {
        Deck.nav.setBlank(data.blank, { fromRemote: true });
      }
      if (typeof data.index === 'number') {
        Deck.nav.go(data.index, { fromRemote: true, skipHash: true });
      }
      updatePresenterUI();
    });

    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key;
      var lower = typeof k === 'string' ? k.toLowerCase() : '';
      if (k === 'ArrowRight' || k === 'ArrowDown' || k === ' ' || k === 'PageDown') {
        e.preventDefault();
        Deck.nav.next();
        sendToAudience({ app: 'deck', type: 'cmd', cmd: 'next' });
        updatePresenterUI();
      } else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') {
        e.preventDefault();
        Deck.nav.prev();
        sendToAudience({ app: 'deck', type: 'cmd', cmd: 'prev' });
        updatePresenterUI();
      } else if (k === 'Home') {
        e.preventDefault();
        Deck.nav.first();
        sendToAudience({ app: 'deck', type: 'cmd', cmd: 'first' });
        updatePresenterUI();
      } else if (k === 'End') {
        e.preventDefault();
        Deck.nav.last();
        sendToAudience({ app: 'deck', type: 'cmd', cmd: 'last' });
        updatePresenterUI();
      } else if (lower === 'b' || k === '.' || e.code === 'Period') {
        e.preventDefault();
        Deck.nav.setBlank(!Deck.state.blank, { fromRemote: true });
        sendToAudience({ app: 'deck', type: 'cmd', cmd: 'toggleBlank' });
        updatePresenterUI();
      } else if (k === 'Escape') {
        e.preventDefault();
        Deck.nav.setBlank(false, { fromRemote: true });
        sendToAudience({ app: 'deck', type: 'cmd', cmd: 'setBlank', value: false });
        updatePresenterUI();
      }
    });

    global.addEventListener('beforeunload', function () {
      if (readyInterval) global.clearInterval(readyInterval);
      if (timerInterval) global.clearInterval(timerInterval);
    });
  }

  function init() {
    if (Deck.state.isPresenter) {
      initPresenter();
    } else {
      initAudience();
    }
  }

  Deck.presenter = {
    init: init,
    open: open,
    notifyState: notifyState
  };
})(window);
