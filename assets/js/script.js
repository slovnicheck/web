document.addEventListener('DOMContentLoaded', () => {
    const BASE = (window.SITE_BASE || '/').replace(/\/$/, '');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const SLOVNIK = window.SLOVNIK || null;
    let animFrame = null;

    // ==========================================
    // 0. POMOCNÉ FUNKCE
    // ==========================================
    const escapeHtml = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    // Hledání bez ohledu na diakritiku a velikost písmen ("clanek" najde "článek")
    const normalize = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

    let toastTimer;
    function toast(msg) {
        let el = document.querySelector('.toast');
        if (!el) {
            el = document.createElement('div');
            el.className = 'toast';
            el.setAttribute('role', 'status');
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
    }

    async function shareOrCopy(url, title) {
        if (navigator.share && window.matchMedia('(hover: none)').matches) {
            try { await navigator.share({ title, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
        }
        try {
            await navigator.clipboard.writeText(url);
            toast('Odkaz zkopírován 📋');
        } catch (e) {
            window.prompt('Zkopírujte odkaz:', url);
        }
    }

    // ==========================================
    // 1. ZÁKLADNÍ UI (Menu, tmavý režim, sdílení)
    // ==========================================
    const menuToggle = document.querySelector('.menu-toggle');
    const navOverlay = document.querySelector('.nav-overlay');
    if (menuToggle && navOverlay) {
        menuToggle.addEventListener('click', () => {
            const open = navOverlay.classList.toggle('active');
            menuToggle.classList.toggle('is-active', open);
            menuToggle.setAttribute('aria-expanded', open);
        });
    }

    const themeToggleBtn = document.getElementById('theme-toggle');
    const body = document.body;
    const isDarkNow = () => body.classList.contains('dark-mode') ||
        (!body.classList.contains('light-mode') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const updateIcon = () => { if (themeToggleBtn) themeToggleBtn.textContent = isDarkNow() ? '☀️' : '🌙'; };
    updateIcon();
    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            const dark = !isDarkNow();
            body.classList.toggle('dark-mode', dark);
            body.classList.toggle('light-mode', !dark);
            try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) {}
            updateIcon();
        });
    }

    document.querySelectorAll('.share-btn').forEach(btn => {
        btn.addEventListener('click', () => shareOrCopy(location.href.split('#')[0], btn.dataset.title || document.title));
    });

    // ==========================================
    // 2. HLEDÁNÍ PŘES CELÝ WEB
    // ==========================================
    const searchOverlay = document.getElementById('search-overlay');
    const searchInput = document.getElementById('site-search-input');
    const searchResults = document.getElementById('site-search-results');
    let searchIndex = null;
    let selectedIdx = -1;

    async function loadIndex() {
        if (searchIndex) return searchIndex;
        try {
            const res = await fetch(BASE + '/search.json');
            const data = await res.json();
            searchIndex = data.map(it => ({ ...it, nt: normalize(it.t), nd: normalize(it.d), nx: normalize(it.x || '') }));
        } catch (e) {
            searchIndex = [];
        }
        return searchIndex;
    }

    function openSearch() {
        if (!searchOverlay) return;
        searchOverlay.hidden = false;
        body.classList.add('no-scroll');
        searchInput.value = '';
        searchResults.innerHTML = '';
        setTimeout(() => searchInput.focus(), 30);
        loadIndex();
    }
    function closeSearch() {
        if (!searchOverlay || searchOverlay.hidden) return;
        searchOverlay.hidden = true;
        body.classList.remove('no-scroll');
    }

    function highlight(text, q) {
        const nt = normalize(text);
        const i = nt.indexOf(q);
        if (i < 0 || !q) return escapeHtml(text);
        return escapeHtml(text.slice(0, i)) + '<mark>' + escapeHtml(text.slice(i, i + q.length)) + '</mark>' + escapeHtml(text.slice(i + q.length));
    }

    async function runSearch() {
        const q = normalize(searchInput.value.trim());
        const idx = await loadIndex();
        selectedIdx = -1;
        if (q.length < 2) { searchResults.innerHTML = ''; return; }
        const scored = [];
        idx.forEach(it => {
            let score = 0;
            if (it.nt === q) score = 100;
            else if (it.nt.startsWith(q)) score = 60;
            else if (it.nt.includes(q)) score = 40;
            else if (it.nd.includes(q)) score = 20;
            else if (it.nx.includes(q)) score = 10;
            if (score) scored.push({ it, score });
        });
        scored.sort((a, b) => b.score - a.score || a.it.t.localeCompare(b.it.t, 'cs'));
        if (!scored.length) {
            searchResults.innerHTML = '<li class="res-empty">Nic jsme nenašli 😔</li>';
            return;
        }
        searchResults.innerHTML = scored.slice(0, 12).map(({ it }) =>
            `<li><a href="${it.u}"><span class="res-kind">${escapeHtml(it.k)}</span><span class="res-title">${highlight(it.t, q)}</span><span class="res-desc">${escapeHtml(it.d || '')}</span></a></li>`
        ).join('');
    }

    if (searchOverlay) {
        document.querySelectorAll('.search-toggle').forEach(b => b.addEventListener('click', openSearch));
        searchInput.addEventListener('input', runSearch);
        searchOverlay.addEventListener('click', (e) => { if (e.target === searchOverlay) closeSearch(); });
        searchResults.addEventListener('click', (e) => { if (e.target.closest('a')) closeSearch(); });
        searchInput.addEventListener('keydown', (e) => {
            const links = [...searchResults.querySelectorAll('a')];
            if (!links.length) return;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                selectedIdx = (selectedIdx + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
                links.forEach((l, i) => l.classList.toggle('selected', i === selectedIdx));
                links[selectedIdx].scrollIntoView({ block: 'nearest' });
            } else if (e.key === 'Enter') {
                e.preventDefault();
                (links[selectedIdx] || links[0]).click();
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeSearch();
            const typing = /input|textarea|select/i.test(document.activeElement.tagName);
            if (e.key === '/' && !typing) { e.preventDefault(); openSearch(); }
        });
    }

    // ==========================================
    // 3. SLOVNÍČEK
    // ==========================================
    const contentArea = document.getElementById('contentArea');
    if (contentArea && SLOVNIK) initDictionaryApp();

    // ==========================================
    // 4. ÚVODNÍ STRÁNKA – slovo dne, kartička, náhodné pojmy
    // ==========================================
    const termUrl = (t) => `${BASE}/slovnicek.html#${t.id}`;
    const allTerms = SLOVNIK ? SLOVNIK.terms : [];

    const wodTitle = document.getElementById('word-of-day-title');
    if (wodTitle && allTerms.length) {
        // Stejné slovo po celý den
        const d = new Date();
        const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
        const t = allTerms[seed % allTerms.length];
        wodTitle.textContent = t.title;
        document.getElementById('word-of-day-desc').textContent = t.desc;
        const link = document.getElementById('word-of-day-link');
        if (link) link.href = termUrl(t);
    }

    const flipCard = document.getElementById('flashcard');
    if (flipCard && allTerms.length) {
        const front = document.getElementById('flashcard-front-word');
        const backTitle = document.getElementById('flashcard-back-title');
        const backDesc = document.getElementById('flashcard-back-desc');
        const loadRandomTerm = () => {
            const t = allTerms[Math.floor(Math.random() * allTerms.length)];
            front.textContent = t.title;
            backTitle.textContent = t.title;
            backDesc.textContent = t.desc;
        };
        loadRandomTerm();
        const flip = () => {
            flipCard.classList.toggle('flipped');
            if (!flipCard.classList.contains('flipped')) setTimeout(loadRandomTerm, 200);
        };
        flipCard.addEventListener('click', flip);
        flipCard.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
    }

    const randomTermsGrid = document.getElementById('random-terms-grid');
    if (randomTermsGrid && allTerms.length >= 4) {
        const selected = [...allTerms].sort(() => 0.5 - Math.random()).slice(0, 4);
        randomTermsGrid.innerHTML = selected.map(t => {
            const shortDesc = t.desc.length > 55 ? t.desc.substring(0, 55) + '…' : t.desc;
            return `<a href="${termUrl(t)}" class="mini-card scroll-card"><strong>${escapeHtml(t.title)}</strong><span>${escapeHtml(shortDesc)}</span></a>`;
        }).join('');
    }

    // ==========================================
    // 5. BLOG – hledání a řazení (karty vykresluje Jekyll)
    // ==========================================
    const blogGrid = document.getElementById('blog-grid');
    if (blogGrid) {
        const cards = [...blogGrid.querySelectorAll('.blog-item')];
        cards.forEach(c => { c.dataset.norm = normalize(c.dataset.search); });
        const search = document.getElementById('blogSearch');
        const sortBtn = document.getElementById('blogSortBtn');
        const empty = document.getElementById('blogEmpty');
        let sortDesc = true;

        const apply = () => {
            const q = normalize(search ? search.value.trim() : '');
            let visible = 0;
            cards.forEach(c => {
                const show = !q || c.dataset.norm.includes(q);
                c.hidden = !show;
                if (show) visible++;
            });
            cards.sort((a, b) => sortDesc ? b.dataset.date - a.dataset.date : a.dataset.date - b.dataset.date)
                 .forEach(c => blogGrid.appendChild(c));
            if (empty) empty.hidden = visible > 0;
            scheduleAnimation();
        };
        if (search) search.addEventListener('input', apply);
        if (sortBtn) sortBtn.addEventListener('click', () => {
            sortDesc = !sortDesc;
            sortBtn.textContent = sortDesc ? '⬇️ Nejnovější' : '⬆️ Nejstarší';
            apply();
        });
    }

    // ==========================================
    // 6. KONTAKTNÍ FORMULÁŘ (Formspree)
    // ==========================================
    const form = document.getElementById('contact-form');
    if (form) {
        const status = form.querySelector('.form-status');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const setStatus = (msg, cls) => { status.textContent = msg; status.className = 'form-status ' + cls; };
            if (form.dataset.configured !== '1') {
                // Formulář ještě není napojený – otevřeme e-mail s předvyplněnou zprávou
                const fd = new FormData(form);
                const bodyText = `${fd.get('message')}\n\n${fd.get('name')} (${fd.get('email')})`;
                location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent('Zpráva z webu')}&body=${encodeURIComponent(bodyText)}`;
                return;
            }
            const btn = form.querySelector('button[type="submit"]');
            btn.disabled = true;
            setStatus('Odesílám…', '');
            try {
                const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
                if (!res.ok) throw new Error();
                form.reset();
                setStatus('Děkujeme! Zpráva dorazila, ozveme se. 💜', 'ok');
            } catch (err) {
                setStatus(`Odeslání se nepovedlo. Napište nám prosím na ${form.dataset.email}.`, 'err');
            } finally {
                btn.disabled = false;
            }
        });
    }

    // ==========================================
    // 7. TÝMOVÝ KARUSEL (O nás)
    // ==========================================
    initTeamCarousel();

    // ==========================================
    // 8. ANIMACE KARET
    // ==========================================
    window.addEventListener('scroll', scheduleAnimation, { passive: true });
    window.addEventListener('resize', scheduleAnimation);
    document.addEventListener('mouseover', (e) => { if (e.target.closest('.scroll-card')) scheduleAnimation(); });
    document.addEventListener('mouseout', (e) => { if (e.target.closest('.scroll-card')) scheduleAnimation(); });
    scheduleAnimation();


    // ==========================================
    // DEFINICE FUNKCÍ
    // ==========================================

    function initDictionaryApp() {
        const alphabetContainer = document.getElementById('alphabetContainer');
        const searchInput = document.getElementById('searchInput');
        const modeBtns = document.querySelectorAll('.mode-btn');
        const resetBtn = document.getElementById('resetFilters');
        const modeHighlight = document.querySelector('.mode-highlight');
        const resultCount = document.getElementById('resultCount');

        let currentMode = 'terms';
        let currentSearch = '';
        let activeLetter = null;

        const plural = (n) => n === 1 ? 'pojem' : (n >= 2 && n <= 4 ? 'pojmy' : 'pojmů');

        // Odkaz z jiné stránky: ?q=hledání nebo #id-pojmu / #fauly
        const queryParam = new URLSearchParams(location.search).get('q');
        if (queryParam) {
            currentSearch = normalize(queryParam);
            searchInput.value = queryParam;
        }
        const hash = decodeURIComponent(location.hash.slice(1));
        if (hash === 'fauly' || SLOVNIK.fallacies.some(t => t.id === hash)) currentMode = 'fallacies';

        setMode(currentMode, false);
        renderAlphabet();
        renderContent();
        if (hash && hash !== 'fauly') focusTerm(hash);

        window.addEventListener('hashchange', () => {
            const h = decodeURIComponent(location.hash.slice(1));
            const mode = (h === 'fauly' || SLOVNIK.fallacies.some(t => t.id === h)) ? 'fallacies' : (SLOVNIK.terms.some(t => t.id === h) ? 'terms' : currentMode);
            if (mode !== currentMode) { setMode(mode, true); }
            activeLetter = null; currentSearch = ''; searchInput.value = '';
            renderAlphabet(); renderContent();
            focusTerm(h);
        });

        function focusTerm(id) {
            const el = document.getElementById(id);
            if (!el || !el.classList.contains('term-blob')) return;
            el.classList.add('highlight');
            setTimeout(() => el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }), 80);
            setTimeout(() => el.classList.remove('highlight'), 4000);
        }

        function getGroupLetter(title) {
            if (!title) return '#';
            if (title.toLowerCase().startsWith('ch')) return 'CH';
            return title.charAt(0).toUpperCase();
        }

        function setMode(mode, reset) {
            currentMode = mode;
            modeBtns.forEach(b => {
                const on = b.dataset.mode === mode;
                b.classList.toggle('active', on);
                b.setAttribute('aria-selected', on);
            });
            if (modeHighlight) modeHighlight.style.transform = mode === 'terms' ? 'translateX(0%)' : 'translateX(100%)';
            if (reset) {
                activeLetter = null;
                currentSearch = '';
                searchInput.value = '';
            }
        }

        modeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                setMode(btn.dataset.mode, true);
                history.replaceState(null, '', location.pathname + (currentMode === 'fallacies' ? '#fauly' : ''));
                renderAlphabet();
                renderContent();
            });
        });

        searchInput.addEventListener('input', (e) => {
            currentSearch = normalize(e.target.value);
            activeLetter = null;
            renderAlphabet();
            renderContent();
        });

        function handleLetterClick(letter) {
            if (activeLetter === letter) {
                activeLetter = null;
            } else {
                activeLetter = letter;
                searchInput.value = '';
                currentSearch = '';
            }
            renderAlphabet();
            renderContent();
            if (activeLetter) {
                const first = document.querySelector('.letter-system');
                if (first) first.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
            }
        }

        function renderAlphabet() {
            alphabetContainer.innerHTML = '';
            const alphabet = ['A', 'B', 'C', 'Č', 'D', 'E', 'F', 'G', 'H', 'CH', 'I', 'J', 'K', 'L', 'M',
                'N', 'O', 'P', 'Q', 'R', 'Ř', 'S', 'Š', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'Ž'];
            const available = new Set(SLOVNIK[currentMode].map(i => getGroupLetter(i.title)));
            alphabet.forEach(char => {
                const btn = document.createElement('button');
                btn.className = 'letter-btn';
                btn.textContent = char;
                btn.disabled = !available.has(char);
                if (activeLetter === char) btn.classList.add('active');
                btn.addEventListener('click', () => handleLetterClick(char));
                alphabetContainer.appendChild(btn);
            });
            if (resetBtn) {
                resetBtn.style.display = (activeLetter || currentSearch) ? 'block' : 'none';
                resetBtn.onclick = () => {
                    activeLetter = null;
                    currentSearch = '';
                    searchInput.value = '';
                    renderAlphabet();
                    renderContent();
                };
            }
        }

        function renderContent() {
            contentArea.innerHTML = '';
            const data = SLOVNIK[currentMode];
            const filtered = data.filter(item => {
                const matchesSearch = !currentSearch || normalize(item.title).includes(currentSearch) || normalize(item.desc).includes(currentSearch);
                const matchesLetter = !activeLetter || getGroupLetter(item.title) === activeLetter;
                return matchesSearch && matchesLetter;
            });

            if (resultCount) resultCount.textContent = (currentSearch || activeLetter) ? `${filtered.length} ${plural(filtered.length)}` : `${data.length} ${plural(data.length)}`;

            if (!filtered.length) {
                contentArea.innerHTML = '<div class="empty-state" style="padding: 100px 20px; font-size: 1.2rem;">Pro tento výraz jsme nic nenašli 😔</div>';
                return;
            }

            const grouped = {};
            filtered.forEach(item => {
                const g = getGroupLetter(item.title);
                (grouped[g] = grouped[g] || []).push(item);
            });

            Object.keys(grouped).sort((a, b) => a.localeCompare(b, 'cs')).forEach(groupKey => {
                const system = document.createElement('div');
                system.className = 'letter-system' + (activeLetter ? ' focused' : '');

                const sun = document.createElement('div');
                sun.className = 'letter-sun';
                sun.setAttribute('aria-hidden', 'true');
                sun.textContent = groupKey;
                system.appendChild(sun);

                const orbit = document.createElement('div');
                orbit.className = 'terms-orbit';

                grouped[groupKey].sort((a, b) => a.title.localeCompare(b.title, 'cs')).forEach(term => {
                    const blob = document.createElement('div');
                    blob.className = 'term-blob scroll-card' + (currentMode === 'fallacies' ? ' fallacy' : '');
                    blob.id = term.id;
                    blob.innerHTML = `<h3>${escapeHtml(term.title)}</h3><p>${escapeHtml(term.desc)}</p>
                        <button class="term-link" type="button" title="Zkopírovat odkaz na pojem" aria-label="Zkopírovat odkaz na pojem ${escapeHtml(term.title)}">🔗</button>`;
                    blob.querySelector('.term-link').addEventListener('click', () => {
                        const url = location.origin + location.pathname + '#' + term.id;
                        history.replaceState(null, '', '#' + term.id);
                        shareOrCopy(url, term.title);
                    });
                    orbit.appendChild(blob);
                });

                system.appendChild(orbit);
                contentArea.appendChild(system);
            });

            scheduleAnimation(true);
        }
    }

    function initTeamCarousel() {
        const carousel = document.getElementById('teamCarousel');
        if (!carousel) return;
        const track = document.getElementById('carouselTrack');
        const viewport = carousel.querySelector('.carousel-viewport');
        const slides = carousel.querySelectorAll('.carousel-slide');
        const prevBtn = carousel.querySelector('.carousel-prev');
        const nextBtn = carousel.querySelector('.carousel-next');
        const dotsContainer = document.getElementById('carouselDots');
        if (!track || !slides.length || !viewport) return;

        let currentIndex = 0;
        let autoplayTimeout;
        const autoplayDelay = 5000;

        const getVisibleSlides = () => {
            const w = slides[0].offsetWidth;
            if (!w) return 1;
            return Math.min(Math.max(1, Math.round(viewport.offsetWidth / w)), slides.length);
        };
        const numPositions = () => Math.max(1, slides.length - getVisibleSlides() + 1);

        function createDots() {
            if (!dotsContainer) return;
            dotsContainer.innerHTML = '';
            for (let i = 0; i < numPositions(); i++) {
                const dot = document.createElement('button');
                dot.className = 'carousel-dot' + (i === currentIndex ? ' active' : '');
                dot.setAttribute('aria-label', `Pozice ${i + 1}`);
                dot.addEventListener('click', () => goTo(i));
                dotsContainer.appendChild(dot);
            }
        }
        function update() {
            // posun přesně o šířku slidu + mezeru (dřív natvrdo 34,2 %)
            const gap = parseFloat(getComputedStyle(track).gap) || 0;
            track.style.transform = `translateX(${-currentIndex * (slides[0].offsetWidth + gap)}px)`;
            dotsContainer && dotsContainer.querySelectorAll('.carousel-dot').forEach((d, i) => d.classList.toggle('active', i === currentIndex));
        }
        function resetAutoplay() {
            clearTimeout(autoplayTimeout);
            if (!reduceMotion && carousel.offsetParent !== null) autoplayTimeout = setTimeout(next, autoplayDelay);
        }
        function goTo(i) { currentIndex = Math.max(0, Math.min(i, numPositions() - 1)); update(); resetAutoplay(); }
        function next() { currentIndex = (currentIndex + 1) % numPositions(); update(); resetAutoplay(); }
        function prev() { currentIndex = (currentIndex - 1 + numPositions()) % numPositions(); update(); resetAutoplay(); }

        nextBtn && nextBtn.addEventListener('click', next);
        prevBtn && prevBtn.addEventListener('click', prev);
        carousel.addEventListener('mouseenter', () => clearTimeout(autoplayTimeout));
        carousel.addEventListener('mouseleave', resetAutoplay);
        document.addEventListener('keydown', (e) => {
            if (carousel.offsetParent === null || /input|textarea/i.test(document.activeElement.tagName)) return;
            if (e.key === 'ArrowRight') next();
            if (e.key === 'ArrowLeft') prev();
        });
        let touchStartX = 0;
        carousel.addEventListener('touchstart', (e) => { touchStartX = e.changedTouches[0].screenX; resetAutoplay(); }, { passive: true });
        carousel.addEventListener('touchend', (e) => {
            const dx = e.changedTouches[0].screenX - touchStartX;
            if (dx < -50) next();
            if (dx > 50) prev();
        });
        window.addEventListener('resize', () => { currentIndex = Math.min(currentIndex, numPositions() - 1); createDots(); update(); });
        createDots();
        update();
        resetAutoplay();
    }

    // Plynulé "zaostření" karet ke středu obrazovky.
    // Běží jen při scrollu/hoveru a po ustálení se zastaví (dřív běželo neustále a vybíjelo baterii).
    function scheduleAnimation(reset) {
        if (reset === true) document.querySelectorAll('.scroll-card').forEach(c => { if (!c.renderState) c.renderState = { scale: 0.95, opacity: 0, y: 20 }; });
        if (reduceMotion) {
            document.querySelectorAll('.scroll-card').forEach(c => { c.style.opacity = 1; c.style.transform = 'none'; });
            return;
        }
        if (!animFrame) animFrame = requestAnimationFrame(animateCards);
    }

    function animateCards() {
        animFrame = null;
        const cards = document.querySelectorAll('.scroll-card');
        const isMobile = window.innerWidth < 768;
        const windowHeight = window.innerHeight;
        const centerLine = windowHeight / 2;
        const maxDistance = windowHeight / 1.5;
        const minScale = isMobile ? 0.97 : 0.92;
        const minOpacity = isMobile ? 0.85 : 0.65;   // dřív 0.4 – text byl špatně čitelný
        const lerp = (a, b, f) => a + (b - a) * f;
        let moving = false;

        cards.forEach(card => {
            if (!card.renderState) card.renderState = { scale: 0.95, opacity: 0, y: 20 };
            const st = card.renderState;
            const rect = card.getBoundingClientRect();
            if (rect.bottom < -50 || rect.top > windowHeight + 50) return;

            // Velké karty (např. modální obsah, dlouhé texty) neztlumujeme
            const tall = rect.height > windowHeight * 0.8;
            const distance = Math.abs(centerLine - (rect.top + rect.height / 2));
            let targetScale = 1, targetOpacity = 1, targetY = 0, z = 1;
            if (!tall) {
                const f = Math.min(distance / maxDistance, 1);
                const smooth = Math.cos(f * Math.PI / 2);
                targetScale = minScale + smooth * (1 - minScale);
                targetOpacity = minOpacity + smooth * (1 - minOpacity);
            }
            if (!isMobile && card.matches(':hover')) {
                targetScale = tall ? 1 : 1.02; targetOpacity = 1; targetY = tall ? 0 : -10; z = 100;
            }

            st.scale = lerp(st.scale, targetScale, 0.12);
            st.opacity = lerp(st.opacity, targetOpacity, 0.12);
            st.y = lerp(st.y, targetY, 0.2);
            if (Math.abs(st.scale - targetScale) > 0.001 || Math.abs(st.opacity - targetOpacity) > 0.005 || Math.abs(st.y - targetY) > 0.1) moving = true;
            else { st.scale = targetScale; st.opacity = targetOpacity; st.y = targetY; }

            card.style.zIndex = z;
            card.style.transform = `translate3d(0, ${st.y.toFixed(2)}px, 0) scale(${st.scale.toFixed(4)})`;
            card.style.opacity = st.opacity.toFixed(3);
        });

        if (moving) animFrame = requestAnimationFrame(animateCards);
    }
});
