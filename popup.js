(function () {

  // Capture state at page-load time so we can distinguish
  // "first popup already seen on a prior page" from "first popup fires this page"
  var firstPopupAlreadyShown = !!sessionStorage.getItem('ep_popup_shown');

  function scrollPercent() {
    var scrolled = window.scrollY || document.documentElement.scrollTop;
    var total = document.documentElement.scrollHeight - window.innerHeight;
    return total > 0 ? (scrolled / total) * 100 : 0;
  }

  // ── Shared styles injected once ──────────────────────────────────────────
  var stylesInjected = false;
  function injectStyles() {
    if (stylesInjected) return;
    stylesInjected = true;
    var style = document.createElement('style');
    style.textContent = [
      '.ep-popup{',
        'position:fixed;bottom:2rem;right:2rem;width:320px;',
        'background:#fff;border-radius:14px;',
        'box-shadow:0 8px 48px rgba(26,37,53,0.18);',
        'padding:1.75rem 1.75rem 1.5rem;',
        'z-index:9999;font-family:"DM Sans",system-ui,sans-serif;',
        'opacity:0;transform:translateY(16px);',
        'transition:opacity 0.35s ease,transform 0.35s ease;',
      '}',
      '.ep-popup.ep-popup-in{opacity:1;transform:translateY(0);}',
      '.ep-popup-close{',
        'position:absolute;top:0.9rem;right:1rem;',
        'background:none;border:none;cursor:pointer;',
        'font-size:1.1rem;color:#4a5565;line-height:1;padding:0.2rem;',
      '}',
      '.ep-popup-close:hover{color:#1a2535;}',
      '.ep-popup-eyebrow{',
        'font-size:0.65rem;font-weight:700;letter-spacing:0.16em;',
        'text-transform:uppercase;',
        'display:flex;align-items:center;gap:0.5rem;margin-bottom:0.75rem;',
      '}',
      '.ep-popup-eyebrow::before{',
        'content:"";display:block;width:18px;height:2px;flex-shrink:0;',
      '}',
      '.ep-popup-title{',
        'font-family:"Playfair Display",Georgia,serif;',
        'font-size:1.15rem;font-weight:700;line-height:1.3;',
        'color:#1a2535;margin-bottom:0.6rem;',
      '}',
      '.ep-popup-body{',
        'font-size:0.85rem;color:#4a5565;line-height:1.65;margin-bottom:1.25rem;',
      '}',
      '.ep-popup-btn{',
        'display:block;width:100%;color:#fff;',
        'font-family:"DM Sans",system-ui,sans-serif;',
        'font-size:0.82rem;font-weight:700;letter-spacing:0.05em;',
        'text-transform:uppercase;text-align:center;text-decoration:none;',
        'padding:0.75rem 1rem;border-radius:8px;',
        'transition:opacity 0.2s;margin-bottom:0.75rem;',
      '}',
      '.ep-popup-btn:hover{opacity:0.88;}',
      '.ep-popup-later{',
        'display:block;text-align:center;',
        'font-size:0.78rem;color:#4a5565;',
        'background:none;border:none;cursor:pointer;',
        'text-decoration:underline;padding:0;width:100%;',
        'font-family:"DM Sans",system-ui,sans-serif;',
      '}',
      '.ep-popup-later:hover{color:#1a2535;}',
      '@media(max-width:480px){',
        '.ep-popup{right:1rem;left:1rem;width:auto;bottom:1rem;}',
      '}'
    ].join('');
    document.head.appendChild(style);
  }

  function makeCloseHandler(el) {
    return function () {
      el.classList.remove('ep-popup-in');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 350);
    };
  }

  function attachScroll(onScroll) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        window.addEventListener('scroll', onScroll, { passive: true });
      });
    } else {
      window.addEventListener('scroll', onScroll, { passive: true });
    }
  }

  // ── POPUP 1: Programs / Events ───────────────────────────────────────────
  // Fires on first scroll past 50% if the popup hasn't been shown this session.
  (function () {
    if (firstPopupAlreadyShown) return;

    var triggered = false;

    function showPopup() {
      if (triggered) return;
      triggered = true;
      sessionStorage.setItem('ep_popup_shown', '1');
      window.removeEventListener('scroll', onScroll);

      injectStyles();

      var el = document.createElement('div');
      el.className = 'ep-popup';
      el.style.borderTop = '4px solid #4882D0';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-label', 'Exponent Philanthropy Programs');
      el.innerHTML = [
        '<button class="ep-popup-close" aria-label="Close">✕</button>',
        '<div class="ep-popup-eyebrow" style="color:#4882D0;">',
          '<span style="display:block;width:18px;height:2px;background:#4882D0;flex-shrink:0;"></span>',
          'Exponent Philanthropy',
        '</div>',
        '<div class="ep-popup-title">Ready to put Catalytic Philanthropy into practice?</div>',
        '<p class="ep-popup-body">',
          'Our programs, workshops, and peer learning opportunities are built for lean funders ',
          'who want to deepen their skills and connect with a community of catalytic funders.',
        '</p>',
        '<a class="ep-popup-btn" style="background:#4882D0;" ',
          'href="https://exponentphilanthropy.org/events/" ',
          'target="_blank" rel="noopener">',
          'Explore Our Programs →',
        '</a>',
        '<button class="ep-popup-later">Maybe later</button>'
      ].join('');
      document.body.appendChild(el);

      requestAnimationFrame(function () {
        requestAnimationFrame(function () { el.classList.add('ep-popup-in'); });
      });

      var close = makeCloseHandler(el);
      el.querySelector('.ep-popup-close').addEventListener('click', close);
      el.querySelector('.ep-popup-later').addEventListener('click', close);
    }

    function onScroll() { if (scrollPercent() >= 50) showPopup(); }
    attachScroll(onScroll);
  })();

  // ── POPUP 2: Blog subscription ───────────────────────────────────────────
  // Fires only after the user has already seen popup 1 on a prior page,
  // then scrolls past 50% on a subsequent page.
  (function () {
    if (!firstPopupAlreadyShown) return;
    if (sessionStorage.getItem('ep_blog_popup_shown')) return;

    var triggered = false;

    function showPopup() {
      if (triggered) return;
      triggered = true;
      sessionStorage.setItem('ep_blog_popup_shown', '1');
      window.removeEventListener('scroll', onScroll);

      injectStyles();

      var el = document.createElement('div');
      el.className = 'ep-popup';
      el.style.borderTop = '4px solid #74C830';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-label', 'Subscribe to the Exponent Philanthropy Blog');
      el.innerHTML = [
        '<button class="ep-popup-close" aria-label="Close">✕</button>',
        '<div class="ep-popup-eyebrow" style="color:#74C830;">',
          '<span style="display:block;width:18px;height:2px;background:#74C830;flex-shrink:0;"></span>',
          'From Our Blog',
        '</div>',
        '<div class="ep-popup-title">Stay current on catalytic giving</div>',
        '<p class="ep-popup-body">',
          'Get the latest insights, tools, and stories from the Exponent Philanthropy blog — ',
          'written for lean funders doing high-impact work.',
        '</p>',
        '<a class="ep-popup-btn" style="background:#74C830;" ',
          'href="https://exponentphilanthropy.org/search-resources/blog/" ',
          'target="_blank" rel="noopener">',
          'Subscribe to Our Blog →',
        '</a>',
        '<button class="ep-popup-later">Maybe later</button>'
      ].join('');
      document.body.appendChild(el);

      requestAnimationFrame(function () {
        requestAnimationFrame(function () { el.classList.add('ep-popup-in'); });
      });

      var close = makeCloseHandler(el);
      el.querySelector('.ep-popup-close').addEventListener('click', close);
      el.querySelector('.ep-popup-later').addEventListener('click', close);
    }

    function onScroll() { if (scrollPercent() >= 50) showPopup(); }
    attachScroll(onScroll);
  })();

})();
