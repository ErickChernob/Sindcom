/*
  Vanilla JS replacement for the mobile nav toggle previously handled by
  webflow.js + jQuery. Targets the same class names / attribute that
  css/webflow.css already keys its show/hide rules off of:
    - [data-nav-menu-open] on .nav-menu  -> forces display:block below the
      configured breakpoint (see .w-nav[data-collapse] rules in webflow.css)
    - .w--open on .menu-button           -> active/open background color
  No jQuery, no build step, no external dependency.
*/
(function () {
  'use strict';

  var navbars = document.querySelectorAll('[data-collapse]');

  navbars.forEach(function (navbar) {
    var button = navbar.querySelector('.menu-button');
    var menu = navbar.querySelector('.nav-menu');
    if (!button || !menu) return;

    if (!menu.id) {
      menu.id = 'nav-menu';
    }

    button.setAttribute('role', 'button');
    button.setAttribute('tabindex', '0');
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', menu.id);

    function isOpen() {
      return menu.hasAttribute('data-nav-menu-open');
    }

    function openMenu() {
      menu.setAttribute('data-nav-menu-open', '');
      button.classList.add('w--open');
      button.setAttribute('aria-expanded', 'true');
    }

    function closeMenu() {
      menu.removeAttribute('data-nav-menu-open');
      button.classList.remove('w--open');
      button.setAttribute('aria-expanded', 'false');
    }

    function toggleMenu() {
      if (isOpen()) {
        closeMenu();
      } else {
        openMenu();
      }
    }

    button.addEventListener('click', toggleMenu);
    button.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        toggleMenu();
      }
    });

    menu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('click', function (e) {
      if (!isOpen()) return;
      if (navbar.contains(e.target)) return;
      closeMenu();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) {
        closeMenu();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 991 && isOpen()) {
        closeMenu();
      }
    });
  });
})();
