// Mobile Menu Toggle
const mobileMenuBtn = document.getElementById('mobile-menu');
const navLinks = document.querySelector('.nav-links');

if (mobileMenuBtn && navLinks) {
    const setMenu = open => {
        navLinks.classList.toggle('active', open);
        mobileMenuBtn.setAttribute('aria-expanded', open);
    };

    mobileMenuBtn.addEventListener('click', () => setMenu(!navLinks.classList.contains('active')));

    // Close the drawer when a link is tapped, except a dropdown parent, which opens its submenu instead
    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            if (window.innerWidth <= 768 && link.parentElement.classList.contains('has-dropdown')) return;
            setMenu(false);
        });
    });
}

// Mobile dropdown toggle for .has-dropdown
document.querySelectorAll('.nav-links li.has-dropdown > a').forEach(link => {
    link.addEventListener('click', (e) => {
        if (window.innerWidth <= 768) {
            e.preventDefault();
            e.stopPropagation();
            link.parentElement.classList.toggle('open');
        }
    });
});


// Hairline under the nav once the page has scrolled
const siteNav = document.querySelector('header nav');
if (siteNav) {
    // Scrolling down shrinks the bar into a small floating pill; scrolling up brings the full bar back
    let navLastY = window.scrollY;
    const navToggle = document.getElementById('mobile-menu');
    window.addEventListener('scroll', () => {
        const y = window.scrollY;
        siteNav.classList.toggle('scrolled', y > 8);
        const menuOpen = navToggle && navToggle.getAttribute('aria-expanded') === 'true';
        if (menuOpen || y < 90 || y < navLastY - 4) siteNav.classList.remove('is-compact');
        else if (y > 160 && y > navLastY + 4) siteNav.classList.add('is-compact');
        navLastY = y;
    }, { passive: true });
    if (navToggle) navToggle.addEventListener('click', () => siteNav.classList.remove('is-compact'));
}

// FAQ Accordion
const faqQuestions = document.querySelectorAll('.faq-question');

faqQuestions.forEach(question => {
    question.addEventListener('click', () => {
        const item = question.parentElement;
        item.classList.toggle('active');

        // Close others when one opens (Accordion style)
        document.querySelectorAll('.faq-item').forEach(otherItem => {
            if (otherItem !== item) {
                otherItem.classList.remove('active');
            }
        });

    });
});

// FAQ Tabs
const faqTabBtns = document.querySelectorAll('.faq-tab-btn');
const faqTabContents = document.querySelectorAll('.faq-tab-content');

if (faqTabBtns.length > 0) {
    faqTabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all buttons and contents
            faqTabBtns.forEach(b => b.classList.remove('active'));
            faqTabContents.forEach(c => c.classList.remove('active'));

            // Add active class to clicked button
            btn.classList.add('active');

            // Find and show the target tab content based on data-tab attribute
            const targetId = 'tab-' + btn.getAttribute('data-tab');
            const targetContent = document.getElementById(targetId);
            if (targetContent) {
                targetContent.classList.add('active');
            }
        });
    });
}

// Scroll to Top Button
const scrollTopBtn = document.getElementById("scrollTopBtn");

window.onscroll = function () {
    scrollFunction();
};

function scrollFunction() {
    if (!scrollTopBtn) return;
    if (document.body.scrollTop > 300 || document.documentElement.scrollTop > 300) {
        scrollTopBtn.style.display = "block";
    } else {
        scrollTopBtn.style.display = "none";
    }
}

if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}

// Stats Animation
const stats = document.querySelectorAll('.stat-number');

const observerOptions = {
    threshold: 0.5
};

const statsObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const el = entry.target;
            const targetAttr = el.getAttribute('data-target');

            // If no data-target or not a valid number, skip animation
            if (!targetAttr || isNaN(parseInt(targetAttr))) {
                observer.unobserve(el);
                return;
            }

            const target = parseInt(targetAttr);
            const suffix = el.getAttribute('data-suffix') || '';
            const duration = 2000; // ms
            const frameDuration = 1000 / 60;
            const totalFrames = Math.round(duration / frameDuration);
            const easeOutQuad = t => t * (2 - t);

            let frame = 0;
            const updateCount = () => {
                frame++;
                const progress = easeOutQuad(frame / totalFrames);
                const current = Math.round(target * progress);

                if (frame < totalFrames) {
                    el.textContent = current + suffix;
                    requestAnimationFrame(updateCount);
                } else {
                    el.textContent = target + suffix;
                }
            };
            updateCount();
            observer.unobserve(el);
        }
    });
}, observerOptions);

stats.forEach(stat => {
    statsObserver.observe(stat);
});

// Calendly Initialization
window.onload = function () {
    if (window.Calendly) {
        Calendly.initBadgeWidget({
            url: 'https://calendly.com/rokon8407/30min',
            text: 'Book a Discovery Call',
            color: '#10131A',
            textColor: '#ffffff'
        });
    }
};


// Disable Context Menu (Right Click)
document.addEventListener('contextmenu', function (e) {
    e.preventDefault();
});

// Disable Keyboard Shortcuts for Copying
document.addEventListener('keydown', function (e) {
    // Prevent Ctrl+C, Ctrl+X, Ctrl+U, Ctrl+S
    if (
        (e.ctrlKey && (e.key === 'c' || e.key === 'C')) ||
        (e.ctrlKey && (e.key === 'x' || e.key === 'X')) ||
        (e.ctrlKey && (e.key === 'u' || e.key === 'U')) ||
        (e.ctrlKey && (e.key === 's' || e.key === 'S'))
    ) {
        e.preventDefault();
    }
});

// ─── Newsletter Popup Modal ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
    const overlay = document.getElementById('newsletter-overlay');
    if (!overlay) return; // only runs on homepage

    const closeBtn = document.getElementById('nl-close');
    const form = document.getElementById('nl-form');
    const successEl = document.getElementById('nl-success');

    function openModal() { overlay.hidden = false; }
    function closeModal() {
        overlay.hidden = true;
        localStorage.setItem('nl_seen', '1'); // never show again after dismissal
    }

    // Open once the visitor has read 60% of the page — skip if already seen or subscribed
    if (!localStorage.getItem('nl_subscribed') && !localStorage.getItem('nl_seen')) {
        const onScroll = () => {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            if (max > 0 && window.scrollY / max > 0.6) {
                window.removeEventListener('scroll', onScroll);
                openModal();
            }
        };
        window.addEventListener('scroll', onScroll, { passive: true });
    }

    // Close button
    closeBtn.addEventListener('click', closeModal);

    // Click outside card closes
    overlay.addEventListener('click', function (e) {
        if (e.target === overlay) closeModal();
    });

    // Escape key closes
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !overlay.hidden) closeModal();
    });

    // AJAX submit — show success, then never show again
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        const data = new FormData(form);
        fetch(form.action, {
            method: 'POST',
            body: data,
            headers: { 'Accept': 'application/json' }
        }).then(function (res) {
            if (res.ok) {
                localStorage.setItem('nl_subscribed', '1'); // permanent flag
                form.querySelector('.nl-input-row').hidden = true;
                successEl.hidden = false;
                setTimeout(closeModal, 3000);
            }
        }).catch(function () { form.submit(); }); // fallback
    });
});



// ─── Resources Tag Filtering ───────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
    const filterBtns = document.querySelectorAll('.hp-filter');
    const articles = document.querySelectorAll('.hp-cards .hp-card');

    if (filterBtns.length === 0 || articles.length === 0) return;

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all
            filterBtns.forEach(b => b.classList.remove('active'));
            // Add active class to clicked
            btn.classList.add('active');

            const filterValue = btn.getAttribute('data-filter');

            articles.forEach(article => {
                article.classList.add('in'); // a filtered card must show at once, not wait for its scroll reveal
                if (filterValue === 'all') {
                    article.style.display = '';
                    return;
                }

                if (article.dataset.tag === filterValue) {
                    article.style.display = '';
                } else {
                    article.style.display = 'none';
                }
            });
        });
    });
});


