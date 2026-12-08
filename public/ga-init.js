(function initMuktivaGa4() {
  var MEASUREMENT_ID = 'G-QJ0G2K0TYP';
  var GTAG_SRC = 'https://www.googletagmanager.com/gtag/js?id=' + MEASUREMENT_ID;
  var scriptRequested = false;

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = window.gtag || gtag;
  window.__MUKTIVA_GA_ID__ = MEASUREMENT_ID;
  window.__MUKTIVA_GA_INITIALIZED_ID__ = MEASUREMENT_ID;
  window.gtag('js', new Date());

  // Disable automatic page views because this is a React SPA.
  // Page views are tracked cleanly through React Router.
  window.gtag('config', MEASUREMENT_ID, {
    send_page_view: false,
  });

  function loadGtagScript() {
    if (scriptRequested || window['ga-disable-' + MEASUREMENT_ID] === true) {
      return;
    }
    if (document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) {
      scriptRequested = true;
      return;
    }
    scriptRequested = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = GTAG_SRC;
    document.head.appendChild(s);
  }

  function scheduleGtagLoad() {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(loadGtagScript, { timeout: 2000 });
    } else {
      window.setTimeout(loadGtagScript, 400);
    }
  }

  if (document.readyState === 'complete') {
    scheduleGtagLoad();
  } else {
    window.addEventListener('load', scheduleGtagLoad, { once: true });
  }

  ['pointerdown', 'keydown', 'scroll'].forEach(function (evt) {
    window.addEventListener(evt, loadGtagScript, { once: true, passive: true });
  });
})();
