// Analytics. An empty ID switches that tool off.
// GA4 reads utm_source, utm_medium and utm_campaign from the page address by itself.
(() => {
  const GA4_ID = 'G-8WJNKEXPTD';
  const CLARITY_ID = 'zi6bbun1wc';
  const META_PIXEL_ID = ''; // Meta Events Manager > Dataset ID. Also allow connect.facebook.net and www.facebook.com in _headers

  // Count the live site only, not local previews
  if (!/(^|\.)narunnamoju\.com$/.test(location.hostname)) return;

  // Fetch the tools after the page has loaded, so they never slow it down. Events queue until then.
  const load = src => {
    const add = () => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.append(s); };
    document.readyState === 'complete' ? add() : addEventListener('load', add, { once: true });
  };

  if (GA4_ID) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    // No analytics or ad cookies in the EEA, UK and Switzerland, where they need consent first
    gtag('consent', 'default', {
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied',
      region: 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' ')
    });
    gtag('js', new Date()); gtag('config', GA4_ID);
    load('https://www.googletagmanager.com/gtag/js?id=' + GA4_ID);
  }

  if (CLARITY_ID) {
    window.clarity = window.clarity || function () { (clarity.q = clarity.q || []).push(arguments); };
    load('https://www.clarity.ms/tag/' + CLARITY_ID);
  }

  if (META_PIXEL_ID) {
    const q = window.fbq = window._fbq = function () { q.callMethod ? q.callMethod.apply(q, arguments) : q.queue.push(arguments); };
    q.push = q; q.loaded = true; q.version = '2.0'; q.queue = [];
    fbq('init', META_PIXEL_ID); fbq('track', 'PageView');
    load('https://connect.facebook.net/en_US/fbevents.js');
  }

  // Only the type of contact is sent, never what someone typed
  const contact = method => {
    if (window.gtag) gtag('event', 'generate_lead', { method });
    if (window.clarity) clarity('event', 'lead_' + method);
    if (window.fbq) fbq('track', 'Contact', { method });
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    if (a.href.startsWith('https://wa.me/')) contact('whatsapp');
    else if (a.href.startsWith('mailto:')) contact('email');
  });
  document.addEventListener('submit', e => { if (e.target.id === 'talk-form') contact('whatsapp_form'); });
})();