// ─── 3D Certificate Coverflow Showcase (xegents.com Style) ─────────────────
let currentCertLightboxIndex = 0;

function initCertificate3DShowcase() {
    const stage = document.getElementById('cert-3d-stage');
    if (!stage) return;

    const cards = Array.from(stage.querySelectorAll('.cert-3d-card'));
    const dotsContainer = document.getElementById('cert-3d-dots');
    const prevBtn = document.getElementById('cert-3d-prev');
    const nextBtn = document.getElementById('cert-3d-next');

    if (!cards.length) return;

    const total = cards.length;
    let activeIndex = 0;
    let targetIndex = 0;
    let dragStartX = 0;
    let currentDragOffset = 0;
    let isDragging = false;
    let isPaused = false;

    // Build pagination dots if container is empty
    if (dotsContainer && dotsContainer.children.length === 0) {
        cards.forEach((_, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `cert-3d-dot ${idx === 0 ? 'active' : ''}`;
            btn.setAttribute('aria-label', `Go to certificate ${idx + 1}`);
            btn.innerHTML = `<span class="cert-3d-dot-pill"></span>`;
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                goToCard(idx);
            });
            dotsContainer.appendChild(btn);
        });
    }

    const dots = dotsContainer ? Array.from(dotsContainer.querySelectorAll('.cert-3d-dot')) : [];

    function update3DPositions(dragOffset = 0) {
        const isMobile = window.innerWidth <= 768;
        const isSmallMobile = window.innerWidth <= 480;

        const stepX = isSmallMobile ? 125 : (isMobile ? 145 : 255);
        const stepZ = isMobile ? 100 : 140;
        const rotY = isMobile ? 22 : 20;

        const stageWidth = stage.clientWidth || 800;
        const dragFraction = dragOffset / (stageWidth * 0.45);

        cards.forEach((card, idx) => {
            let rawDiff = idx - activeIndex + dragFraction;

            while (rawDiff > total / 2) rawDiff -= total;
            while (rawDiff < -total / 2) rawDiff += total;

            const absDiff = Math.abs(rawDiff);

            if (absDiff > 3.2) {
                card.style.opacity = '0';
                card.style.visibility = 'hidden';
                card.style.pointerEvents = 'none';
                card.style.transform = `translateX(0px) translateZ(-600px) scale(0.5)`;
                return;
            }

            card.style.visibility = 'visible';

            // Curved Display Arc Formula (Cylindrical Screen Trajectory)
            const angleStep = isSmallMobile ? 0.38 : (isMobile ? 0.34 : 0.33);
            const angleRad = rawDiff * angleStep;
            const radius = isSmallMobile ? 410 : (isMobile ? 510 : 800);

            const translateX = radius * Math.sin(angleRad);
            const translateZ = radius * (Math.cos(angleRad) - 1) - (absDiff * 20);
            const rotateY = -(angleRad * 180 / Math.PI);
            const scale = Math.max(0.72, 1 - absDiff * 0.08);

            const isCenter = Math.abs(rawDiff) < 0.4;
            if (isCenter) {
                card.classList.add('active');
                card.style.zIndex = '100';
                card.style.opacity = '1';
                card.style.pointerEvents = 'auto';
            } else {
                card.classList.remove('active');
                card.style.zIndex = Math.round(100 - absDiff * 15);
                card.style.opacity = Math.max(0.2, 1 - absDiff * 0.24);
                card.style.pointerEvents = 'auto';
            }

            card.style.transform = `translateX(${translateX}px) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`;

            const scrim = card.querySelector('.cert-3d-scrim');
            if (scrim) {
                scrim.style.opacity = '0';
            }

            const caption = card.querySelector('.cert-3d-caption');
            if (caption) {
                caption.style.opacity = isCenter ? '1' : Math.max(0, 0.7 - absDiff * 0.4).toString();
            }
        });

        const activeDotIndex = (Math.round(activeIndex) % total + total) % total;
        dots.forEach((dot, idx) => {
            dot.classList.toggle('active', idx === activeDotIndex);
        });
    }

    function renderLoop() {
        if (!isPaused && !isDragging) {
            targetIndex += 0.0045; // Increased animation speed for smooth gliding
            if (targetIndex >= total) {
                targetIndex -= total;
                activeIndex -= total;
            }
        }

        const diff = targetIndex - activeIndex;
        activeIndex += diff * 0.09; // smooth responsive lerp interpolation

        update3DPositions(isDragging ? currentDragOffset : 0);
        if (stageOnScreen) requestAnimationFrame(renderLoop); else loopRunning = false;
    }
    // pause the loop while the carousel is off screen
    let stageOnScreen = true, loopRunning = true;
    new IntersectionObserver(([entry]) => {
        stageOnScreen = entry.isIntersecting;
        if (stageOnScreen && !loopRunning) { loopRunning = true; requestAnimationFrame(renderLoop); }
    }, { rootMargin: '200px 0px' }).observe(stage);

    function goToCard(index) {
        let nearestTarget = Math.round(targetIndex);
        let curr = (nearestTarget % total + total) % total;
        let diff = index - curr;
        if (diff > total / 2) diff -= total;
        if (diff < -total / 2) diff += total;

        targetIndex = nearestTarget + diff;
    }

    function nextCard() {
        targetIndex = Math.floor(targetIndex + 1);
    }

    function prevCard() {
        targetIndex = Math.ceil(targetIndex - 1);
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); prevCard(); });
    }
    if (nextBtn) {
        nextBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); nextCard(); });
    }

    // ── UNIFIED CLICK + DRAG via pointer events ──
    let pDownX = 0, pDownY = 0, pDownTime = 0;

    stage.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.cert-3d-arrow') || e.target.closest('.cert-3d-dots')) return;
        pDownX = e.clientX;
        pDownY = e.clientY;
        pDownTime = Date.now();
        isDragging = true;
        dragStartX = e.clientX;
        currentDragOffset = 0;
        stage.style.cursor = 'grabbing';
    });

    window.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        currentDragOffset = e.clientX - dragStartX;
    });

    window.addEventListener('pointerup', (e) => {
        if (!isDragging) return;
        isDragging = false;
        stage.style.cursor = 'grab';

        const dist = Math.hypot(e.clientX - pDownX, e.clientY - pDownY);
        const elapsed = Date.now() - pDownTime;

        if (dist > 20 || elapsed > 500) {
            // DRAG → navigate
            if (currentDragOffset < -40) nextCard();
            else if (currentDragOffset > 40) prevCard();
            else targetIndex = Math.round(targetIndex);
        } else {
            // CLICK → find card at original press coordinates
            targetIndex = Math.round(targetIndex);
            // Use stored pointerdown coordinates
            const hitElements = document.elementsFromPoint(pDownX, pDownY);
            let hitCard = null;
            for (let i = 0; i < hitElements.length; i++) {
                if (hitElements[i].classList && hitElements[i].classList.contains('cert-3d-card')) {
                    hitCard = hitElements[i];
                    break;
                }
                const parent = hitElements[i].closest && hitElements[i].closest('.cert-3d-card');
                if (parent) {
                    hitCard = parent;
                    break;
                }
            }
            if (hitCard) {
                const clickedIdx = cards.indexOf(hitCard);
                if (clickedIdx !== -1) {
                    goToCard(clickedIdx);
                    setTimeout(() => { openCertLightbox(clickedIdx); }, 50);
                }
            }
        }
        currentDragOffset = 0;
    });

    stage.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') prevCard();
        else if (e.key === 'ArrowRight') nextCard();
    });

    stage.addEventListener('mouseenter', () => { isPaused = true; });
    stage.addEventListener('mouseleave', () => { isPaused = false; });
    window.addEventListener('resize', () => update3DPositions(0));

    renderLoop();
}

