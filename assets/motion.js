// Motion layer built on anime.js v4 (assets/vendor/anime.esm.min.js, MIT, github.com/juliangarnier/anime).
// Adds what the CSS reveals cannot: scroll-synced progress, magnetic buttons, a live parallax knowledge graph,
// scrambled section kickers and tilting cards. Every effect writes only CSS custom properties that feed the
// individual `translate` / `rotate` properties, so it never fights the existing `transform` animations.
import { animate, onScroll, scrambleText, stagger, utils, createAnimatable, createTimeline, svg as svgUtils } from './vendor/anime.esm.min.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

if (!reduced) {
    document.documentElement.classList.add('mx');
    const safe = fn => { try { fn(); } catch (err) { console.warn('[motion]', fn.name, err); } };
    [progressBar, backToTop, numberScramble, kickers, entityTags, logoWave, chipsPop, footerWave, growthChart, credBadge, netGraph].forEach(safe);
    if (finePointer) [magneticButtons, heroGraph, tiltCards, cursorRing, clickBurst, credPreview, cardHovers].forEach(safe);
}

// Fires once when an element is on screen or anywhere above it, so a fast jump past it (End key,
// anchor link) never leaves something hidden; same trick the CSS reveals in script.js use.
function whenSeen(el, fn) {
    const io = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        fn();
    }), { rootMargin: '100000px 0px -6% 0px' });
    io.observe(el);
}

// ─── 1. Reading progress: a thin chameleon-gradient bar synced to page scroll ───
function progressBar() {
    if (document.getElementById('progress-bar')) return; // article pages already have their own
    const bar = document.createElement('div');
    bar.className = 'mx-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.append(bar);
    animate(bar, {
        scaleX: [0, 1],
        ease: 'linear',
        duration: 1000,
        autoplay: onScroll({ target: document.body, enter: 'top top', leave: 'bottom bottom', sync: 0.25 })
    });
}

// ─── 2. Section kickers ("01 About"): the label decodes itself once it scrolls into view ───
function kickers() {
    document.querySelectorAll('.hp-kicker').forEach(kicker => {
        const parts = kicker.querySelectorAll('b, span');
        if (!parts.length) return;
        const play = () => parts.forEach((el, i) => animate(el, {
            innerHTML: scrambleText({ chars: i === 0 ? 'numbers' : 'A-Z', from: 'left', duration: i === 0 ? 500 : 800, delay: i * 120 })
        }));
        whenSeen(kicker, play);
    });
}

// ─── 2b. Entity tags (PERSON, ENTITY, ORG…): decode in, one after another, like the kickers.
// The CSS label is a ::before, which cannot be scrambled, so it is swapped for a real span.
function entityTags() {
    const ents = [...document.querySelectorAll('.ent[data-type]')];
    if (!ents.length) return;
    document.documentElement.classList.add('mx-ents');
    const tags = ents.map(ent => {
        const tag = document.createElement('span');
        tag.className = 'ent-tag';
        tag.setAttribute('aria-hidden', 'true');
        tag.textContent = ent.dataset.type;
        ent.prepend(tag);
        return tag;
    });
    // scrambleText owns its timing, so duration/delay go inside it as well as on the fade
    const decode = (list, start) => list.forEach((tag, i) => {
        const delay = start + i * 160;
        animate(tag, {
            opacity: { to: [0, 1], duration: 300, delay },
            innerHTML: scrambleText({ chars: 'A-Z', from: 'left', duration: 700, delay })
        });
    });
    // Hero tags play on page load, right after the highlight sweep starts; the rest when they scroll in
    const hero = tags.filter(t => t.closest('.hp-hero'));
    hero.forEach(t => { t.style.opacity = 0; });
    decode(hero, 1100);
    const groups = new Map();
    tags.filter(t => !hero.includes(t)).forEach(t => {
        const box = t.closest('[data-reveal], p, li, div') || t.parentElement;
        if (!groups.has(box)) groups.set(box, []);
        groups.get(box).push(t);
    });
    groups.forEach((list, box) => {
        list.forEach(t => { t.style.opacity = 0; });
        whenSeen(box, () => decode(list, 300));
    });
}

