document.addEventListener('DOMContentLoaded', function () {

  // ---- Mobile nav toggle ----
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.querySelector('.main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      nav.classList.toggle('open');
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { nav.classList.remove('open'); });
    });
  }

  // ---- Contact form: submit via fetch so we can show an inline success message ----
  var form = document.querySelector('.quote-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var successBox = document.querySelector('.form-success');
      var submitBtn = form.querySelector('button[type="submit"]');
      var originalLabel = submitBtn ? submitBtn.textContent : '';

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { 'Accept': 'application/json' }
      })
        .then(function (res) {
          return res.text().then(function (body) {
            // Only show "sent" if the form service actually accepted it
            if (!res.ok || /"success"\s*:\s*"?false|needs activation/i.test(body)) throw new Error('Form not accepted');
          });
        })
        .then(function () {
          if (successBox) successBox.classList.add('visible');
          form.reset();
        })
        .catch(function () {
          alert('Something went wrong sending your request. Please call us instead at (203) 682-5754.');
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalLabel;
          }
        });
    });
  }

  // ---- Scroll-reveal (progressive enhancement) ----
  var revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length && 'IntersectionObserver' in window) {
    document.body.classList.add('reveal-ready');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  // ---- Interactive price estimator (homepage hero) ----
  var qw = document.querySelector('[data-quote-widget]');
  if (qw) {
    var TIERS = {
      westport: [
        { label: 'Minimum', sub: '1–3 items, corner of the bed', price: 150 },
        { label: 'Quarter Bed', sub: 'Couch, or a dozen boxes', price: 175 },
        { label: 'Half Bed', sub: 'Couch + chair + boxes', price: 225 },
        { label: 'Three-Quarter Bed', sub: 'Small room cleared out', price: 275 },
        { label: 'Full Bed, Heaped', sub: 'Garage or attic cleanout', price: 325 }
      ],
      fairfield: [
        { label: 'Minimum', sub: '1–3 items, corner of the bed', price: 190 },
        { label: 'Quarter Bed', sub: 'Couch, or a dozen boxes', price: 220 },
        { label: 'Half Bed', sub: 'Couch + chair + boxes', price: 280 },
        { label: 'Three-Quarter Bed', sub: 'Small room cleared out', price: 345 },
        { label: 'Full Bed, Heaped', sub: 'Garage or attic cleanout', price: 405 }
      ]
    };

    var slider = qw.querySelector('.qw-slider');
    var priceEl = qw.querySelector('.qw-price');
    var subEl = qw.querySelector('.qw-price-sub');
    var townBtns = qw.querySelectorAll('.qw-town-btn');
    var town = 'westport';
    var shownPrice = 0;
    var countAnim = null;
    var reduceMotionQW = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function animatePrice(target) {
      if (reduceMotionQW) { priceEl.textContent = '$' + target; shownPrice = target; return; }
      var start = shownPrice;
      var startTime = null;
      var duration = 350;
      if (countAnim) cancelAnimationFrame(countAnim);
      function step(ts) {
        if (!startTime) startTime = ts;
        var t = Math.min(1, (ts - startTime) / duration);
        var eased = 1 - Math.pow(1 - t, 3);
        var value = Math.round(start + (target - start) * eased);
        priceEl.textContent = '$' + value;
        if (t < 1) {
          countAnim = requestAnimationFrame(step);
        } else {
          shownPrice = target;
        }
      }
      countAnim = requestAnimationFrame(step);
    }

    function render() {
      var tier = TIERS[town][Number(slider.value)];
      animatePrice(tier.price);
      subEl.textContent = tier.label + ' — ' + (town === 'westport' ? 'Westport' : 'Fairfield') + ' · ' + tier.sub;
      var pct = (Number(slider.value) / (slider.max - slider.min)) * 100;
      slider.style.setProperty('--fill', pct + '%');
    }

    slider.addEventListener('input', render);
    townBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        townBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        town = btn.getAttribute('data-town');
        render();
      });
    });

    render();
  }

  // ---- Before / after compare slider ----
  document.querySelectorAll('[data-compare]').forEach(function (compare) {
    var after = compare.querySelector('.compare-after');
    var handle = compare.querySelector('.compare-handle');
    var dragging = false;

    function setPosition(clientX) {
      var rect = compare.getBoundingClientRect();
      var pct = ((clientX - rect.left) / rect.width) * 100;
      pct = Math.max(2, Math.min(98, pct));
      after.style.clipPath = 'inset(0 0 0 ' + pct + '%)';
      handle.style.left = pct + '%';
    }

    compare.addEventListener('pointerdown', function (e) {
      dragging = true;
      compare.setPointerCapture(e.pointerId);
      setPosition(e.clientX);
    });
    compare.addEventListener('pointermove', function (e) {
      if (dragging) setPosition(e.clientX);
    });
    compare.addEventListener('pointerup', function () { dragging = false; });
    compare.addEventListener('pointerleave', function () { dragging = false; });
  });

  // ---- Testimonials carousel ----
  var carousel = document.querySelector('[data-testi-carousel]');
  if (carousel) {
    var track = carousel.querySelector('.testi-track');
    var cards = Array.prototype.slice.call(track.children);
    var dotsWrap = carousel.querySelector('[data-testi-dots]');
    var prevBtn = carousel.querySelector('[data-testi-prev]');
    var nextBtn = carousel.querySelector('[data-testi-next]');
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var current = 0;
    var autoplayTimer = null;
    var isProgrammatic = false;
    var programmaticTimer = null;

    cards.forEach(function (_, i) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'testi-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('aria-label', 'Go to review ' + (i + 1));
      dot.addEventListener('click', function () { stopAutoplay(); goTo(i); });
      dotsWrap.appendChild(dot);
    });
    var dots = Array.prototype.slice.call(dotsWrap.children);

    function setActive(index) {
      current = index;
      dots.forEach(function (d, i) { d.classList.toggle('active', i === current); });
    }

    function goTo(index) {
      setActive((index + cards.length) % cards.length);
      isProgrammatic = true;
      clearTimeout(programmaticTimer);
      // Scroll only the review strip, never the page itself
      var left = track.scrollLeft + cards[current].getBoundingClientRect().left - track.getBoundingClientRect().left;
      track.scrollTo({ left: left, behavior: reduceMotion ? 'auto' : 'smooth' });
      // Smooth scroll fires async 'scroll' events for a bit after this call —
      // ignore them so the drag-sync listener below doesn't fight this jump.
      programmaticTimer = setTimeout(function () { isProgrammatic = false; }, 600);
    }

    prevBtn.addEventListener('click', function () { stopAutoplay(); goTo(current - 1); });
    nextBtn.addEventListener('click', function () { stopAutoplay(); goTo(current + 1); });

    // Keep dots in sync only when the visitor drags/swipes the track by hand —
    // programmatic scrolls from goTo() are ignored via isProgrammatic.
    var scrollTimeout;
    track.addEventListener('scroll', function () {
      if (isProgrammatic) return;
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(function () {
        var trackLeft = track.getBoundingClientRect().left;
        var closest = 0;
        var closestDist = Infinity;
        cards.forEach(function (card, i) {
          var dist = Math.abs(card.getBoundingClientRect().left - trackLeft);
          if (dist < closestDist) { closestDist = dist; closest = i; }
        });
        setActive(closest);
      }, 120);
    });

    function startAutoplay() {
      if (reduceMotion) return;
      stopAutoplay();
      autoplayTimer = setInterval(function () { goTo(current + 1); }, 5500);
    }
    function stopAutoplay() {
      if (autoplayTimer) clearInterval(autoplayTimer);
    }

    carousel.addEventListener('pointerenter', stopAutoplay);
    carousel.addEventListener('pointerleave', startAutoplay);
    startAutoplay();
  }

  // ---- Shop category filters ----
  var shopFilters = document.querySelector('[data-shop-filters]');
  if (shopFilters) {
    var filterBtns = Array.prototype.slice.call(shopFilters.querySelectorAll('.shop-filter'));
    var shopCards = Array.prototype.slice.call(document.querySelectorAll('.shop-card'));

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        filterBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        var filter = btn.getAttribute('data-filter');

        shopCards.forEach(function (card) {
          var match = filter === 'all' || card.getAttribute('data-category') === filter;
          if (match) {
            // Bring it back: drop out of hidden layout first, then fade/scale in next frame.
            card.classList.remove('filtered-out');
            requestAnimationFrame(function () {
              requestAnimationFrame(function () { card.classList.remove('filtering-out'); });
            });
          } else if (!card.classList.contains('filtering-out')) {
            // Fade/scale out, then pull it out of grid flow once the transition finishes.
            card.classList.add('filtering-out');
            setTimeout(function () { card.classList.add('filtered-out'); }, 220);
          }
        });
      });
    });
  }

});
