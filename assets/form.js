// Henrix Band — enquiry form (FormSubmit) and campaign tags. Shared by all twelve LV/EN pages; also loaded by the privacy pages
// so that campaign tags survive a visit there. Without JS the form posts normally and native validation applies.
// Hooks: form[data-enquiry], [data-err="date|name|contact|phone"], [data-status], [data-sent], [data-sent-name], [data-sent-date], [data-again].
(function () {
  'use strict';
  var doc = document, EN = doc.documentElement.lang === 'en';
  var T = function (lv, en) { return EN ? en : lv; };
  var $ = function (s, c) { return (c || doc).querySelector(s); };

  // ---- campaign tags ----
  // Nothing is stored in the browser: if the address has utm_* tags, they are passed on in the links to our other pages,
  // together with the page the visitor first landed on. Addresses without tags stay clean.
  var UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'], tags = {}, landing = '';
  (function () {
    if (!window.URLSearchParams || !window.URL) return;
    var q = new URLSearchParams(location.search);
    UTM.forEach(function (k) { var v = (q.get(k) || '').trim().slice(0, 200); if (v) tags[k] = v; });
    if (!Object.keys(tags).length) return;
    landing = q.get('landing') || '';
    if (!/^\/[a-z0-9\/-]{0,80}$/.test(landing)) landing = location.pathname;
    Array.prototype.forEach.call(doc.querySelectorAll('a[href]'), function (a) {
      if (a.getAttribute('href').charAt(0) === '#' || a.origin !== location.origin) return;
      var u = new URL(a.href);
      Object.keys(tags).forEach(function (k) { u.searchParams.set(k, tags[k]); });
      u.searchParams.set('landing', landing);
      a.setAttribute('href', u.pathname + u.search + u.hash);
    });
  })();

  // ---- form ----
  var form = $('form[data-enquiry]'), sent = $('[data-sent]'), status = form && $('[data-status]', form);
  if (!form || !sent || !status || !window.fetch || !window.FormData) return;
  var F = function (n) { return form.elements[n]; };
  var CONTACT = 'henrixband@gmail.com, +371 25 972 689.';
  var errors = {}, busy = false, ref = newRef();

  function track(name, data) { if (window.hbTrack) window.hbTrack(name, data); } // statistics, see track.js; no form contents
  // the same number on a repeated attempt shows that two e-mails are one enquiry
  function newRef() { return Date.now().toString(36).slice(-5).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(); }
  // local date as yyyy-mm-dd, comparable with the value of the date field
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dmy(iso) { return iso.split('-').reverse().join('.'); }

  form.noValidate = true;       // own messages below
  F('email').required = false;  // without JS the e-mail is required; with JS e-mail OR phone is enough
  F('Datums').min = today();
  F('Datums').max = '2099-12-31'; // keeps the year to 4 digits

  function validate() {
    var e = {}, date = F('Datums').value, email = F('email').value.trim(), phone = F('Tālrunis').value.trim();
    if (!date) e.date = T('Norādiet pasākuma datumu.', 'Please enter the event date.');
    else if (date < today()) e.date = T('Šis datums jau ir pagājis.', 'This date has already passed.');
    if (!F('Kontaktpersona').value.trim()) e.name = T('Norādiet savu vārdu.', 'Please enter your name.');
    if (!email && !phone) e.contact = T('Norādiet e-pastu vai tālruni.', 'Please enter an e-mail or phone number.');
    else if (email && !/^\S+@\S+\.\S+$/.test(email)) e.contact = T('Pārbaudiet e-pasta adresi.', 'Please check the e-mail address.');
    // any country and format; only obviously incomplete numbers are refused
    if (phone && phone.replace(/\D/g, '').length < 7) e.phone = T('Pārbaudiet tālruņa numuru.', 'Please check the phone number.');
    return e;
  }
  function showErrors() {
    ['date', 'name', 'contact', 'phone'].forEach(function (k) { $('[data-err="' + k + '"]', form).textContent = errors[k] || ''; });
    var bad = { Datums: errors.date, Kontaktpersona: errors.name, email: errors.contact, 'Tālrunis': errors.phone || (errors.contact && !F('email').value.trim()) };
    Object.keys(bad).forEach(function (n) { F(n).setAttribute('aria-invalid', bad[n] ? 'true' : 'false'); });
  }
  // editing only clears errors that are now fixed, it never adds new ones
  form.addEventListener('input', function () {
    status.textContent = '';
    if (!Object.keys(errors).length) return;
    var v = validate();
    Object.keys(errors).forEach(function (k) { if (!v[k]) delete errors[k]; });
    showErrors();
  });

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (busy) return;
    status.textContent = '';
    errors = validate(); showErrors();
    if (Object.keys(errors).length) { $('[aria-invalid="true"]', form).focus(); return; }

    var btn = $('button[type=submit]', form), btnText = btn.textContent;
    busy = true; btn.disabled = true; btn.textContent = T('Sūtām…', 'Sending…');
    // give up after 30 s; the enquiry may still have arrived, so the message says so
    var late = false, ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { late = true; if (ctl) ctl.abort(); }, 30000);

    var data = new FormData(form), d = dmy(F('Datums').value);
    data.set('Datums', d);
    data.set('_subject', F('_subject').value.replace(/ \(EN\)$/, '') + ' (' + d + (EN ? ', EN' : '') + ')');
    data.set('Lapa', location.pathname);
    if (landing) data.set('Sākotnējā lapa', landing);
    Object.keys(tags).forEach(function (k) { data.set(k, tags[k]); });
    data.set('Pieteikuma nr.', ref);

    // only an explicit success counts: FormSubmit can answer 200 with success "false" (e.g. before activation)
    fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), { method: 'POST', body: data, headers: { Accept: 'application/json' }, signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j || (j.success !== true && j.success !== 'true')) throw new Error('not sent'); onSent(d); track('enquiry_submit', { program: F('Programma').value }); })
      .catch(function () { // the form stays as it was filled in
        track('enquiry_error', { reason: late ? 'timeout' : 'failed' });
        status.textContent = late
          ? T('Atbilde kavējas, tāpēc nezinām, vai pieprasījums ir nosūtīts. Mēģiniet vēlreiz vai sazinieties ar mums tieši: ', 'There is no response yet, so we can’t tell whether your enquiry was sent. Please try again or contact us directly: ') + CONTACT
          : T('Neizdevās nosūtīt. Lūdzu, mēģiniet vēlreiz vai sazinieties ar mums tieši: ', 'Sending failed. Please try again or contact us directly: ') + CONTACT;
      })
      .then(function () { clearTimeout(timer); busy = false; btn.disabled = false; btn.textContent = btnText; });
  });

  // bring el to the middle of the screen: hiding or showing the form changes the page height
  function show(el, focus, block) {
    focus.focus({ preventScroll: true });
    el.scrollIntoView({ block: block, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function onSent(d) {
    var name = $('[data-sent-name]', sent), date = $('[data-sent-date]', sent);
    if (name) name.textContent = ', ' + F('Kontaktpersona').value.trim().split(' ')[0];
    if (date) date.textContent = (EN ? ' for ' : ' ') + d;
    form.hidden = true; sent.hidden = false;
    show(sent, sent, 'center');
  }
  $('[data-again]', sent).addEventListener('click', function () {
    form.reset(); errors = {}; showErrors(); ref = newRef();
    sent.hidden = true; form.hidden = false;
    show(form, F('Datums'), 'start');
  });
})();