// ─── 3. Magnetic buttons: they lean toward the cursor and spring back when it leaves ───
function magneticButtons() {
    document.querySelectorAll('.sv-btn-primary, .sv-btn-secondary, .btn, .social-btn-footer, .share-btn').forEach(btn => {
        const pos = { x: 0, y: 0 };
        const render = () => {
            btn.style.setProperty('--mx', pos.x.toFixed(2) + 'px');
            btn.style.setProperty('--my', pos.y.toFixed(2) + 'px');
        };
        const go = (x, y, leaving) => animate(pos, {
            x, y,
            duration: leaving ? 900 : 350,
            ease: leaving ? 'outElastic(1, .4)' : 'out(3)',
            onUpdate: render
        });
        btn.classList.add('mx-magnet');
        btn.addEventListener('pointermove', e => {
            const r = btn.getBoundingClientRect();
            const dx = e.clientX - (r.left + r.width / 2);
            const dy = e.clientY - (r.top + r.height / 2);
            go(utils.clamp(dx * 0.25, -10, 10), utils.clamp(dy * 0.35, -7, 7));
        });
        btn.addEventListener('pointerleave', () => go(0, 0, true));
    });
}

// ─── 4. Hero knowledge graph: depth parallax on the portrait, labels and nodes; the edges re-draw live ───
function heroGraph() {
    const graph = document.querySelector('.hp-hero .hp-graph');
    if (!graph) return;
    const hero = graph.closest('.hp-hero');
    const portrait = graph.querySelector('.hp-portrait');
    const preds = [...graph.querySelectorAll('.hp-pred')];
    const nodes = [...graph.querySelectorAll('.hp-node')];
    const edges = [...graph.querySelectorAll('.edge')];
    // Original endpoints of each edge: [portraitX, portraitY, nodeX, nodeY] in viewBox units
    const ends = edges.map(p => (p.getAttribute('d').match(/-?\d+(\.\d+)?/g) || []).map(Number));
    const depth = { portrait: 0.35, pred: 0.65, node: 1 };
    const MAX = 16; // px of travel at depth 1
    const pos = { x: 0, y: 0 };

    const shift = (el, d) => {
        el.style.setProperty('--px', (pos.x * d).toFixed(2) + 'px');
        el.style.setProperty('--py', (pos.y * d).toFixed(2) + 'px');
    };
    const render = () => {
        if (portrait) shift(portrait, depth.portrait);
        preds.forEach(el => shift(el, depth.pred));
        nodes.forEach(el => shift(el, depth.node));
        // Keep every edge attached: its start rides with the portrait, its end with its node
        const unit = 480 / (graph.clientWidth || 480);
        edges.forEach((p, i) => {
            const e = ends[i];
            if (!e || e.length < 4) return;
            const sx = e[0] + pos.x * depth.portrait * unit, sy = e[1] + pos.y * depth.portrait * unit;
            const nx = e[2] + pos.x * depth.node * unit, ny = e[3] + pos.y * depth.node * unit;
            p.setAttribute('d', `M${sx.toFixed(1)} ${sy.toFixed(1)} ${nx.toFixed(1)} ${ny.toFixed(1)}`);
        });
    };
    [portrait, ...preds, ...nodes].forEach(el => el && el.classList.add('mx-depth'));

    hero.addEventListener('pointermove', e => {
        const r = hero.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        animate(pos, { x: nx * 2 * MAX, y: ny * 2 * MAX, duration: 900, ease: 'out(4)', onUpdate: render });
    });
    hero.addEventListener('pointerleave', () => {
        animate(pos, { x: 0, y: 0, duration: 1400, ease: 'outElastic(1, .5)', onUpdate: render });
    });
}

// ─── 5. Cards tilt toward the cursor in 3D and settle back with a soft spring ───
function tiltCards() {
    document.querySelectorAll('.sv2-card').forEach(card => {
        const t = { x: 0, y: 0 };
        const render = () => {
            const angle = Math.hypot(t.x, t.y);
            card.style.setProperty('--tilt', angle < 0.01 ? '0 0 1 0deg' : `${(-t.y).toFixed(3)} ${t.x.toFixed(3)} 0 ${angle.toFixed(2)}deg`);
        };
        card.classList.add('mx-tilt');
        if (card.parentElement) card.parentElement.classList.add('mx-tilt-stage');
        card.addEventListener('pointermove', e => {
            const r = card.getBoundingClientRect();
            const x = ((e.clientX - r.left) / r.width - 0.5) * 8;
            const y = ((e.clientY - r.top) / r.height - 0.5) * 8;
            animate(t, { x, y, duration: 500, ease: 'out(3)', onUpdate: render });
        });
        card.addEventListener('pointerleave', () => {
            animate(t, { x: 0, y: 0, duration: 1100, ease: 'outElastic(1, .45)', onUpdate: render });
        });
    });
}

