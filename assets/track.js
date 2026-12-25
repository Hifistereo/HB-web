// Henrix Band — visit statistics events (Umami Cloud, EU region, no cookies). The Umami tag in <head> counts page views;
// this file adds the clicks worth knowing about. Without Umami (blocked, offline) nothing happens.
// Never send anything a visitor has typed or chosen in the form.
(function () {
  'use strict';
  function track(name, data) {
    try { if (window.umami && window.umami.track) window.umami.track(name, data); } catch (e) { /* statistics must not break the page */ }
  }
  window.hbTrack = track; // used by form.js: enquiry_submit, enquiry_error

  var played = false;
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('a,button'); if (!el) return;
    var href = el.getAttribute('href') || '';
    var place = el.closest('header') ? 'header' : el.closest('.mob-menu') ? 'menu' : el.closest('footer') ? 'footer' : 'page';
    var contact = /^tel:/.test(href) ? 'phone' : /^mailto:/.test(href) ? 'email' : /^https:\/\/wa\.me\//.test(href) ? 'whatsapp' : '';
    var social = /^https:\/\/www\.(instagram|facebook|tiktok|youtube)\.com\/@?henrix(?:band|grupa)\/?$/i.exec(href);
    if (contact) {
      track('contact_click', { type: contact, place: place });
    } else if (social) {
      track(social[1] + '_profile_click', { place: place }); // instagram_, facebook_, tiktok_ or youtube_profile_click
    } else if (el.dataset.tier) { // line-up rows, hero strip and "Pieteikt …" buttons
      track('lineup_select', { lineup: el.dataset.tier, action: el.classList.contains('book') ? 'book' : 'view' });
    } else if (!played && el.closest('#vid, #alt-vid')) { // first click only; the muted background loop is not counted
      played = true; track('video_play');
    }
  }, true);
})();