// Fullscreen Lightbox Modal
let certModalOpenTime = 0;

function openCertLightbox(index) {
    console.log('openCertLightbox called with index:', index);
    const stage = document.getElementById('cert-3d-stage');
    if (!stage) { console.log('ERROR: stage not found'); return; }
    const cards = Array.from(stage.querySelectorAll('.cert-3d-card'));
    if (!cards[index]) { console.log('ERROR: card not found at index', index); return; }

    currentCertLightboxIndex = index;
    const card = cards[index];

    const img = card.querySelector('img');
    const titleEl = card.querySelector('.cert-3d-title');
    const issuerEl = card.querySelector('.cert-3d-issuer');

    let modal = document.getElementById('cert-lightbox-overlay');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'cert-lightbox-overlay';
        modal.className = 'cert-lightbox-overlay';
        modal.innerHTML = `
            <div class="cert-lightbox-content">
                <button type="button" class="cert-lightbox-close" id="cert-lightbox-close" aria-label="Close Preview">&times;</button>
                <button type="button" class="cert-lightbox-nav cert-lightbox-nav-prev" id="cert-lightbox-prev" aria-label="Previous Certificate"><i class="fas fa-chevron-left"></i></button>
                <button type="button" class="cert-lightbox-nav cert-lightbox-nav-next" id="cert-lightbox-next" aria-label="Next Certificate"><i class="fas fa-chevron-right"></i></button>
                <div class="cert-lightbox-img-wrapper">
                    <img id="cert-lightbox-img" src="" alt="Certificate Large View">
                </div>
                <div class="cert-lightbox-info">
                    <h3 class="cert-lightbox-title" id="cert-lightbox-title"></h3>
                    <p class="cert-lightbox-issuer" id="cert-lightbox-issuer"></p>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        document.getElementById('cert-lightbox-close').addEventListener('click', (e) => {
            e.stopPropagation();
            closeCertLightbox();
        });
        document.getElementById('cert-lightbox-prev').addEventListener('click', (e) => {
            e.stopPropagation();
            navigateCertLightbox(-1);
        });
        document.getElementById('cert-lightbox-next').addEventListener('click', (e) => {
            e.stopPropagation();
            navigateCertLightbox(1);
        });

        modal.addEventListener('click', (e) => {
            // Prevent instant closing from the initial click event that opened the modal
            if (Date.now() - certModalOpenTime < 350) return;
            if (e.target === modal) closeCertLightbox();
        });

        document.addEventListener('keydown', (e) => {
            if (!modal.classList.contains('active')) return;
            if (e.key === 'Escape') closeCertLightbox();
            if (e.key === 'ArrowLeft') navigateCertLightbox(-1);
            if (e.key === 'ArrowRight') navigateCertLightbox(1);
        });
    }

    const modalImg = document.getElementById('cert-lightbox-img');
    const modalTitle = document.getElementById('cert-lightbox-title');
    const modalIssuer = document.getElementById('cert-lightbox-issuer');

    if (modalImg && img) modalImg.src = img.src;
    if (modalTitle && titleEl) modalTitle.textContent = titleEl.textContent;
    if (modalIssuer && issuerEl) modalIssuer.innerHTML = issuerEl.innerHTML;

    certModalOpenTime = Date.now();
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeCertLightbox() {
    const modal = document.getElementById('cert-lightbox-overlay');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

function navigateCertLightbox(dir) {
    const stage = document.getElementById('cert-3d-stage');
    if (!stage) return;
    const cards = Array.from(stage.querySelectorAll('.cert-3d-card'));
    if (!cards.length) return;

    currentCertLightboxIndex = (currentCertLightboxIndex + dir + cards.length) % cards.length;
    openCertLightbox(currentCertLightboxIndex);

    const dots = document.querySelectorAll('.cert-3d-dot');
    if (dots[currentCertLightboxIndex]) {
        dots[currentCertLightboxIndex].click();
    }
}

document.addEventListener('DOMContentLoaded', function() {
    initCertificate3DShowcase();

    const heroCertTrigger = document.getElementById('hero-cert-trigger');
    if (heroCertTrigger) {
        heroCertTrigger.addEventListener('click', function(e) {
            e.preventDefault();
            openCertLightbox(0);
        });
        heroCertTrigger.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openCertLightbox(0);
            }
        });
    }
});

// ─── Motion: reveal below-the-fold content as it scrolls into view ──────────
// Elements already on screen at load are left alone, so nothing flashes or hides without JS.
(function () {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const REVEAL = {
        words: 'main h2',
        clip: '.rv-clip, .pg-about-image img, .about-image img',
        up: '.rv, .sv-badge, .sv-section-desc, .sv-card, .sv-process-step, .sv-cta-card, .pg-case-card, .pg-test-card, .pg-test-featured, .pg-work-metric, .pg-timeline-item, .resource-card, .content-card, .skill-card, .case-study-card, .cert-card, .faq-item, .contact-item, .footer-column'
    };
    // Things that already move on their own are left out
    const MOVING = '[class*="marquee"], [class*="carousel"], .cert-3d-stage, .nl-overlay';

    const io = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add('in');
        io.unobserve(el);
        // Hand the element back to its normal hover styles once it has arrived
        if (el.dataset.reveal === 'up' || el.dataset.reveal === 'clip') setTimeout(() => el.removeAttribute('data-reveal'), 1600);
        el.querySelectorAll('[data-count]').forEach(countUp);
        if (el.dataset.count) countUp(el);
    // The huge top margin counts anything above the viewport as seen, so a jump past it (anchor link, End key) never leaves it hidden
    }), { rootMargin: '100000px 0px -8% 0px' });

    // Wrap each word in a mask so it can slide up on its own
    function splitWords(el) {
        const texts = [];
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) texts.push(walker.currentNode);
        let i = 0;
        texts.forEach(node => {
            const frag = document.createDocumentFragment();
            node.textContent.split(/(\s+)/).forEach(part => {
                if (!part.trim()) { frag.append(part); return; }
                const mask = document.createElement('span');
                mask.className = 'w';
                const word = document.createElement('span');
                word.style.setProperty('--i', i++);
                word.textContent = part;
                mask.append(word);
                frag.append(mask);
            });
            node.replaceWith(frag);
        });
    }

    // Numbers count up from zero the first time they are seen
    function countUp(el) {
        const target = +el.dataset.count;
        const prefix = el.dataset.prefix || '';
        const suffix = el.dataset.suffix || '';
        const start = performance.now();
        delete el.dataset.count;
        (function tick(now) {
            const t = Math.min((now - start) / 1400, 1);
            el.textContent = prefix + Math.round(target * (1 - Math.pow(1 - t, 3))) + suffix;
            if (t < 1) requestAnimationFrame(tick);
        })(start);
    }

    // Reveals written into the markup (entity highlights, drawn diagrams) and stand-alone counters
    document.querySelectorAll('[data-reveal], [data-count]').forEach(el => io.observe(el));

    Object.entries(REVEAL).forEach(([kind, selector]) => {
        document.querySelectorAll(selector).forEach(el => {
            if (el.dataset.reveal || el.closest(MOVING)) return;
            if (el.getBoundingClientRect().top < window.innerHeight) return;
            if (kind === 'words') {
                splitWords(el);
            } else {
                const siblings = [...el.parentElement.children].filter(s => s.matches(selector));
                el.style.setProperty('--i', Math.min(siblings.indexOf(el), 5));
            }
            el.dataset.reveal = kind;
            io.observe(el);
        });
    });
})();

// ─── Certificate lightbox (homepage shelf + hero credential) ────────────────
(function () {
    const box = document.getElementById('hp-lightbox');
    const certs = [...document.querySelectorAll('.hp-cert')];
    if (!box || !box.showModal || !certs.length) return;
    let current = 0;

    function show(i) {
        current = (i + certs.length) % certs.length;
        const src = certs[current];
        const img = box.querySelector('img');
        img.src = src.querySelector('img').src;
        img.alt = src.querySelector('img').alt;
        box.querySelector('b').textContent = src.querySelector('b').textContent;
        box.querySelector('.mono').textContent = src.querySelector('.mono').textContent;
        if (!box.open) box.showModal();
    }

    document.querySelectorAll('[data-cert]').forEach(el => el.addEventListener('click', () => show(+el.dataset.cert)));
    box.querySelector('.hp-lightbox-close').addEventListener('click', () => box.close());
    box.addEventListener('click', e => { if (e.target === box) box.close(); }); // click on the backdrop
    box.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight') show(current + 1);
        if (e.key === 'ArrowLeft') show(current - 1);
    });
})();

// ─── Review arc: cards travel left → right along a curve, emerging from depth, largest at the centre ───
document.querySelectorAll('.ts-deck, .hp-arc').forEach(function (deck) {
    const cards = [...deck.children];
    const n = cards.length;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let base = 0.5 - 0 / n, last = null, paused = false;
    function draw() {
        const spread = Math.min(deck.clientWidth * 0.95, 900);
        cards.forEach((card, i) => {
            const t = (((base + i / n) % 1) + 1) % 1;          // 0 = far left, 0.5 = centre, 1 = far right
            const d = Math.cos((t - 0.5) * Math.PI);            // 1 at the centre, 0 at the ends
            const x = (t - 0.5) * spread;
            card.style.transform = `translateX(${x.toFixed(1)}px) translateZ(${((d - 1) * 420).toFixed(1)}px) rotateY(${((0.5 - t) * 64).toFixed(1)}deg) scale(${(0.72 + 0.28 * d).toFixed(3)})`;
            card.style.opacity = Math.max(0, Math.min(1, d * 1.6 - 0.15)).toFixed(3);
            card.style.zIndex = Math.round(d * 100);
            card.style.pointerEvents = d > 0.9 ? 'auto' : 'none';
        });
    }
    draw();
    addEventListener('resize', draw);
    if (still || n < 2) return;
    deck.addEventListener('mouseenter', () => paused = true);
    deck.addEventListener('mouseleave', () => paused = false);
    // Only animate while the deck is on screen: an off-screen loop rewrote every card's style 60 times a second and made scrolling stutter
    let onScreen = false, running = false;
    function tick(now) {
        if (!onScreen || document.hidden) { running = false; last = null; return; }
        if (last !== null && !paused) base += Math.min(now - last, 100) / 16000;   // one full pass every 16 s
        last = now;
        draw();
        requestAnimationFrame(tick);
    }
    new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen && !running) { running = true; requestAnimationFrame(tick); }
    }, { rootMargin: '200px 0px' }).observe(deck);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && onScreen && !running) { running = true; requestAnimationFrame(tick); }
    });
});

// ─── Scroll performance: endless CSS animations only run for the part of the page that is on screen ───
// The site has ~130 looping animations (icons, gradient chips, buttons). Running all of them all the time
// cost every frame, even when idle, and made wheel and touch scrolling stutter. Blocks outside the viewport
// get `anim-off`, which pauses their animations (see "SCROLL PERFORMANCE" in style.css); they resume in place.
(function () {
    if (!('IntersectionObserver' in window)) return;
    const blocks = document.querySelectorAll('main > *, footer, .article-container > *, .hp-grid > *, .sv2-grid > *, .hp-cards > *, .cs-list > *');
    const io = new IntersectionObserver(entries => entries.forEach(entry => {
        entry.target.classList.toggle('anim-off', !entry.isIntersecting);
    }), { rootMargin: '120px 0px' });
    blocks.forEach(b => io.observe(b));
})();

// While the page is actually moving, the on-screen loops (icons, gradient chips and buttons) hold still,
// so the browser only has to scroll. They carry on from the same point 160 ms after scrolling stops.
(function () {
    const root = document.documentElement;
    let timer = 0, on = false;
    addEventListener('scroll', () => {
        if (!on) { on = true; root.classList.add('is-scrolling'); }
        clearTimeout(timer);
        timer = setTimeout(() => { on = false; root.classList.remove('is-scrolling'); }, 160);
    }, { passive: true });
})();
