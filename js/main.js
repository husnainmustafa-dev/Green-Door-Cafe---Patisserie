/*!
 * Green Door Café & Patisserie — site behaviour (jQuery + Bootstrap 5)
 * Every module checks that its elements exist, so one script is safe on all pages.
 */
(function ($) {
  'use strict';

  /* Sticky-header shadow + back-to-top button */
  function initScrollUI() {
    var $header = $('#siteHeader');
    var $top = $('#backToTop');
    var ticking = false;

    function update() {
      var y = window.scrollY;
      $header.toggleClass('scrolled', y > 12);
      $top.toggleClass('visible', y > 480);
      ticking = false;
    }

    $(window).on('scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    });
    $top.on('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    update();
  }

  /* Navbar scroll-spy (home page only): highlights the nav link of the section in view */
  function initNavSpy() {
    if (!$('#home').length) return;

    // section id -> nav link href. Sections without their own link borrow the nearest one.
    var map = {
      home: 'index.html#home',
      about: 'index.html#about',
      experience: 'index.html#about',
      favourites: 'menu.html',
      reviews: 'index.html#reviews',
      gallery: 'gallery.html',
      contact: 'index.html#contact'
    };
    var $links = $('.site-header .nav-link, #mobileNav .nav-link');
    var sections = [];
    $.each(map, function (id, href) {
      var el = document.getElementById(id);
      if (el) sections.push({ el: el, href: href });
    });
    sections.sort(function (a, b) { return a.el.offsetTop - b.el.offsetTop; });

    var ticking = false;
    function update() {
      ticking = false;
      var line = $('#siteHeader').outerHeight() + 80;   // reading line below the fixed header
      var current = sections[0];
      $.each(sections, function (_, s) {
        if (s.el.getBoundingClientRect().top <= line) current = s;
      });
      // at the very bottom of the page the last section (Contact) always wins
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = sections[sections.length - 1];
      }
      $links.each(function () {
        var on = $(this).attr('href') === current.href;
        $(this).toggleClass('active', on);
        if (on) $(this).attr('aria-current', 'true'); else $(this).removeAttr('aria-current');
      });
    }

    $(window).on('scroll resize', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    });
    update();
  }

  /* Reveal-on-scroll */
  function initReveal() {
    var $els = $('.reveal');
    if (!('IntersectionObserver' in window)) {
      $els.addClass('in-view');
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      $.each(entries, function (_, entry) {
        if (entry.isIntersecting) {
          $(entry.target).addClass('in-view');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });
    $els.each(function () { observer.observe(this); });
  }

  /* Gallery lightbox (Bootstrap modal + jQuery navigation) */
  function initLightbox() {
    var $modal = $('#lightbox');
    if (!$modal.length) return;

    var $items = $('.gallery-item');  // refreshed on open so filtered-out images are skipped
    var $img = $('#lightboxImg');
    var $caption = $('#lightboxCaption');
    var index = 0;
    var startX = null;

    function show(i) {
      index = (i + $items.length) % $items.length;
      var $src = $items.eq(index).find('img');
      $img.attr({ src: $src.attr('src'), alt: $src.attr('alt') });
      $caption.text($src.attr('alt'));
    }

    $modal.on('show.bs.modal', function (e) {
      $items = $('.gallery-item:visible');
      show($items.index(e.relatedTarget));
    });
    $modal.on('click', '[data-lightbox-step]', function () {
      show(index + Number($(this).data('lightbox-step')));
    });
    $(document).on('keydown', function (e) {
      if (!$modal.hasClass('show')) return;
      if (e.key === 'ArrowLeft') show(index - 1);
      if (e.key === 'ArrowRight') show(index + 1);
    });
    $modal.on('touchstart', function (e) {
      startX = e.originalEvent.touches[0].clientX;
    }).on('touchend', function (e) {
      if (startX === null) return;
      var dx = e.originalEvent.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
      startX = null;
    });
  }

  /* Review slider: native scroll-snap + prev/next buttons */
  function initReviews() {
    var $wrap = $('.review-track-wrap');
    if (!$wrap.length) return;

    var $prev = $('#reviewPrev');
    var $next = $('#reviewNext');

    function step() {
      var $card = $wrap.find('.review-card').first();
      var gap = parseFloat($wrap.find('.review-track').css('column-gap')) || 24;
      return $card.outerWidth() + gap;
    }
    function updateButtons() {
      var el = $wrap[0];
      $prev.prop('disabled', el.scrollLeft <= 4);
      $next.prop('disabled', el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
    }

    $prev.on('click', function () { $wrap[0].scrollBy({ left: -step(), behavior: 'smooth' }); });
    $next.on('click', function () { $wrap[0].scrollBy({ left: step(), behavior: 'smooth' }); });
    $wrap.on('scroll', updateButtons);
    $(window).on('resize', updateButtons);
    updateButtons();
  }

  /* Menu category filter */
  function initMenuFilter() {
    var $buttons = $('#menuFilter [data-filter]');
    if (!$buttons.length) return;
    var $groups = $('.menu-group');

    $buttons.on('click', function () {
      var filter = $(this).data('filter');
      $buttons.removeClass('active').removeAttr('aria-current');
      $(this).addClass('active').attr('aria-current', 'true');
      $groups.stop(true, true).hide().filter(function () {
        return filter === 'all' || $(this).data('group') === filter;
      }).fadeIn(200);
    });
  }

  /* Gallery category filter */
  function initGalleryFilter() {
    var $buttons = $('#galleryFilter [data-filter]');
    if (!$buttons.length) return;
    var $cells = $('.gallery-cell');

    $buttons.on('click', function () {
      var filter = $(this).data('filter');
      $buttons.removeClass('active').removeAttr('aria-current');
      $(this).addClass('active').attr('aria-current', 'true');
      $cells.stop(true, true).hide().filter(function () {
        return filter === 'all' || $(this).data('category') === filter;
      }).fadeIn(200);
    });
  }

  $(function () {
    $('#year').text(new Date().getFullYear());
    initScrollUI();
    initNavSpy();
    initReveal();
    initLightbox();
    initReviews();
    initMenuFilter();
    initGalleryFilter();
  });
})(jQuery);