// ─── 6. Logo: the letters ripple on load and on hover, and the z does a springy flip ───
function logoWave() {
    document.querySelectorAll('.logo-word').forEach(word => {
        const chars = [];
        [...word.childNodes].forEach(node => {
            if (node.nodeType === 3) {
                const frag = document.createDocumentFragment();
                [...node.textContent].forEach(ch => {
                    const s = document.createElement('span');
                    s.className = 'mx-ch';
                    s.textContent = ch;
                    frag.append(s);
                    chars.push(s);
                });
                node.replaceWith(frag);
            } else if (node.classList && node.classList.contains('logo-z')) {
                node.classList.add('mx-ch');
                chars.push(node);
            }
        });
        const z = word.querySelector('.logo-z');
        const wave = () => {
            animate(chars, { translateY: [0, -6, 0], duration: 650, delay: stagger(55), ease: 'inOut(3)' });
            if (z) animate(z, { rotate: [0, 360], duration: 1100, ease: 'outElastic(1, .55)' });
        };
        if (!word.closest('footer')) setTimeout(wave, 450);
        const link = word.closest('a') || word;
        let busy = false;
        link.addEventListener('pointerenter', () => {
            if (busy) return;
            busy = true;
            wave();
            setTimeout(() => { busy = false; }, 1100);
        });
    });
}

// ─── 7. Chips and filters pop in on a spring the first time they are seen ───
function chipsPop() {
    const groups = new Map();
    document.querySelectorAll('.ts-chip, .sv2-chip, .hp-filter, .sv2-num, .ic-icon').forEach(el => {
        const box = el.closest('section, .sv2-steps, .hp-filters, .ts-grid, .sv2-grid') || el.parentElement;
        if (!groups.has(box)) groups.set(box, []);
        groups.get(box).push(el);
    });
    groups.forEach((list, box) => {
        utils.set(list, { scale: 0 });
        // Inline transforms are wiped afterwards so the CSS hover transforms keep working
        whenSeen(box, () => animate(list, { scale: [0, 1], rotate: [-25, 0], duration: 900, delay: stagger(70, { start: 150 }), ease: 'outElastic(1, .6)', onComplete: () => list.forEach(el => el.style.removeProperty('transform')) }));
    });
}

// ─── 8. Footer social icons do a Mexican wave when the footer arrives ───
function footerWave() {
    const row = document.querySelector('.social-links-footer');
    if (!row) return;
    const icons = [...row.querySelectorAll('.social-btn-footer .icon')];
    if (!icons.length) return;
    whenSeen(row, () => animate(icons, { translateY: [0, -10, 0], rotate: [0, -12, 0], duration: 700, delay: stagger(80), ease: 'inOut(2)', onComplete: () => icons.forEach(el => el.style.removeProperty('transform')) }));
}

// ─── 9. Back to top: a round button whose ring fills with scroll progress ───
function backToTop() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mx-top';
    btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="mx-top-track" cx="24" cy="24" r="21"/><circle class="mx-top-ring" cx="24" cy="24" r="21" pathLength="1"/><path class="mx-top-arrow" d="M24 31V17m-6 6 6-6 6 6"/></svg>';
    document.body.append(btn);
    const ring = btn.querySelector('.mx-top-ring');
    let shown = false;
    const update = () => {
        const max = document.documentElement.scrollHeight - innerHeight;
        const p = max > 0 ? scrollY / max : 0;
        ring.style.strokeDashoffset = (1 - p).toFixed(4);
        const want = scrollY > 700;
        if (want !== shown) {
            shown = want;
            btn.classList.toggle('is-on', want);
            animate(btn, want
                ? { scale: [0, 1], opacity: [0, 1], duration: 700, ease: 'outElastic(1, .6)' }
                : { scale: 0, opacity: 0, duration: 250, ease: 'in(2)' });
        }
    };
    addEventListener('scroll', update, { passive: true });
    update();
    btn.addEventListener('click', () => {
        animate(btn.querySelector('.mx-top-arrow'), { translateY: [0, -14, 0], duration: 600, ease: 'inOut(3)' });
        scrollTo({ top: 0, behavior: 'smooth' });
    });
}

// ─── 10. Big numbers re-decode on hover (01, +300%, 120+...) ───
function numberScramble() {
    document.querySelectorAll('.hp-proof b, .sv2-num, .cs-metric b').forEach(el => {
        if (el.children.length) return;
        let busy = false;
        (el.closest('a, li, div, article') || el).addEventListener('pointerenter', () => {
            if (busy || el.dataset.count) return; // still counting up
            busy = true;
            animate(el, { innerHTML: scrambleText({ chars: '0-9', from: 'left', duration: 600, text: el.textContent }) });
            setTimeout(() => { busy = false; }, 700);
        });
    });
}

