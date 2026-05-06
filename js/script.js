document.addEventListener('DOMContentLoaded', function () {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const formPopup = (() => {
    const MODAL_ID = 'form-success-modal';
    let closeTimer = null;

    const ensureModal = () => {
      let modal = document.getElementById(MODAL_ID);
      if (modal) {
        return modal;
      }

      modal = document.createElement('div');
      modal.id = MODAL_ID;
      modal.className = 'form-success-modal';
      modal.setAttribute('hidden', '');
      modal.innerHTML = `
        <div class="form-success-backdrop" data-form-popup-backdrop></div>
        <div class="form-success-dialog" role="alertdialog" aria-modal="true" aria-labelledby="${MODAL_ID}-title" aria-describedby="${MODAL_ID}-desc">
          <button type="button" class="form-success-close" aria-label="Close message" data-form-popup-close>&times;</button>
          <h2 class="form-success-title" id="${MODAL_ID}-title"></h2>
          <p class="form-success-desc" id="${MODAL_ID}-desc"></p>
          <div class="form-success-actions">
            <button type="button" class="btn primary" data-form-popup-ok>OK</button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      const close = () => {
        modal.setAttribute('hidden', '');
        modal.removeAttribute('data-form-popup-open');
        if (closeTimer) {
          window.clearTimeout(closeTimer);
          closeTimer = null;
        }
      };

      modal.addEventListener('click', (event) => {
        if (event.target?.closest('[data-form-popup-close]') || event.target?.closest('[data-form-popup-ok]')) {
          close();
          return;
        }
        if (event.target?.closest('[data-form-popup-backdrop]')) {
          close();
        }
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !modal.hasAttribute('hidden')) {
          close();
        }
      });

      modal._formPopupClose = close;
      return modal;
    };

    const open = ({ title, message, autoCloseMs = 6000 } = {}) => {
      const modal = ensureModal();
      const titleEl = modal.querySelector('.form-success-title');
      const descEl = modal.querySelector('.form-success-desc');
      const closeButton = modal.querySelector('[data-form-popup-close]');

      if (titleEl) {
        titleEl.textContent = title || 'Message sent';
      }
      if (descEl) {
        descEl.textContent = message || 'Thanks! We received your message and will reply soon.';
      }

      modal.removeAttribute('hidden');
      modal.setAttribute('data-form-popup-open', '');

      if (closeTimer) {
        window.clearTimeout(closeTimer);
        closeTimer = null;
      }

      if (autoCloseMs && Number.isFinite(autoCloseMs)) {
        closeTimer = window.setTimeout(() => {
          if (!modal.hasAttribute('hidden')) {
            modal._formPopupClose?.();
          }
        }, autoCloseMs);
      }

      if (closeButton) {
        if (prefersReducedMotion) {
          closeButton.focus();
        } else {
          window.setTimeout(() => closeButton.focus(), 50);
        }
      }
    };

    const close = () => {
      const modal = document.getElementById(MODAL_ID);
      modal?._formPopupClose?.();
    };

    return { open, close };
  })();

  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.main-nav');
  const dropdownItems = document.querySelectorAll('.has-dropdown');
  const isDesktop = () => window.innerWidth >= 768;
  let dropdownIdCounter = 0;

  const closeAllDropdowns = () => {
    dropdownItems.forEach((dd) => {
      dd.classList.remove('open');
      const trigger = dd.querySelector(':scope > .dropdown-toggle');
      if (trigger) {
        trigger.setAttribute('aria-expanded', 'false');
      }
    });
  };

  const closeNav = () => {
    if (!nav || !toggle) {
      return;
    }
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('nav-open');
    closeAllDropdowns();
  };

  const setNavOpen = (shouldOpen) => {
    if (!nav || !toggle) {
      return;
    }
    nav.classList.toggle('open', shouldOpen);
    toggle.setAttribute('aria-expanded', String(shouldOpen));
    document.body.classList.toggle('nav-open', shouldOpen);
    if (!shouldOpen) {
      closeAllDropdowns();
    }
  };

  if (toggle && nav) {
    toggle.setAttribute('aria-expanded', 'false');
    if (!nav.id) {
      nav.id = 'site-navigation';
    }
    toggle.setAttribute('aria-controls', nav.id);

    toggle.addEventListener('click', () => {
      setNavOpen(!nav.classList.contains('open'));
    });
  }

  dropdownItems.forEach((parent) => {
    const link = parent.querySelector(':scope > a');
    const menu = parent.querySelector(':scope > .dropdown');
    if (!link || !menu) {
      return;
    }

    if (!menu.id) {
      dropdownIdCounter += 1;
      menu.id = `nav-submenu-${dropdownIdCounter}`;
    }

    let trigger = parent.querySelector(':scope > .dropdown-toggle');
    if (!trigger) {
      trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'dropdown-toggle';
      trigger.setAttribute('aria-label', `Toggle ${link.textContent.trim()} submenu`);
      trigger.innerHTML = '<span aria-hidden="true"></span>';
      link.insertAdjacentElement('afterend', trigger);
    }

    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', menu.id);

    const setOpen = (shouldOpen) => {
      if (!shouldOpen) {
        parent.classList.remove('open');
        trigger.setAttribute('aria-expanded', 'false');
        return;
      }
      closeAllDropdowns();
      parent.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
    };

    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      setOpen(!parent.classList.contains('open'));
    });

    parent.addEventListener('focusin', () => {
      if (isDesktop()) {
        setOpen(true);
      }
    });

    parent.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && parent.classList.contains('open')) {
        e.preventDefault();
        setOpen(false);
        trigger.focus();
      }
    });
  });

  document.addEventListener('click', function (e) {
    const clickedInsideNav = e.target.closest('.main-nav');
    const clickedNavToggle = e.target.closest('.nav-toggle');

    if (!clickedInsideNav && !clickedNavToggle) {
      closeAllDropdowns();
    }
  });

  document.addEventListener('focusin', (e) => {
    if (!e.target.closest('.main-nav')) {
      closeAllDropdowns();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (nav && nav.classList.contains('open') && toggle) {
        closeNav();
        toggle.focus();
        return;
      }
      closeAllDropdowns();
    }
  });

  if (nav) {
    nav.addEventListener('click', (e) => {
      const link = e.target.closest('a');
      if (!link || isDesktop()) {
        return;
      }

      if (link.closest('.dropdown') || !link.parentElement.classList.contains('has-dropdown')) {
        closeNav();
      }
    });
  }

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const desktop = window.innerWidth >= 768;
      if (desktop) {
        setNavOpen(false);
      }
      closeAllDropdowns();
    }, 200);
  });

  const header = document.querySelector('.site-header');
  if (header) {
    let ticking = false;
    const updateHeaderProgress = () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(scrollTop / docHeight, 1) : 0;
      header.style.setProperty('--scroll-progress', progress.toFixed(4));
      header.classList.toggle('is-scrolled', scrollTop > 8);
      ticking = false;
    };

    const onScroll = () => {
      if (ticking) {
        return;
      }
      ticking = true;
      if (prefersReducedMotion) {
        updateHeaderProgress();
      } else {
        window.requestAnimationFrame(updateHeaderProgress);
      }
    };

    updateHeaderProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  }

  const currentPage = (document.body.dataset.page || '').trim();
  const pageFile = currentPage ? `${currentPage}.html` : '';

  if (currentPage) {
    document.querySelectorAll('.main-nav a').forEach((link) => {
      const href = (link.getAttribute('href') || '').trim();
      if (!href || href === '#') {
        return;
      }

      const isExactMatch = href === pageFile;
      const isLegacyMatch = href.includes(currentPage);
      if (isExactMatch || isLegacyMatch) {
        link.classList.add('active');
      }
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (href === '#') {
        return;
      }
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  const revealSelectors = [
    'main h1',
    'main h2',
    'main h3',
    'main h4',
    'main h5',
    'main h6',
    'main p',
    'main li',
    'main .section-title',
    'main .section-subtitle',
    'main .text-muted',
    'main .btn',
    'main .card-link-text'
  ];

  const revealTargets = Array.from(document.querySelectorAll(revealSelectors.join(',')));
  if (revealTargets.length) {
    revealTargets.forEach((el, index) => {
      el.classList.add('reveal-text');
      const delayStep = (index % 6) * 70;
      el.style.transitionDelay = `${Math.min(delayStep, 350)}ms`;
    });

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealTargets.forEach((el) => el.classList.add('is-visible'));
    } else {
      const observer = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.2, rootMargin: '0px 0px -10% 0px' }
      );

      revealTargets.forEach((el) => observer.observe(el));
    }
  }

  const isHome = document.body.classList.contains('home');
  const carousel = document.querySelector('.hero-carousel');
  if (isHome && carousel) {
    const slides = Array.from(carousel.querySelectorAll('.hero-slide'));
    if (slides.length > 1) {
      let currentIndex = slides.findIndex((slide) => slide.classList.contains('is-active'));
      if (currentIndex < 0) {
        currentIndex = 0;
        slides[0].classList.add('is-active');
      }

      if (!prefersReducedMotion) {
        setInterval(() => {
          slides[currentIndex].classList.remove('is-active');
          currentIndex = (currentIndex + 1) % slides.length;
          slides[currentIndex].classList.add('is-active');
        }, 5200);
      }
    }
  }

  const travelMap = document.querySelector('#travel-route-map');
  const routeChips = Array.from(document.querySelectorAll('[data-route-country]'));
  const routeStatus = document.querySelector('#travel-route-status');

  if (travelMap && routeChips.length) {
    const routeStops = {
      australia: {
        label: 'Australia',
        origin: { label: 'Brisbane Airport (BNE)', latlng: [-27.3842, 153.1175] }
      },
      hong_kong: {
        label: 'Hong Kong',
        origin: { label: 'Hong Kong Intl (HKG)', latlng: [22.3080, 113.9185] }
      },
      singapore: {
        label: 'Singapore',
        origin: { label: 'Changi Airport (SIN)', latlng: [1.3644, 103.9915] }
      },
      new_zealand: {
        label: 'New Zealand',
        origin: { label: 'Auckland Airport (AKL)', latlng: [-37.0082, 174.7850] }
      },
      china: {
        label: 'China',
        origin: { label: 'Beijing Capital (PEK)', latlng: [40.0799, 116.6031] }
      }
    };

    const routeWaypoints = [
      { label: 'Port Moresby Intl (POM)', latlng: [-9.4438, 147.2201] },
      { label: 'Tokua Airport (near Kokopo)', latlng: [-4.3405, 152.3800] },
      { label: 'Tavolo', latlng: [-6.00608, 150.89757] }
    ];

    const isIFrame = travelMap.tagName && travelMap.tagName.toLowerCase() === 'iframe';
    const hasLeaflet = typeof window.L !== 'undefined' && !isIFrame;

    let leafletMap;
    let leafletPolyline;
    const leafletMarkers = new Map();

    const ensureLeaflet = () => {
      if (!hasLeaflet || leafletMap) {
        return;
      }

      travelMap.classList.add('leaflet-map');

      leafletMap = window.L.map(travelMap, {
        zoomControl: true,
        scrollWheelZoom: false,
        gestureHandling: false
      });

      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(leafletMap);

      routeWaypoints.forEach((wp) => {
        const marker = window.L.circleMarker(wp.latlng, {
          radius: 7,
          weight: 3,
          color: 'rgba(31, 107, 74, 0.9)',
          fillColor: 'rgba(255, 255, 255, 0.95)',
          fillOpacity: 1
        }).addTo(leafletMap);

        leafletMarkers.set(wp.label, marker);
      });

      leafletPolyline = window.L.polyline([], {
        color: 'rgba(255, 255, 255, 0.95)',
        weight: 5,
        opacity: 0.9,
        dashArray: '10 10'
      }).addTo(leafletMap);
    };

    const playRoute = (countryKey) => {
      const route = routeStops[countryKey];
      if (!route) {
        return;
      }

      routeChips.forEach((chip) => {
        chip.classList.toggle('is-active', chip.dataset.routeCountry === countryKey);
      });

      if (routeStatus) {
        routeStatus.textContent = `${route.label} -> Port Moresby -> Kokopo -> Tavolo`;
      }

      if (hasLeaflet) {
        ensureLeaflet();
        const latlngs = [route.origin.latlng, ...routeWaypoints.map((wp) => wp.latlng)];

        const originMarkerKey = 'origin';
        if (!leafletMarkers.has(originMarkerKey)) {
          const originMarker = window.L.circleMarker(route.origin.latlng, {
            radius: 8,
            weight: 3,
            color: 'rgba(185, 121, 88, 0.95)',
            fillColor: 'rgba(255, 255, 255, 0.98)',
            fillOpacity: 1
          }).addTo(leafletMap);

          leafletMarkers.set(originMarkerKey, originMarker);
        } else {
          const originMarker = leafletMarkers.get(originMarkerKey);
          originMarker.setLatLng(route.origin.latlng);
        }

        leafletPolyline.setLatLngs(latlngs);
        const bounds = window.L.latLngBounds(latlngs).pad(0.22);
        leafletMap.fitBounds(bounds, { animate: !prefersReducedMotion });
        return;
      }
    };

    routeChips.forEach((chip) => {
      chip.addEventListener('click', (event) => {
        event.preventDefault();
        playRoute(chip.dataset.routeCountry);
      });
    });

    playRoute('australia');
  }

  const homePopup = document.querySelector('#home-popup');
  if (homePopup && !['book-now', 'contact'].includes(document.body.getAttribute('data-page'))) {
    const closePopup = () => {
      homePopup.setAttribute('hidden', '');
    };

    const openPopup = () => {
      homePopup.removeAttribute('hidden');
    };

    homePopup.querySelectorAll('[data-popup-close]').forEach((node) => {
      node.addEventListener('click', closePopup);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !homePopup.hasAttribute('hidden')) {
        closePopup();
      }
    });

    window.setTimeout(openPopup, 500);
  }

  const instagramFallback = document.querySelector('[data-instagram-fallback]');
  const instagramLive = document.querySelector('[data-instagram-live]');
  const instagramLiveGrid = document.querySelector('[data-instagram-live-grid]');

  if (instagramFallback) {
    const instagramLoadMoreButton = instagramFallback.querySelector('[data-instagram-load-more]');
    const instagramExtraPosts = Array.from(instagramFallback.querySelectorAll('.instagram-post-extra'));

    if (instagramLoadMoreButton) {
      const revealNextBatch = () => {
        const hiddenPosts = instagramExtraPosts.filter((post) => post.hidden);
        hiddenPosts.slice(0, 4).forEach((post) => {
          post.hidden = false;
        });
        instagramLoadMoreButton.hidden = instagramExtraPosts.every((post) => !post.hidden);
      };

      instagramLoadMoreButton.addEventListener('click', revealNextBatch);
      instagramLoadMoreButton.hidden = instagramExtraPosts.every((post) => !post.hidden);
    }
  }

  if (instagramLive && instagramLiveGrid && instagramFallback) {
    const renderInstagramLivePosts = (posts) => {
      instagramLiveGrid.innerHTML = '';

      posts.slice(0, 4).forEach((post) => {
        const figure = document.createElement('figure');
        figure.className = 'instagram-post';

        const link = document.createElement('a');
        link.href = post.permalink || 'https://www.instagram.com/tavolonatureandtourism/?__pwa=1';
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.setAttribute('aria-label', 'View this post on Instagram');

        const image = document.createElement('img');
        const imageUrl = post.thumbnail_url || post.media_url;
        image.src = imageUrl;
        image.alt = 'Latest Instagram post';
        image.loading = 'lazy';

        link.appendChild(image);
        figure.appendChild(link);
        instagramLiveGrid.appendChild(figure);
      });
    };

    fetch('/api/instagram', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        const posts = Array.isArray(data?.posts) ? data.posts : [];
        if (posts.length >= 1) {
          instagramLive.hidden = false;
          instagramFallback.hidden = true;
          renderInstagramLivePosts(posts);
        }
      })
      .catch(() => {
        // Keep highlights fallback visible.
      });
  }

  const onSubmitWithPopup = (form, { title, message } = {}) => {
    if (!form) {
      return;
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      if (typeof form.checkValidity === 'function' && !form.checkValidity()) {
        form.reportValidity?.();
        return;
      }

      formPopup.open({ title, message });
      form.reset();
    });
  };

  const currentPageForForms = (document.body.dataset.page || '').trim();

  if (currentPageForForms === 'book-now') {
    const bookingForm = document.querySelector('#booking-form form');
    onSubmitWithPopup(bookingForm, {
      title: 'Booking request sent',
      message: 'Thanks! We received your booking request and will email you with availability and next steps.'
    });
  }

  if (currentPageForForms === 'contact') {
    const contactForm = document.querySelector('.contact-form-panel');
    onSubmitWithPopup(contactForm, {
      title: 'Enquiry sent',
      message: 'Thanks! We received your enquiry and will reply soon.'
    });
  }
});
