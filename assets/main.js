(() => {
  const root = document.documentElement;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!prefersReduced) {
    root.classList.add('js-anim');
  }

  // 1. Signature Masked Line Reveal on Load
  const heroLines = document.querySelectorAll('.hero-line');
  const heroFade = document.querySelectorAll('.hero-fade');

  if (!prefersReduced) {
    heroLines.forEach((el) => el.classList.add('is-pending'));
    heroFade.forEach((el) => el.classList.add('is-pending'));

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        heroLines.forEach((el, idx) => {
          setTimeout(() => {
            el.classList.remove('is-pending');
          }, 80 + idx * 110);
        });
        heroFade.forEach((el, idx) => {
          setTimeout(() => {
            el.classList.remove('is-pending');
          }, 340 + idx * 80);
        });
      });
    });
  }

  // 2. Choreographed Section Entrances & Masked Section Headings
  const sectionHeadings = document.querySelectorAll('main section h2');
  if (!prefersReduced) {
    sectionHeadings.forEach((h2) => {
      if (h2.querySelector('.line-mask')) return;
      const html = h2.innerHTML.trim();
      const lines = html.split(/<br\s*\/?>/i);
      h2.innerHTML = lines
        .map((line) => `<span class="line-mask"><span class="line-inner is-pending">${line.trim()}</span></span>`)
        .join('');
    });
  }

  // Word-by-word editorial reveal for statement paragraphs
  const wordStatements = document.querySelectorAll('.word-reveal');
  if (!prefersReduced) {
    wordStatements.forEach((el) => {
      el.classList.add('is-pending');
      const walk = (node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          const parts = node.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (/^\s+$/.test(part) || part === '') {
              frag.appendChild(document.createTextNode(part));
            } else {
              const span = document.createElement('span');
              span.className = 'word-token';
              span.textContent = part;
              frag.appendChild(span);
            }
          });
          node.parentNode.replaceChild(frag, node);
        } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName !== 'IMG') {
          Array.from(node.childNodes).forEach(walk);
        }
      };
      Array.from(el.childNodes).forEach(walk);
    });
  }

  const revealEls = document.querySelectorAll('.reveal-item:not(.hero-fade)');
  if (!prefersReduced && 'IntersectionObserver' in window) {
    const timers = new WeakMap();
    revealEls.forEach((el) => el.classList.add('is-pending'));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const target = entry.target;
          const prevTimers = timers.get(target) || [];
          prevTimers.forEach((id) => clearTimeout(id));

          if (entry.isIntersecting) {
            const delay = Number(target.getAttribute('data-delay') || 0);
            const activeTimers = [];
            activeTimers.push(
              setTimeout(() => {
                target.classList.remove('is-pending');
                target.querySelectorAll('.line-inner, .photo-reveal, .corridor-path').forEach((child, i) => {
                  activeTimers.push(
                    setTimeout(() => child.classList.remove('is-pending'), i * 100)
                  );
                });
              }, delay)
            );
            timers.set(target, activeTimers);
          } else {
            timers.set(target, []);
            target.classList.add('is-pending');
            target.querySelectorAll('.line-inner, .photo-reveal, .corridor-path').forEach((child) => {
              child.classList.add('is-pending');
            });
          }
        });
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' }
    );

    revealEls.forEach((el) => {
      el.querySelectorAll('.photo-reveal, .corridor-path').forEach((child) => {
        child.classList.add('is-pending');
      });
      observer.observe(el);
    });

    const wordObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const el = entry.target;
          if (entry.isIntersecting) {
            el.querySelectorAll('.word-token').forEach((token, idx) => {
              token.style.transitionDelay = `${Math.min(idx * 18, 540)}ms`;
            });
            el.classList.remove('is-pending');
          } else {
            el.querySelectorAll('.word-token').forEach((token) => {
              token.style.transitionDelay = '0ms';
            });
            el.classList.add('is-pending');
          }
        });
      },
      { threshold: 0.08 }
    );
    wordStatements.forEach((el) => wordObserver.observe(el));

    // Tabular metric count-up (bidirectional on scroll)
    const countEls = document.querySelectorAll('[data-count]');
    const countRafs = new WeakMap();
    const countObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const el = entry.target;
          const prevRaf = countRafs.get(el);
          if (prevRaf) cancelAnimationFrame(prevRaf);

          const end = Number(el.getAttribute('data-count'));
          const suffix = el.getAttribute('data-suffix') || '';

          if (entry.isIntersecting) {
            const duration = 850;
            const start = performance.now();
            const tick = (now) => {
              const progress = Math.min((now - start) / duration, 1);
              const eased = 1 - Math.pow(1 - progress, 3);
              el.textContent = `${Math.round(end * eased)}${suffix}`;
              if (progress < 1) {
                countRafs.set(el, requestAnimationFrame(tick));
              }
            };
            countRafs.set(el, requestAnimationFrame(tick));
          } else {
            el.textContent = `0${suffix}`;
          }
        });
      },
      { threshold: 0.15 }
    );
    countEls.forEach((el) => countObserver.observe(el));
  }

  // 3. Mobile Navigation Drawer Toggle
  const menuBtn = document.getElementById('mobile-menu-btn');
  const mobileNav = document.getElementById('mobile-nav');
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', () => {
      const isOpen = menuBtn.getAttribute('aria-expanded') === 'true';
      menuBtn.setAttribute('aria-expanded', String(!isOpen));
      menuBtn.textContent = isOpen ? 'Menu' : 'Close';
      mobileNav.hidden = isOpen;
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.textContent = 'Menu';
        mobileNav.hidden = true;
      });
    });
  }

  // 4. Interactive Practice & Standards Matrix (The Live Thing)
  const practiceData = {
    strategy: {
      title: 'Business Strategy and Operational Excellence',
      summary:
        'Aligning customer needs across every organizational tier through Lean transformation, Total Productive Maintenance, and scorecard governance.',
      standards: 'Lean · TPM · 5S · Kaizen · Leading & Lagging KPIs',
      deliverables: [
        'Facilitation for creating business strategy based on customer needs identification and alignment across all levels.',
        'Lean transformation aligning the organization to maximize customer value and operational agility.',
        'Employee engagement in improving the workplace through Kaizens, 5S, and Umbrella projects.',
        'Waste reduction and operational excellence through Total Productive Maintenance (TPM).',
        'Lagging and leading KPIs and performance management through structured scorecards.'
      ],
      mailtoSubject: 'Enquiry: Business Strategy & Operational Excellence (TPM / Lean)'
    },
    capacity: {
      title: 'Capacity Building and Management Trainings',
      summary:
        'Interactive workshops involving all employees to embed daily management processes, review mechanisms, and value-chain excellence.',
      standards: 'Interactive Workshops · Scorecards · Daily Management',
      deliverables: [
        'Strategy building, goal setting, and monitoring through interactive workshops involving all employees.',
        'KPI and scorecard process building for operational teams and senior management.',
        'Daily management processes for sustained excellence and operational efficiency with strong review mechanisms.',
        'Business excellence in manufacturing and non-manufacturing processes across the value chain.'
      ],
      mailtoSubject: 'Enquiry: Capacity Building & Management Trainings'
    },
    sustainability: {
      title: 'Sustainability & CSR Governance',
      summary:
        'End-to-end decarbonization mapping across Scope 1, 2, and 3 alongside BRSR facilitation, materiality matrices, and statutory CSR governance.',
      standards: 'Scope 1·2·3 · BRSR · GRI · SASB · CSR Impact',
      deliverables: [
        'Training management teams on sustainability and decarbonization fundamentals (Scope 1, 2, and 3).',
        'Business Responsibility and Sustainability Report (BRSR) facilitation, company sustainability policy, and reporting.',
        'Mapping carbon emissions across Scope 1, 2, and 3, evolving targets against the materiality matrix, and emission-reduction workshops.',
        'Designing CSR program portfolios aligned with stakeholder aspirations, materiality, and organizational capability.',
        'Setting up CSR governance frameworks, monitoring statutory compliances, periodic impact evaluation, and community intervention advocacy.'
      ],
      mailtoSubject: 'Enquiry: Sustainability, BRSR & CSR Governance'
    },
    humanrights: {
      title: 'Human Rights and Code of Conduct Capacity Building',
      summary:
        'Value-chain human rights compliance audits and gender-sensitization workshops that foster an equal-opportunity workplace.',
      standards: 'Value-Chain Audits · POSH · Gender Neutrality · National & International Norms',
      deliverables: [
        'Mapping human rights compliance through the value chain and ensuring alignment with national and international norms.',
        'Human rights compliance audits within the organization and across the value chain with ongoing monitoring.',
        'Employee training for gender-neutral individual interactions within teams.',
        'Gender sensitization programs for fostering an equal-opportunity workplace, including POSH compliance programs.'
      ],
      mailtoSubject: 'Enquiry: Human Rights & POSH Capacity Building'
    }
  };

  const tabs = document.querySelectorAll('[data-practice-tab]');
  const detailTitle = document.getElementById('practice-detail-title');
  const detailSummary = document.getElementById('practice-detail-summary');
  const detailStandards = document.getElementById('practice-detail-standards');
  const detailList = document.getElementById('practice-detail-list');
  const detailCta = document.getElementById('practice-detail-cta');
  const compareBtn = document.getElementById('practice-compare-btn');
  const allGrid = document.getElementById('practice-all-grid');

  const dossierPanel = document.getElementById('practice-dossier');

  function selectPractice(key) {
    const item = practiceData[key];
    if (!item || !detailTitle || !detailList) return;

    tabs.forEach((btn) => {
      const active = btn.getAttribute('data-practice-tab') === key;
      btn.setAttribute('aria-selected', String(active));
      btn.classList.toggle('is-active', active);
    });

    const applyContent = () => {
      detailTitle.textContent = item.title;
      detailSummary.textContent = item.summary;
      detailStandards.textContent = item.standards;

      detailList.innerHTML = '';
      item.deliverables.forEach((text) => {
        const li = document.createElement('li');
        li.className = 'text-[var(--ink)]';
        li.textContent = text;
        detailList.appendChild(li);
      });

      if (detailCta) {
        const subject = encodeURIComponent(item.mailtoSubject);
        const body = encodeURIComponent(
          `Hello Shrikant,\n\nWe would like to discuss an engagement in ${item.title} (${item.standards}).\n\nOrganization:\nLocation:\nPreferred timeline:`
        );
        detailCta.href = `mailto:shrikantsavangikar@gmail.com?subject=${subject}&body=${body}`;
      }
    };

    if (dossierPanel && !prefersReduced) {
      dossierPanel.classList.add('dossier-swap', 'is-swapping');
      setTimeout(() => {
        applyContent();
        dossierPanel.classList.remove('is-swapping');
      }, 140);
    } else {
      applyContent();
    }
  }

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectPractice(btn.getAttribute('data-practice-tab'));
    });
  });

  if (compareBtn && allGrid) {
    compareBtn.addEventListener('click', () => {
      const isOpen = compareBtn.getAttribute('aria-expanded') === 'true';
      compareBtn.setAttribute('aria-expanded', String(!isOpen));
      compareBtn.textContent = isOpen ? 'Compare all four' : 'Hide comparison';
      allGrid.hidden = isOpen;
    });
  }

  // 5. Sticky Header & Mobile Floating Dock: compact + hide on scroll down, reveal on scroll up
  const siteHeader = document.getElementById('site-header');
  const mobileDock = document.getElementById('mobile-dock');
  if (siteHeader || mobileDock) {
    let lastScrollY = window.scrollY;
    let ticking = false;

    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const currentY = window.scrollY;
          const delta = currentY - lastScrollY;
          const menuOpen = menuBtn && menuBtn.getAttribute('aria-expanded') === 'true';

          if (siteHeader) {
            siteHeader.classList.toggle('is-scrolled', currentY > 48);
          }

          if (currentY < 48 || delta < -6 || menuOpen) {
            if (siteHeader) siteHeader.classList.remove('is-hidden');
            if (mobileDock) mobileDock.classList.remove('is-hidden');
          } else if (delta > 8 && currentY > 96) {
            if (siteHeader) siteHeader.classList.add('is-hidden');
            if (mobileDock) mobileDock.classList.add('is-hidden');
          }

          lastScrollY = currentY;
          ticking = false;
        });
      },
      { passive: true }
    );
  }
})();