// ─── 12. Cursor ring: trails the pointer and swells over anything clickable ───
function cursorRing() {
    const ring = document.createElement('div');
    ring.className = 'mx-cursor';
    ring.setAttribute('aria-hidden', 'true');
    document.body.append(ring);
    const follow = createAnimatable(ring, { x: 380, y: 380, scale: 450, opacity: 250, ease: 'out(3)' });
    follow.opacity(0, 0);
    const CLICKABLE = 'a, button, [role="button"], input, textarea, select, label, .hp-node';
    let over = false;
    addEventListener('pointermove', e => {
        follow.x(e.clientX);
        follow.y(e.clientY);
        follow.opacity(1);
        const hit = !!e.target.closest(CLICKABLE);
        if (hit !== over) {
            over = hit;
            follow.scale(hit ? 1.9 : 1);
            ring.classList.toggle('is-hover', hit);
        }
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => follow.opacity(0));
    addEventListener('pointerdown', () => animate(ring, { scale: [0.7, over ? 1.9 : 1], duration: 450, ease: 'outElastic(1, .5)' }));
}

// ─── 13. Click burst: a spray of brand-coloured confetti from every button press ───
function clickBurst() {
    const COLORS = ['#FF9A4D', '#FF7AA8', '#B79CFF', '#5ED6C9', '#FFD23F'];
    document.addEventListener('pointerdown', e => {
        if (!e.target.closest('.sv-btn-primary, .sv-btn-secondary, .btn, .hp-filter, .faq-tab-btn, .social-btn-footer, .mx-top, button[type="submit"]')) return;
        const dots = [];
        for (let i = 0; i < 12; i++) {
            const d = document.createElement('span');
            d.className = 'mx-spark';
            d.style.left = e.clientX + 'px';
            d.style.top = e.clientY + 'px';
            d.style.background = COLORS[i % COLORS.length];
            document.body.append(d);
            dots.push(d);
        }
        animate(dots, {
            x: () => utils.random(-70, 70),
            y: () => utils.random(-80, 40),
            scale: [{ to: () => utils.random(8, 14) / 10, duration: 150 }, { to: 0, duration: 550 }],
            rotate: () => utils.random(-180, 180),
            ease: 'out(3)',
            onComplete: () => dots.forEach(d => d.remove())
        });
    });
}

// ─── 14. "real growth" chart: bars spring up one by one, then the trend arrow is drawn across them with
// its arrowhead riding the tip of the line (following the curve and turning with it); at the top the
// head gives a small kick with a spark burst, the chart breathes for a beat, then resets and replays ───
function growthChart() {
    const box = document.querySelector('.hp-grow');
    const svgEl = box && box.querySelector('svg');
    if (!svgEl) return;
    box.classList.add('mx-grow');
    const NS = 'http://www.w3.org/2000/svg';
    const bars = [...svgEl.querySelectorAll('.gb')];
    const line = svgEl.querySelector('.ga');
    const halo = svgEl.querySelector('.ga-bg');
    const oldHead = svgEl.querySelector('.gh');
    line.removeAttribute('pathLength');

    // The arrowhead becomes a chevron whose tip sits at (0,0), so it can ride the path and rotate about its tip
    const head = document.createElementNS(NS, 'g');
    head.setAttribute('class', 'mx-head');
    head.innerHTML = '<path class="mx-head-line" d="M-7 -6.5 L0 0 L-7 6.5"/>';
    if (oldHead) oldHead.replaceWith(head); else svgEl.append(head);

    const [drawLine, drawHalo] = svgUtils.createDrawable([line, halo]);
    // anime draws via SVG attributes; the stylesheet's stroke-dasharray outranks attributes, so mirror them inline
    const sync = () => [line, halo].forEach(el => {
        el.style.strokeDasharray = el.getAttribute('stroke-dasharray') || '';
        el.style.strokeDashoffset = el.getAttribute('stroke-dashoffset') || '';
    });

    // Spark dots that burst from the arrow tip
    const colors = ['#FFD301', '#00B9FC', '#FF7AA8', '#246BCF', '#FFD301', '#FF9A4D'];
    const sparks = colors.map(fill => {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('class', 'gs');
        c.setAttribute('cx', 63); c.setAttribute('cy', 3); c.setAttribute('r', 1.8);
        c.setAttribute('fill', fill);
        svgEl.append(c);
        return c;
    });
    const angles = sparks.map((_, i) => -110 + i * 30);

    const { translateX, translateY, rotate } = svgUtils.createMotionPath(line);
    const DRAW = 800, DRAW_EASE = 'inOut(2)';

    utils.set(bars, { scaleY: 0.12 });
    utils.set(sparks, { opacity: 0, scale: 0 });
    utils.set([drawLine, drawHalo], { draw: '0 0' });
    utils.set([line, halo, head], { opacity: 0 });
    sync();

    const tl = createTimeline({ autoplay: false, loop: true, loopDelay: 250, onUpdate: sync });
    tl.add(bars, { scaleY: [0.12, 1], duration: 900, delay: stagger(150), ease: 'outElastic(1, .55)' }, 0)
      // Line and head travel together: the head is always exactly on the drawn tip
      .add([line, halo], { opacity: [0, 1], duration: 140, ease: 'linear' }, 300)
      .add(head, { opacity: [0, 1], duration: 160, ease: 'linear' }, 420) // after the head has turned onto the curve
      .add([drawHalo, drawLine], { draw: ['0 0', '0 1'], duration: DRAW, ease: DRAW_EASE }, 300)
      .add(head, { translateX, translateY, rotate, duration: DRAW, ease: DRAW_EASE }, 300)
      // Arrival: a small kick forward and a spark burst
      .add(head, { scale: [1, 1.35, 1], duration: 450, ease: 'out(3)' }, 300 + DRAW - 40)
      .add(sparks, {
          opacity: [{ to: 1, duration: 60 }, { to: 0, duration: 450, delay: 150 }],
          scale: [{ to: 1, duration: 120 }, { to: 0.2, duration: 540 }],
          translateX: (el, i) => [0, Math.cos(angles[i] * Math.PI / 180) * utils.random(9, 14)],
          translateY: (el, i) => [0, Math.sin(angles[i] * Math.PI / 180) * utils.random(9, 14)],
          ease: 'out(3)'
      }, 300 + DRAW - 20)
      // Breathe while it holds
      .add(bars, { scaleY: [1, 1.06, 1], duration: 1100, delay: stagger(120), ease: 'inOut(2)' }, 1800)
      // Reset: the line retracts into the head, then everything fades and the bars sink
      .add([drawHalo, drawLine], { draw: ['0 1', '1 1'], duration: 450, ease: 'in(2)' }, 3200)
      .add([line, halo, head], { opacity: 0, duration: 250, ease: 'linear' }, 3500)
      .add(bars, { scaleY: [1, 0.12], duration: 500, delay: stagger(90), ease: 'in(3)' }, 3400);

    // Start after the H1 has risen in, and only run while the hero is on screen
    let visible = true;
    let started = false;
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (!started) return;
        visible ? tl.play() : tl.pause();
    }).observe(box);
    setTimeout(() => { started = true; if (visible) tl.play(); }, 1300);
}

