(function () {
  'use strict';

  // Partner marquee: duplicate the items once so the loop is seamless.
  document.querySelectorAll('.marquee-track').forEach(function (track) {
    Array.from(track.children).forEach(function (item) {
      var clone = item.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
    });
  });

  // Inquiry form. If an endpoint is set (e.g. Formspree), the form is sent there.
  // Without an endpoint it opens the visitor's mail app with the message filled in.
  // Web3Forms: <form id="upit" data-web3forms-key="TVOJ_KLJUC">
  // Endpoint example: <form id="upit" data-endpoint="https://formspree.io/f/xxxxxxxx">
  var form = document.getElementById('upit');
  if (!form) return;
  var msg = form.querySelector('.msg');

  function say(text, isError) {
    msg.textContent = text;
    msg.className = 'msg' + (isError ? ' err' : '');
  }

  // Cloudflare Turnstile (optional). Active only if the form has data-turnstile-sitekey.
  var tsKey = form.getAttribute('data-turnstile-sitekey');
  var tsId = null;
  if (tsKey) {
    window.onTurnstileLoad = function () {
      tsId = window.turnstile.render('#cf-slot', { sitekey: tsKey, theme: 'dark', language: 'bs' });
    };
    var sc = document.createElement('script');
    sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad';
    sc.async = true; sc.defer = true;
    document.head.appendChild(sc);
  }

  var openedAt = Date.now();
  var touched = false;
  ['keydown', 'pointerdown', 'touchstart'].forEach(function (ev) {
    form.addEventListener(ev, function () { touched = true; }, { once: true, passive: true });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = new FormData(form);
    // Simple bot checks: honeypots, filled in too fast (< 4 s), no real interaction.
    if (data.get('website') || data.get('botcheck') || Date.now() - openedAt < 4000 || !touched) {
      say('Hvala, upit je poslan. Javljamo se u roku 24 sata.', false);
      return;
    }
    var name = (data.get('name') || '').trim();
    var contact = (data.get('contact') || '').trim();
    var topic = data.get('topic') || '';
    var text = (data.get('message') || '').trim();
    if (!name || !contact) {
      say('Upišite ime i e-mail ili telefon.', true);
      return;
    }
    if (tsKey && !data.get('cf-turnstile-response')) {
      say('Sačekajte provjeru da niste robot, pa pokušajte ponovo.', true);
      return;
    }
    var endpoint = form.getAttribute('data-endpoint');
    var w3key = form.getAttribute('data-web3forms-key');
    if (w3key) {
      endpoint = 'https://api.web3forms.com/submit';
      data.append('access_key', w3key);
      data.append('subject', 'Upit s mnmlogic.com' + (topic ? ': ' + topic : ''));
      data.append('from_name', 'mnmlogic.com');
      data.delete('website');
    }
    if (endpoint) {
      say('Šaljem…', false);
      fetch(endpoint, { method: 'POST', headers: { 'Accept': 'application/json' }, body: data })
        .then(function (r) {
          if (!r.ok) throw new Error('bad status');
          form.reset();
          if (tsId !== null && window.turnstile) window.turnstile.reset(tsId);
          say('Hvala, upit je poslan. Javljamo se u roku 24 sata.', false);
        })
        .catch(function () {
          if (tsId !== null && window.turnstile) window.turnstile.reset(tsId);
          say('Slanje nije uspjelo. Pišite nam na info@mnmlogic.com.', true);
        });
      return;
    }
    var subject = 'Upit s mnmlogic.com' + (topic ? ': ' + topic : '');
    var body = 'Ime: ' + name + '\nKontakt: ' + contact + (topic ? '\nTema: ' + topic : '') + '\n\n' + text;
    window.location.href = 'mailto:info@mnmlogic.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    say('Otvaramo vašu e-mail aplikaciju. Ako se ne otvori, pišite na info@mnmlogic.com.', false);
  });
})();
