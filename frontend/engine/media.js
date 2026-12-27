/* engine/media.js — video posters, autoplay, blur-on-pointerup (no top-level DOM mutations) */
(function (global) {
  'use strict';

  var Deck = global.Deck = global.Deck || {};

  function init() {
    var videos = document.querySelectorAll('#stage video');
    Array.prototype.forEach.call(videos, function (video) {
      var poster = video.getAttribute('poster');
      if (poster) {
        var next = video.nextElementSibling;
        if (!(next && next.tagName === 'IMG' && next.classList.contains('print-only'))) {
          var img = document.createElement('img');
          img.className = 'print-only';
          img.src = poster;
          img.alt = '';
          if (video.parentNode) {
            video.parentNode.insertBefore(img, video.nextSibling);
          }
        }
      }
      if (video.hasAttribute('data-autoplay')) {
        video.muted = true;
      }
      /* Blur only on pointerup so keyboard controls remain accessible */
      video.addEventListener('pointerup', function () {
        video.blur();
      });
    });
  }

  function onSlideEnter(slide) {
    if (!slide || Deck.state.isPresenter) return;
    var videos = slide.querySelectorAll('video[data-autoplay]');
    Array.prototype.forEach.call(videos, function (video) {
      video.muted = true;
      var p = video.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () { /* ignore autoplay policy rejection */ });
      }
    });
  }

  function onSlideLeave(slide) {
    if (!slide) return;
    var videos = slide.querySelectorAll('video');
    Array.prototype.forEach.call(videos, function (video) {
      try {
        video.pause();
      } catch (_) { /* ignore */ }
    });
  }

  function pauseAll() {
    var videos = document.querySelectorAll('#stage video');
    Array.prototype.forEach.call(videos, function (video) {
      try {
        video.pause();
      } catch (_) { /* ignore */ }
    });
  }

  function toggleActiveVideo() {
    if (Deck.state.isPresenter) return false;
    var active = Deck.state.slides[Deck.state.index];
    if (!active) return false;
    var video = active.querySelector('video');
    if (!video) return false; /* strict no-op when active slide has no video */
    if (video.paused) {
      var p = video.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () { /* ignore */ });
      }
    } else {
      video.pause();
    }
    return true;
  }

  Deck.media = {
    init: init,
    onSlideEnter: onSlideEnter,
    onSlideLeave: onSlideLeave,
    pauseAll: pauseAll,
    toggleActiveVideo: toggleActiveVideo
  };
})(window);