// ─── 15. Hero credential badge: the gold seal stamps on with a spring and the tick draws itself ───
function credBadge() {
    const badge = document.querySelector('.hp-cred');
    if (!badge) return;
    const seal = badge.querySelector('.hp-cred-seal');
    const tick = badge.querySelector('.seal-tick');
    const kick = badge.querySelector('.hp-cred-kicker svg');
    if (seal) animate(seal, { scale: [0, 1.25, 1], rotate: [-120, 0], opacity: [0, 1], duration: 900, delay: 1350, ease: 'out(3)' });
    if (tick) {
        const [d] = svgUtils.createDrawable(tick);
        utils.set(d, { draw: '0 0' });
        animate(d, { draw: ['0 0', '0 1'], duration: 450, delay: 1900, ease: 'out(2)' });
    }
    if (kick) animate(kick, { scale: [0, 1], duration: 600, delay: 1500, ease: 'outElastic(1, .5)' });
}

// ─── 16. §02 knowledge graph: a living network. Nodes drift, links stretch with them, data packets flow
// along every link, and a spotlight tours the relations one by one (ambient only, no interaction) ───
function netGraph() {
    const svgEl = document.querySelector('.hp-things.is-net');
    if (!svgEl) return;
    const NS = 'http://www.w3.org/2000/svg';
    const key = (x, y) => `${Math.round(x)},${Math.round(y)}`;

    // Nodes: anchored at their main circle
    const nodes = [...svgEl.querySelectorAll('g.node')].map((g, i) => {
        const dot = [...g.querySelectorAll('circle')].pop();
        const x = +dot.getAttribute('cx'), y = +dot.getAttribute('cy');
        return {
            g, dot, x, y, r: +dot.getAttribute('r'), core: g.classList.contains('is-core'),
            phase: i * 1.7, fx: 0.55 + (i % 3) * 0.17, fy: 0.45 + (i % 4) * 0.13,
            amp: g.classList.contains('is-core') ? 1.6 : 3.4,
            ox: 0, oy: 0, drag: { x: 0, y: 0 }, edges: []
        };
    });
    const byKey = new Map(nodes.map(n => [key(n.x, n.y), n]));

    // Edges: straight links between two node centres
    const edges = [...svgEl.querySelectorAll('path.edge')].map(path => {
        const m = (path.getAttribute('d').match(/-?\d+(\.\d+)?/g) || []).map(Number);
        const a = byKey.get(key(m[0], m[1])), b = byKey.get(key(m[2], m[3]));
        if (!a || !b) return null;
        const e = { path, a, b, ring: path.classList.contains('is-ring') };
        a.edges.push(e); b.edges.push(e);
        return e;
    }).filter(Boolean);
    const spokes = edges.filter(e => !e.ring);

    // Predicate labels ride the middle of their spoke
    const preds = [...svgEl.querySelectorAll('text.pred')].map((t, i) => ({ t, e: spokes[i] }));

    // Data packets: our own, so they can follow links that move
    svgEl.querySelectorAll('circle.pulse').forEach(c => c.remove());
    const layer = document.createElementNS(NS, 'g');
    layer.setAttribute('class', 'net-packets');
    const firstNode = svgEl.querySelector('g.node');
    svgEl.insertBefore(layer, firstNode);
    const packets = [];
    edges.forEach((e, i) => {
        const count = e.ring ? 1 : 2;
        for (let k = 0; k < count; k++) {
            const c = document.createElementNS(NS, 'circle');
            c.setAttribute('class', 'net-packet' + (e.ring ? ' is-ring' : ''));
            c.setAttribute('r', e.ring ? 2 : 2.8);
            layer.append(c);
            // Spokes carry signal inward to the brand; ring links run around the network
            packets.push({ c, e, t: (i * 0.37 + k / count) % 1, speed: e.ring ? 0.16 : 0.42, inward: !e.ring && e.b.core });
        }
    });

    const pos = n => ({ x: n.x + n.ox + n.drag.x, y: n.y + n.oy + n.drag.y });

    // Focus: hovering (or tapping) a node lights it, its links and its neighbours; the rest steps back
    let focus = null;
    const setFocus = n => {
        if (focus === n) return;
        if (focus) animate(focus.dot, { r: focus.r, duration: 500, ease: 'outElastic(1, .5)' });
        focus = n;
        svgEl.classList.add('net-live');
        svgEl.classList.toggle('net-focus', !!n);
        nodes.forEach(m => m.g.classList.remove('is-hot'));
        edges.forEach(e => e.path.classList.remove('is-hot'));
        preds.forEach(p => p.t.classList.remove('is-hot'));
        if (!n) return;
        n.g.classList.add('is-hot');
        n.edges.forEach(e => {
            e.path.classList.add('is-hot');
            e.a.g.classList.add('is-hot');
            e.b.g.classList.add('is-hot');
        });
        preds.forEach(p => { if (p.e && n.edges.includes(p.e)) p.t.classList.add('is-hot'); });
        animate(n.dot, { r: n.r * 1.45, duration: 700, ease: 'outElastic(1, .45)' });
    };

    // No pointer interaction: the graph tells its own story. Every few seconds the spotlight moves to the
    // next relation (brand → Person, → Thing, → Concept…), lighting that link and speeding up its packets.
    const tour = nodes.filter(n => !n.core);
    let step = 0;
    const spotlight = () => {
        if (!running) return;
        setFocus(tour[step % tour.length]);
        step++;
        setTimeout(() => setFocus(null), 1900);
    };
    let tourTimer = null;

    // One loop draws the whole network; it only runs while the graph is on screen
    let running = false, last = 0, clock = 0;
    const frame = now => {
        if (!running) return;
        const dt = Math.min((now - (last || now)) / 1000, 0.05);
        last = now;
        clock += dt;
        nodes.forEach(n => {
            n.ox = Math.sin(clock * n.fx + n.phase) * n.amp;
            n.oy = Math.cos(clock * n.fy + n.phase * 1.3) * n.amp;
            const p = pos(n);
            n.g.setAttribute('transform', `translate(${(p.x - n.x).toFixed(2)} ${(p.y - n.y).toFixed(2)})`);
        });
        edges.forEach(e => {
            const a = pos(e.a), b = pos(e.b);
            e.path.setAttribute('d', `M${a.x.toFixed(2)} ${a.y.toFixed(2)}L${b.x.toFixed(2)} ${b.y.toFixed(2)}`);
        });
        preds.forEach(({ t, e }) => {
            if (!e) return;
            const a = pos(e.a), b = pos(e.b);
            const mx = ((a.x - e.a.x) + (b.x - e.b.x)) / 2, my = ((a.y - e.a.y) + (b.y - e.b.y)) / 2;
            t.setAttribute('transform', `translate(${mx.toFixed(2)} ${my.toFixed(2)})`);
        });
        packets.forEach(pk => {
            const hot = focus && focus.edges.includes(pk.e);
            pk.t = (pk.t + dt * pk.speed * (hot ? 2.4 : 1)) % 1;
            let a = pos(pk.e.a), b = pos(pk.e.b);
            if (pk.inward === false && !pk.e.ring && pk.e.a.core) [a, b] = [b, a];
            const tt = pk.t;
            pk.c.setAttribute('cx', (a.x + (b.x - a.x) * tt).toFixed(2));
            pk.c.setAttribute('cy', (a.y + (b.y - a.y) * tt).toFixed(2));
            // Fade in and out at the ends so packets never pop
            pk.c.style.opacity = Math.min(1, tt * 6, (1 - tt) * 6).toFixed(2);
            pk.c.classList.toggle('is-hot', !!hot);
        });
        requestAnimationFrame(frame);
    };
    new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && !running) {
            running = true; last = 0; requestAnimationFrame(frame);
            if (!tourTimer) tourTimer = setInterval(spotlight, 3000);
        } else if (!entry.isIntersecting) {
            running = false;
            clearInterval(tourTimer); tourTimer = null;
            setFocus(null);
        }
    }).observe(svgEl);

    // A gentle hint that it is interactive: the brand node gives a small bounce when the graph arrives
    whenSeen(svgEl, () => {
        const core = nodes.find(n => n.core);
        if (core) setTimeout(() => animate(core.dot, { r: [core.r, core.r * 1.35, core.r], duration: 900, ease: 'outElastic(1, .4)' }), 1800);
    });
}

// ─── 17. Hovering the credential badge floats the full certificate above it (click still opens the lightbox) ───
function credPreview() {
    const badge = document.querySelector('.hp-cred');
    const img = badge && badge.querySelector('img');
    if (!img) return;
    const card = document.createElement('div');
    card.className = 'mx-cert-preview';
    card.setAttribute('aria-hidden', 'true');
    card.innerHTML = `<img src="${img.getAttribute('src')}" alt="" decoding="async"><span class="mx-cert-cap"><b>Holistic SEO</b> · Full-Stack SEO certificate · click to enlarge</span>`;
    document.body.append(card);
    let anim = null, open = false;
    const place = () => {
        const r = badge.getBoundingClientRect();
        const w = card.offsetWidth, h = card.offsetHeight;
        const above = r.top - h - 14 > 8;
        const top = above ? r.top - h - 14 : r.bottom + 14;
        const left = Math.min(Math.max(8, r.left), innerWidth - w - 8);
        card.style.left = left + 'px';
        card.style.top = top + 'px';
        card.style.transformOrigin = `${Math.max(20, r.left + 40 - left)}px ${above ? '100%' : '0%'}`;
        return above;
    };
    const show = () => {
        if (open) return;
        open = true;
        if (anim) anim.pause();
        card.classList.add('is-on'); // must be displayed before it can be measured
        const above = place();
        anim = animate(card, { opacity: [0, 1], scale: [0.86, 1], translateY: [above ? 14 : -14, 0], rotate: [-2, 0], duration: 550, ease: 'outElastic(1, .7)' });
    };
    const hide = () => {
        if (!open) return;
        open = false;
        if (anim) anim.pause();
        anim = animate(card, { opacity: 0, scale: 0.92, translateY: 8, duration: 200, ease: 'in(2)', onComplete: () => card.classList.remove('is-on') });
    };
    badge.addEventListener('pointerenter', show);
    badge.addEventListener('pointerleave', hide);
    badge.addEventListener('click', hide);
    addEventListener('scroll', () => { if (open) place(); }, { passive: true });
}

// ─── 18. Card hovers, a different personality per card family ───
//   services     → 3D tilt (tiltCards) + a soft spotlight that follows the cursor
//   testimonials → picked up like a note: a small random turn, the quote mark springs, the avatar hops
//   resources    → the cover image pans against the cursor inside its frame, an arrow chip slides in
//   list rows    → the row glides right, its thumbnail turns and a colour bar grows on the left
//   case studies → the chart in the shot redraws and every metric re-counts
//   certificates → holographic foil that follows the cursor across the card
//   article cards→ the emoji icon wobbles and the card lifts
function cardHovers() {
    const track = (el, fn) => {
        el.addEventListener('pointermove', e => {
            const r = el.getBoundingClientRect();
            fn((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, e);
        });
    };

    // Services: spotlight
    document.querySelectorAll('.sv2-card').forEach(card => {
        card.classList.add('mx-spot');
        track(card, (x, y) => { card.style.setProperty('--sx', (x * 100).toFixed(1) + '%'); card.style.setProperty('--sy', (y * 100).toFixed(1) + '%'); });
    });

    // Testimonials (grid only; the homepage deck has its own shuffle)
    document.querySelectorAll('.ts-card').forEach(card => {
        if (card.closest('.ts-deck')) return;
        card.classList.add('mx-note');
        const chip = card.querySelector('.ts-chip');
        const avatar = card.querySelector('.ts-avatar');
        card.addEventListener('pointerenter', () => {
            card.style.setProperty('--turn', (utils.random(-18, 18) / 10) + 'deg');
            if (chip) animate(chip, { rotate: [0, -14, 8, 0], scale: [1, 1.18, 1], duration: 800, ease: 'out(3)' });
            if (avatar) animate(avatar, { translateY: [0, -7, 0], duration: 600, ease: 'out(2)' });
        });
    });

    // Resources cards and the homepage feature: image pans inside its frame + arrow chip
    document.querySelectorAll('.hp-card, .hp-feature').forEach(card => {
        const img = card.querySelector('.hp-card-img img, .hp-feature-img img');
        const link = card.querySelector('h3 a');
        if (!img) return;
        card.classList.add('mx-pan');
        const chip = document.createElement('span');
        chip.className = 'mx-chip-arrow';
        chip.setAttribute('aria-hidden', 'true');
        chip.innerHTML = '<svg viewBox="0 0 16 16"><path d="M5 11 11 5M6 5h5v5"/></svg>';
        (img.parentElement || card).append(chip);
        const pan = { x: 0, y: 0 };
        const render = () => img.style.setProperty('--pan', `${pan.x.toFixed(2)}% ${pan.y.toFixed(2)}%`);
        track(card, (x, y) => animate(pan, { x: (0.5 - x) * 6, y: (0.5 - y) * 6, duration: 500, ease: 'out(3)', onUpdate: render }));
        card.addEventListener('pointerleave', () => animate(pan, { x: 0, y: 0, duration: 700, ease: 'out(3)', onUpdate: render }));
        if (link) card.addEventListener('click', e => { if (!e.target.closest('a')) link.click(); });
    });

    // Homepage resource rows
    document.querySelectorAll('.hp-item').forEach(row => row.classList.add('mx-row'));

    // Case studies: redraw the chart line and re-count the metrics
    document.querySelectorAll('.cs-card').forEach(card => {
        card.classList.add('mx-case');
        const line = card.querySelector('.cs-shot svg path:last-of-type');
        const nums = [...card.querySelectorAll('.cs-metric b')].filter(b => !b.children.length);
        let drawable = null;
        if (line) [drawable] = svgUtils.createDrawable(line);
        let busy = false;
        card.addEventListener('pointerenter', () => {
            if (busy) return;
            busy = true;
            setTimeout(() => { busy = false; }, 1200);
            if (drawable) animate(drawable, { draw: ['0 0', '0 1'], duration: 900, ease: 'inOut(3)' });
            nums.forEach((b, i) => {
                if (b.dataset.count) return;
                animate(b, { innerHTML: scrambleText({ chars: '0-9', duration: 700, delay: i * 120, text: b.textContent }) });
            });
        });
    });

    // Certificates: holographic foil
    document.querySelectorAll('.hp-cert').forEach(card => {
        card.classList.add('mx-foil');
        track(card, (x, y) => {
            card.style.setProperty('--fx', (x * 100).toFixed(1) + '%');
            card.style.setProperty('--fy', (y * 100).toFixed(1) + '%');
            card.style.setProperty('--fa', (x * 120 + 60).toFixed(0) + 'deg');
        });
    });

    // Article info cards: the icon wobbles
    document.querySelectorAll('.info-card, .dark-card').forEach(card => {
        card.classList.add('mx-lift');
        const icon = card.querySelector('.ic-icon');
        if (!icon) return;
        card.addEventListener('pointerenter', () => animate(icon, { rotate: [0, -16, 12, -6, 0], scale: [1, 1.2, 1], duration: 900, ease: 'out(2)' }));
    });
}
