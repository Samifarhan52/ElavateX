/**
 * ElavateX - Master Client Logic
 * Features: Black Carpet Wipe, Cinematic Intro, Live Case Studies, Testimonials, Admin Portal, Live Firebase Cloud Firestore
 * Brand: ElavateX | Domain: ElavateX.com
 */

document.addEventListener('DOMContentLoaded', () => {

    // ----------------------------------------------------------------------
    // Firebase Cloud Firestore Live Dispatch Helpers
    // ----------------------------------------------------------------------
    async function dispatchLeadToFirebase(leadObj) {
        try {
            const { saveLeadToFirestore } = await import('./firebase-config.js');
            await saveLeadToFirestore(leadObj);
        } catch (e) {
            console.log("Lead saved locally.", e);
        }
    }

    async function dispatchReviewToFirebase(reviewObj) {
        try {
            const { saveReviewToFirestore } = await import('./firebase-config.js');
            await saveReviewToFirestore(reviewObj);
        } catch (e) {
            console.log("Review saved locally.", e);
        }
    }

    // Live Analytics Auto Tracker
    (async () => {
        try {
            const { trackPageViewInFirestore } = await import('./firebase-config.js');
            if (typeof trackPageViewInFirestore === 'function') {
                trackPageViewInFirestore();
            }
        } catch (e) {
            console.warn("Analytics tracking auto-dispatch fallback:", e);
        }
    })();

    // ----------------------------------------------------------------------
    // 0. Smooth Cross-Page Curtain Transition, Route Bar & Strict Numeric Phones
    // ----------------------------------------------------------------------
    const loadingBar = document.getElementById('top-loading-bar');
    const transitionLinks = document.querySelectorAll('a[href^="#"], .drawer-link, .nav-link');
    let isPageTransitioning = false;

    function ensurePageCurtain() {
        let curtain = document.getElementById('ex-page-curtain');
        if (curtain) return curtain;
        curtain = document.createElement('div');
        curtain.id = 'ex-page-curtain';
        curtain.className = 'ex-page-curtain';
        curtain.setAttribute('aria-hidden', 'true');
        const isNested = /\/(services|guides)\//.test(window.location.pathname);
        const iconSrc = isNested ? '../favicon.png' : 'favicon.png';
        curtain.innerHTML = `<div class="ex-curtain-pill"><span class="ex-curtain-brand"><img src="${iconSrc}" alt="" width="24" height="24" style="border-radius:6px;">Elavate<span class="ex-curtain-x">X</span></span><span class="ex-curtain-bar"></span></div>`;
        document.body.appendChild(curtain);
        return curtain;
    }

    function resetPageTransitionState() {
        isPageTransitioning = false;
        document.documentElement.classList.remove('ex-page-leaving');
        const curtain = document.getElementById('ex-page-curtain');
        if (curtain) curtain.classList.remove('is-covering', 'is-covered', 'is-lifting');
        if (loadingBar) loadingBar.classList.remove('sweeping', 'finishing');
    }

    // Play arrival curtain lift if arriving from an internal link click, plus safe bfcache cleanup
    try {
        const ts = Number(sessionStorage.getItem('ex_route_curtain') || 0);
        if (ts && Date.now() - ts < 5000) {
            sessionStorage.removeItem('ex_route_curtain');
            const curtain = ensurePageCurtain();
            curtain.classList.add('is-covered');
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    curtain.classList.remove('is-covered');
                    curtain.classList.add('is-lifting');
                    setTimeout(() => curtain.classList.remove('is-lifting'), 420);
                });
            });
        }
    } catch {}

    if (loadingBar) {
        loadingBar.classList.add('sweeping');
        requestAnimationFrame(() => {
            setTimeout(() => {
                loadingBar.classList.add('finishing');
                setTimeout(() => loadingBar.classList.remove('sweeping', 'finishing'), 260);
            }, 140);
        });
    }
    window.addEventListener('pageshow', resetPageTransitionState);

    // Enforce strict digits-only globally across every <input type="tel">
    document.addEventListener('input', (e) => {
        const el = e.target;
        if (!el || el.tagName !== 'INPUT' || el.type !== 'tel') return;
        const maxLen = Number(el.getAttribute('maxlength')) || 15;
        const digitsOnly = el.value.replace(/\D+/g, '').slice(0, maxLen);
        if (el.value !== digitsOnly) el.value = digitsOnly;
    });

    function executeScrollWithLoadingBar(targetId) {
        if (loadingBar) {
            loadingBar.classList.add('sweeping');
            setTimeout(() => { loadingBar.classList.remove('sweeping'); }, 450);
        }

        if (targetId && targetId !== '#') {
            const targetElem = document.querySelector(targetId);
            if (targetElem) {
                targetElem.scrollIntoView({ behavior: 'smooth' });
            }
        }
    }

    // Smooth exit curtain + route progress sweep on internal page links
    document.addEventListener('click', (e) => {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        const anchor = e.target.closest('a');
        if (!anchor) return;
        const href = anchor.getAttribute('href');
        const target = anchor.getAttribute('target');
        if (
            !href ||
            target === '_blank' ||
            anchor.hasAttribute('download') ||
            href.startsWith('#') ||
            href.startsWith('javascript:') ||
            href.startsWith('tel:') ||
            href.startsWith('mailto:') ||
            href.startsWith('https://wa.me')
        ) return;

        let destUrl;
        try {
            destUrl = new URL(anchor.href, window.location.href);
        } catch {
            return;
        }
        if (destUrl.origin !== window.location.origin) return;
        if (destUrl.pathname === window.location.pathname && destUrl.hash) return;

        e.preventDefault();
        if (isPageTransitioning) return;
        isPageTransitioning = true;

        const mobileDrawer = document.getElementById('mobile-drawer');
        if (mobileDrawer) mobileDrawer.classList.remove('active');
        document.body.classList.remove('drawer-open');

        if (loadingBar) {
            loadingBar.classList.remove('finishing');
            loadingBar.classList.add('sweeping');
        }
        document.documentElement.classList.add('ex-page-leaving');
        const curtain = ensurePageCurtain();
        requestAnimationFrame(() => curtain.classList.add('is-covering'));
        try { sessionStorage.setItem('ex_route_curtain', String(Date.now())); } catch {}

        setTimeout(() => {
            window.location.assign(destUrl.href);
        }, 250);
    });

    transitionLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href');
            if (href && href.startsWith('#') && href.length > 1) {
                e.preventDefault();
                if (href === '#admin') {
                    openAdminGateway();
                } else {
                    executeScrollWithLoadingBar(href);
                }
            }
        });
    });

    // ===================================================================
    // 1. Ensure Entry Reveal Failsafe Cleanup
    // ===================================================================
    const introOverlay = document.getElementById('intro-overlay');
    if (introOverlay) {
        introOverlay.style.display = 'none';
        introOverlay.classList.add('hidden');
    }

    // ----------------------------------------------------------------------
    // 2. Ethereal Glassy Smoke Canvas Animation Engine
    // ----------------------------------------------------------------------
    const smokeCanvas = document.getElementById('smoke-canvas');
    if (smokeCanvas) {
        const ctx = smokeCanvas.getContext('2d');
        let width = smokeCanvas.width = smokeCanvas.parentElement.clientWidth;
        let height = smokeCanvas.height = smokeCanvas.parentElement.clientHeight;

        window.addEventListener('resize', () => {
            if (smokeCanvas.parentElement) {
                width = smokeCanvas.width = smokeCanvas.parentElement.clientWidth;
                height = smokeCanvas.height = smokeCanvas.parentElement.clientHeight;
            }
        });

        class SmokeParticle {
            constructor() {
                this.reset();
            }

            reset() {
                this.x = Math.random() * width;
                this.y = height + Math.random() * 50;
                this.vx = (Math.random() - 0.5) * 0.6;
                this.vy = -(Math.random() * 0.8 + 0.4);
                this.radius = Math.random() * 40 + 30;
                this.alpha = 0;
                this.maxAlpha = Math.random() * 0.25 + 0.1;
                this.growth = Math.random() * 0.2 + 0.05;
                this.color = Math.random() > 0.5 ? '99, 102, 241' : '6, 182, 212';
            }

            update() {
                this.x += this.vx;
                this.y += this.vy;
                this.radius += this.growth;

                if (this.y < height * 0.7 && this.alpha < this.maxAlpha) {
                    this.alpha += 0.005;
                } else if (this.y < height * 0.3) {
                    this.alpha -= 0.005;
                }

                if (this.y < -this.radius || this.alpha <= 0) {
                    this.reset();
                }
            }

            draw() {
                ctx.save();
                ctx.beginPath();
                const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius);
                grad.addColorStop(0, `rgba(${this.color}, ${Math.max(0, this.alpha)})`);
                grad.addColorStop(1, `rgba(${this.color}, 0)`);
                ctx.fillStyle = grad;
                ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }

        const particles = [];
        for (let i = 0; i < 25; i++) {
            particles.push(new SmokeParticle());
        }

        let isSmokeVisible = true;
        let smokeAnimating = true;

        function animateSmoke() {
            if (!isSmokeVisible) {
                smokeAnimating = false;
                return;
            }
            ctx.clearRect(0, 0, width, height);
            particles.forEach(p => {
                p.update();
                p.draw();
            });
            requestAnimationFrame(animateSmoke);
        }

        if ('IntersectionObserver' in window && smokeCanvas.parentElement) {
            const smokeObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    isSmokeVisible = entry.isIntersecting;
                    if (isSmokeVisible && !smokeAnimating) {
                        smokeAnimating = true;
                        requestAnimationFrame(animateSmoke);
                    }
                });
            }, { threshold: 0.05 });
            smokeObserver.observe(smokeCanvas.parentElement);
        }

        animateSmoke();
    }

    const smokePlayBtn = document.getElementById('smoke-play-btn');
    if (smokePlayBtn) {
        smokePlayBtn.addEventListener('click', () => {
            executeScrollWithLoadingBar('#digital-marketing');
        });
    }

    // ----------------------------------------------------------------------
    // 3. Testimonials & Live User Comments System (Testomile)
    // ----------------------------------------------------------------------
    const defaultReviews = [
        {
            id: 1,
            name: "Sudarshan",
            company: "Founder, Shelter Hunt Consultants (shelterhuntconsultants.com)",
            rating: 5,
            comment: "Working with ElavateX was the absolute best experience! They delivered Shelter Hunt Consultants ahead of schedule with top-tier output, 100% responsiveness, and exceptional quality. Highly recommended!",
            date: "Verified Client"
        },
        {
            id: 2,
            name: "Adv. & Tech Directorate",
            company: "Core Leadership, TRAIT Innovation (traitinnovation.com)",
            rating: 5,
            comment: "ElavateX engineered our Enterprise AI & Technology Systems architecture with extraordinary precision. 99.98% uptime, immaculate cyber-aesthetic design, and robust neural metric pipelines. Exceptional technical partners.",
            date: "Verified Deployment"
        },
        {
            id: 3,
            name: "Marketing & Operations Lead",
            company: "HelloBotz Official WhatsApp Automation (hellobotz.com)",
            rating: 5,
            comment: "The official Meta Cloud WhatsApp Automation engine ElavateX built for HelloBotz helped us automate millions of client messages with zero latency. Our client onboarding tripled within the first quarter.",
            date: "Verified Client"
        },
        {
            id: 4,
            name: "Dr. Farooq & Admissions Directorate",
            company: "The Edu Consultant Ecosystem (theeduconsultant.com • theeduconsultant.in)",
            rating: 5,
            comment: "The education portals built by ElavateX completely revolutionized our student counseling workflow. Responsive college matching, lightning-fast search filters, and seamless admissions inquiries.",
            date: "Verified Client"
        },
        {
            id: 5,
            name: "Roohi Mohamed & Executive Team",
            company: "Azalea Tourism & Consultancy (azaleaconsultancy.com • Doha, Qatar)",
            rating: 5,
            comment: "ElavateX engineered our certified visa & relocation portal with exceptional precision. Fast loading across the GCC, integrated WhatsApp client routing, and seamless multi-pathway immigration funnels.",
            date: "Verified Enterprise Client"
        }
    ];

    function getStoredReviews() {
        const stored = localStorage.getItem('elavatex_user_reviews');
        if (stored) {
            try { return JSON.parse(stored); } catch (e) { return defaultReviews; }
        }
        return defaultReviews;
    }

    function saveStoredReviews(reviews) {
        localStorage.setItem('elavatex_user_reviews', JSON.stringify(reviews));
    }

    const commentsGrid = document.getElementById('comments-grid');
    const reviewsCountEl = document.getElementById('reviews-count');
    const publicReviewForm = document.getElementById('public-review-form');

    function renderReviews() {
        const reviews = getStoredReviews();
        if (reviewsCountEl) reviewsCountEl.textContent = reviews.length;

        if (commentsGrid) {
            commentsGrid.innerHTML = '';
            reviews.forEach((rev) => {
                const stars = '★'.repeat(rev.rating) + '☆'.repeat(5 - rev.rating);
                const card = document.createElement('div');
                card.className = 'user-review-card glass-panel';
                card.innerHTML = `
                    <div class="star-rating" style="font-size: 1.1rem;">${stars}</div>
                    <p class="review-text" style="font-size: 0.95rem; margin-bottom: 1rem;">"${escapeHtml(rev.comment)}"</p>
                    <div class="testimonial-author" style="justify-content: flex-start;">
                        <div class="author-avatar" style="width: 36px; height: 36px; font-size: 0.95rem;">${escapeHtml(rev.name.charAt(0).toUpperCase())}</div>
                        <div class="author-info">
                            <div class="author-name" style="font-size: 0.95rem;">${escapeHtml(rev.name)}</div>
                            <div class="author-role" style="font-size: 0.8rem;">${escapeHtml(rev.company || 'Client')}</div>
                        </div>
                    </div>
                `;
                commentsGrid.appendChild(card);
            });
        }
    }

    if (publicReviewForm) {
        publicReviewForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('rev-name').value;
            const company = document.getElementById('rev-company').value;
            const rating = parseInt(document.getElementById('rev-rating').value) || 5;
            const text = document.getElementById('rev-text').value;

            const newRev = {
                id: Date.now(),
                name: name,
                company: company || 'Valued Client',
                rating: rating,
                comment: text,
                date: 'Just now'
            };

            // Dispatch to Live Cloud Firestore
            dispatchReviewToFirebase(newRev);

            const reviews = getStoredReviews();
            reviews.unshift(newRev);
            saveStoredReviews(reviews);

            publicReviewForm.reset();
            renderReviews();
            alert('Thank you! Your review has been published live on ElavateX.com & saved to Firebase!');
        });
    }

    renderReviews();

    // Flagship Case Study Proof Modal Handler
    const CASE_STUDIES = {
        azalea: {
            badge: 'Global Advisory • Doha, Qatar',
            title: 'Azalea Tourism & Consultancy',
            outcome: 'Outcome: +3.1x Visa & Study Inquiries • Delivered in 10 Days',
            challenge: 'Manual spreadsheet tracking and slow template pages caused international visa applicants to drop off before booking consultations.',
            solution: 'Engineered a multi-pathway visa assessment engine, sub-second landing architecture, and direct WhatsApp lead routing with automated CRM sync.',
            stack: 'Custom Web Architecture • Edge Caching • WhatsApp Automation • 99/100 SEO',
            url: 'https://azaleaconsultancy.com'
        },
        hellobotz: {
            badge: 'WhatsApp SaaS • Meta Cloud API',
            title: 'HelloBotz Automation Platform',
            outcome: 'Outcome: < 0.4s Dashboard Load • 24/7 Automated Customer Support',
            challenge: 'Agencies needed a unified interface to run high-volume Meta Cloud WhatsApp broadcasts with real-time delivery telemetry and multi-agent handoff.',
            solution: 'Built a drag-and-drop flow builder, webhook ingestion pipeline, broadcast analytics chart engine, and shared live team inbox.',
            stack: 'React • Node/FastAPI • Meta Cloud API • Real-Time WebSockets',
            url: 'https://hellobotz.com'
        },
        edu: {
            badge: 'Global EdTech • Bengaluru & Abroad',
            title: 'The Edu Consultant Ecosystem',
            outcome: 'Outcome: 100+ Partner Universities Indexed • Page-1 Local & Study-Abroad SEO',
            challenge: 'Students struggled to compare domestic Bangalore institutions and overseas university pathways in one responsive portal.',
            solution: 'Architected structured multi-domain SEO pages, interactive eligibility/counseling workflows, and mobile-first inquiry capture.',
            stack: 'Technical SEO Schema • Responsive Web Portal • Lead CRM Integration',
            url: 'https://theeduconsultant.com'
        },
        trait: {
            badge: 'Enterprise AI • Deep Tech',
            title: 'TRAIT Innovation Platform',
            outcome: 'Outcome: 0.8ms UI Response • Interactive 3D WebGL & Document AI Pipeline',
            challenge: 'Needed an enterprise-grade interface showcasing legal AI workflows and high-throughput telemetry without sacrificing browser frame rate.',
            solution: 'Engineered hardware-accelerated Three.js visuals paired with modular analytics dashboards and encrypted client workflows.',
            stack: 'Three.js WebGL • Modular Telemetry UI • Enterprise AI Backend',
            url: 'https://traitinnovation.com'
        }
    };

    const caseModal = document.getElementById('case-study-modal');
    const caseClose = document.getElementById('case-modal-close');
    const caseReqBtn = document.getElementById('cs-request-btn');
    if (caseModal) {
        document.querySelectorAll('.btn-case-study').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cs = CASE_STUDIES[btn.getAttribute('data-case')];
                if (!cs) return;
                document.getElementById('cs-badge').textContent = cs.badge;
                document.getElementById('cs-title').textContent = cs.title;
                document.getElementById('cs-outcome').textContent = cs.outcome;
                document.getElementById('cs-challenge').textContent = cs.challenge;
                document.getElementById('cs-solution').textContent = cs.solution;
                document.getElementById('cs-stack').textContent = cs.stack;
                document.getElementById('cs-live-link').href = cs.url;
                caseModal.showModal();
            });
        });
        if (caseClose) caseClose.addEventListener('click', () => caseModal.close());
        if (caseReqBtn) caseReqBtn.addEventListener('click', () => caseModal.close());
        caseModal.addEventListener('click', (e) => { if (e.target === caseModal) caseModal.close(); });
    }

    // ----------------------------------------------------------------------
    // 4. Fully Integrated Admin Control Gateway & Dashboard
    // ----------------------------------------------------------------------
    function openAdminGateway() {
        window.location.href = "admin.html";
    }

    // ----------------------------------------------------------------------
    // ----------------------------------------------------------------------
    // 5. CINEMATIC RADIAL VIEW-TRANSITION THEME MODE ENGINE
    // ----------------------------------------------------------------------
    const htmlEl = document.documentElement;
    const savedTheme = localStorage.getItem('elavatex_theme') || 'light';
    let isThemeTransitioning = false;

    // Initial silent theme application without animation
    setTheme(savedTheme);

    function setTheme(theme) {
        if (theme === 'dark') {
            htmlEl.setAttribute('data-theme', 'dark');
            document.body.classList.remove('light-theme');
            document.body.classList.add('dark-theme');
        } else {
            htmlEl.setAttribute('data-theme', 'light');
            document.body.classList.remove('dark-theme');
            document.body.classList.add('light-theme');
        }
        localStorage.setItem('elavatex_theme', theme);
    }

    function executeThemeTransition(e, triggerBtn) {
        if (isThemeTransitioning) return;
        isThemeTransitioning = true;

        const currentTheme = htmlEl.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';

        // Animate button bounce physics briskly
        if (triggerBtn) {
            triggerBtn.classList.add('btn-bouncing');
            setTimeout(() => triggerBtn.classList.remove('btn-bouncing'), 200);
        }

        // Switch theme instantly
        setTheme(newTheme);

        setTimeout(() => {
            isThemeTransitioning = false;
        }, 150);
    }

    // Attach to all theme buttons across the site
    const allThemeButtons = document.querySelectorAll('.theme-toggle-btn, #theme-toggle-btn, #drawer-theme-toggle, #drawer-theme-toggle-btn');
    allThemeButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            executeThemeTransition(e, btn);
        });
    });

    // ----------------------------------------------------------------------
    // 6. ELAVATEX AI CHATBOT ENGINE (LIGHTWEIGHT, FAST & PERSISTENT)
    // ----------------------------------------------------------------------
    const chatbotContainer = document.getElementById('chatbot-container');
    const chatbotToggleBtn = document.getElementById('chatbot-toggle-btn');
    const chatCloseBtn = document.getElementById('chat-close-btn');
    const chatNewBtn = document.getElementById('chat-new-btn');
    const chatMessages = document.getElementById('chat-messages');
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const chatChips = document.querySelectorAll('.chat-chip');
    const chatbotTooltip = document.getElementById('chatbot-tooltip');
    const chatHeaderStatus = document.getElementById('chat-header-status');

    // Centralized Verified ElavateX Knowledge Base
    const ELAVATEX_KNOWLEDGE = {
        company: {
            name: "ElavateX",
            website: "elavatex.com",
            tagline: "Digital Project Engineering & Brand Growth"
        },
        services: {
            web: {
                title: "Web Development",
                details: "We build sub-second websites, custom web applications, SaaS portals, e-commerce platforms, and high-converting business sites with 100/100 Core Web Vitals.",
                url: "services/web-development.html"
            },
            mobile: {
                title: "Mobile Application Development",
                details: "We build cross-platform iOS & Android mobile apps using Flutter and React Native with 60FPS UI animations and real-time cloud backends.",
                url: "services/mobile-app-development.html"
            },
            smm: {
                title: "Social Media Marketing (SMM)",
                details: "We manage social media channels, Instagram content curation, motion Reels, brand positioning, and targeted ad campaigns.",
                url: "services/social-media-management.html",
                instagram: "@elavatex_dev"
            }
        },
        projects: [
            { name: "TRAIT Innovation", url: "https://traitinnovation.com", category: "Enterprise AI & Deep Tech Platform" },
            { name: "HelloBotz", url: "https://hellobotz.com", category: "WhatsApp Marketing & Automation Platform" },
            { name: "Azalea Tourism & Consultancy", url: "https://azaleaconsultancy.com", category: "Global Visa, Relocation & Corporate Immigration Advisory (Doha, Qatar)" },
            { name: "The Edu Consultant - Admissions", url: "https://theeduconsultant.com", category: "Higher Education Direct Admissions & Quota Portal" },
            { name: "The Edu Consultant - Bengaluru", url: "https://bangalore.theeduconsultant.com", category: "Bengaluru Schools & Colleges Discovery Engine" },
            { name: "The Edu Consultant - Study Abroad", url: "https://theeduconsultant.in", category: "Global Study Abroad & Overseas Education Portal" },
            { name: "Shelter Hunt Consultants", url: "https://shelterhuntconsultants.com", category: "Real Estate Portal" },
            { name: "Online Gaming Tournaments", url: "https://elavatex.com/styles", category: "Esports Competition Platform" },
            { name: "Farhanulla Portfolio", url: "https://farhanulla.me", category: "Showcase Platform" }
        ],
        contact: {
            whatsapp: "https://wa.me/917676808068",
            phone: "+91 7676808068",
            instagram: "https://www.instagram.com/elavatex_dev?igsh=cm5rd3JqdGQ2ZWo1"
        },
        brochure: {
            title: "ElavateX Company Brochure & Capabilities Deck 2026",
            url: "brochure.html",
            pdfUrl: "brochure.html?download=pdf"
        }
    };

    // Chatbot Session State
    let chatState = {
        history: [],
        session: {
            businessType: "",
            projectType: "",
            service: "",
            smmSuggested: false
        },
        isOpen: false
    };

    // Load Session State
    function loadChatState() {
        try {
            const saved = sessionStorage.getItem('elavatex_chat_state');
            if (saved) {
                const parsed = JSON.parse(saved);
                chatState.session = parsed.session || chatState.session;
                chatState.history = parsed.history || [];
            }
        } catch (e) {
            console.warn("Could not load chat state:", e);
        }
    }

    // Save Session State
    function saveChatState() {
        try {
            sessionStorage.setItem('elavatex_chat_state', JSON.stringify({
                session: chatState.session,
                history: chatState.history.slice(-20) // Keep last 20 messages
            }));
        } catch (e) { }
    }

    function toggleChatbot(forceState) {
        if (!chatbotContainer) return;
        const open = typeof forceState === 'boolean' ? forceState : !chatbotContainer.classList.contains('open');
        if (open) {
            chatbotContainer.classList.add('open');
            if (chatbotTooltip) chatbotTooltip.style.display = 'none';
        } else {
            chatbotContainer.classList.remove('open');
        }
        chatState.isOpen = open;
    }

    if (chatbotToggleBtn) chatbotToggleBtn.addEventListener('click', () => toggleChatbot());
    if (chatCloseBtn) chatCloseBtn.addEventListener('click', () => toggleChatbot(false));

    // Reset / New Chat
    if (chatNewBtn) {
        chatNewBtn.addEventListener('click', () => {
            chatState.session = { businessType: "", projectType: "", service: "", smmSuggested: false };
            chatState.history = [];
            sessionStorage.removeItem('elavatex_chat_state');
            if (chatMessages) {
                const isWebPage = window.location.pathname.includes('web-development');
                const isAppPage = window.location.pathname.includes('mobile-app-development');
                const isSMMPage = window.location.pathname.includes('social-media-management');

                let pageContextMsg = "I can help you explore our services, projects, pricing, or figure out what your business might need.";
                if (isWebPage) pageContextMsg = "I see you're exploring Web Development! I can help you figure out what website or web app architecture fits your business.";
                if (isAppPage) pageContextMsg = "I see you're exploring Mobile App Development! I can help you narrow down iOS & Android features for your app.";
                if (isSMMPage) pageContextMsg = "I see you're looking at Social Media Marketing! I can help you review our content management & ad growth plans.";

                chatMessages.innerHTML = `
                    <div class="chat-msg msg-bot">
                        <div class="msg-bubble">
                            Hi! I'm ElavateX AI<br><br>${pageContextMsg}
                        </div>
                        <div class="msg-time">Just now</div>
                    </div>
                `;
            }
        });
    }

    function setStatusIndicator(statusText, isThinking = false) {
        if (!chatHeaderStatus) return;
        if (isThinking) {
            chatHeaderStatus.innerHTML = `<span class="status-dot" style="background:#f59e0b; box-shadow:0 0 6px #f59e0b;"></span> Thinking...`;
        } else {
            chatHeaderStatus.innerHTML = `<span class="status-dot"></span> Online`;
        }
    }

    // Natural NLP Classifier & Response Generator
    function generateBotResponse(userMsg) {
        const query = userMsg.toLowerCase().trim();
        const session = chatState.session;

        // Remember business context if user provides it
        if (query.includes('clothing') || query.includes('store') || query.includes('shop') || query.includes('restaurant') || query.includes('real estate') || query.includes('startup') || query.includes('salon') || query.includes('gym')) {
            if (query.includes('clothing')) session.businessType = "clothing business";
            else if (query.includes('restaurant')) session.businessType = "restaurant";
            else if (query.includes('real estate')) session.businessType = "real estate business";
            else if (query.includes('startup')) session.businessType = "startup";
            else session.businessType = query;
        }

        // Helper to construct response object: { text, buttons }
        let reply = { text: "", buttons: [] };

        // 1. Greetings & Small Talk
        if (/^(hi|hello|hey|greetings|hola|who are you|help|start)/i.test(query)) {
            reply.text = `Hi there! I'm **ElavateX AI**, your digital project assistant. We build high-performance websites, mobile applications, and grow brands through Social Media Marketing.<br><br>What kind of project or goal are you working on?`;
            reply.buttons = [
                { label: "Web Development", action: "web" },
                { label: "Mobile App Dev", action: "mobile" },
                { label: "Social Media Growth", action: "smm" },
                { label: "Company Brochure", action: "link-brochure" }
            ];
            return reply;
        }

        // 1.1 Brochure & Capabilities Deck Queries
        if (query.includes('brochure') || query.includes('deck') || query.includes('profile') || query.includes('presentation') || query.includes('catalog') || query.includes('pdf')) {
            reply.text = `You can explore and download our official **ElavateX Capabilities Deck & Company Brochure (2026)** below. It features our engineering standards, 100/100 Core Web Vitals guarantees, verified client case studies, and service breakdowns:`;
            reply.buttons = [
                { label: "View Digital Brochure", action: "link-brochure" },
                { label: "Download PDF Brochure", action: "download-brochure" },
                { label: "Connect on WhatsApp", action: "whatsapp" }
            ];
            return reply;
        }

        // 2. Web Development Queries
        if (query.includes('web') || query.includes('website') || query.includes('site') || query.includes('react') || query.includes('next') || query.includes('e-commerce') || query.includes('online store') || query.includes('redesign')) {
            session.service = "Web Development";
            const biz = session.businessType ? ` for your ${session.businessType}` : "";
            
            let smmNote = "";
            if (!session.smmSuggested && (query.includes('new') || query.includes('launch') || query.includes('store') || query.includes('customer') || session.businessType)) {
                session.smmSuggested = true;
                smmNote = `<br><br>*Tip:* Since you're building/launching a website${biz}, you may also want to consider our Social Media Marketing service to drive consistent online traffic.`;
            }

            if (query.includes('redesign')) {
                reply.text = `Yes! We redesign existing websites into sub-second, modern web applications built on React / Next.js with modern UX and 100/100 Core Web Vitals.${smmNote}<br><br>Would you like to review project scoping or start a project?`;
            } else if (query.includes('e-commerce') || query.includes('online store') || query.includes('buy online') || query.includes('shop')) {
                reply.text = `Awesome! We build custom e-commerce web applications complete with product catalogs, shopping carts, secure payment gateway integrations, and order management portals.${smmNote}<br><br>Are you looking to list physical products or digital services?`;
            } else {
                reply.text = `At ElavateX, we build custom websites, business portals, and web applications engineered for speed, mobile responsiveness, and high conversion.${smmNote}<br><br>What type of business is this website for?`;
            }

            reply.buttons = [
                { label: "Explore Web Development →", action: "link-web" },
                { label: "Start a Project →", action: "lead-form" }
            ];
            if (smmNote) reply.buttons.push({ label: "Explore SMM →", action: "link-smm" });
            return reply;
        }

        // 3. Mobile App Development Queries
        if (query.includes('app') || query.includes('mobile') || query.includes('ios') || query.includes('android') || query.includes('flutter') || query.includes('booking')) {
            session.service = "Mobile Application Development";
            let smmNote = "";
            if (!session.smmSuggested) {
                session.smmSuggested = true;
                smmNote = `<br><br>*Tip:* Once your app is ready for launch, our Social Media Marketing service can help build your user base through targeted campaigns.`;
            }

            if (query.includes('booking') || query.includes('appointment')) {
                reply.text = `That's a great use case for a mobile application! We build appointment booking and scheduling apps for iOS & Android with push notifications, calendar syncing, and customer management.${smmNote}`;
            } else {
                reply.text = `We develop cross-platform iOS & Android mobile applications using Flutter and React Native with 60FPS UI performance, real-time cloud sync, and push notifications.${smmNote}<br><br>What kind of mobile app are you planning—e-commerce, business management, booking, or something else?`;
            }

            reply.buttons = [
                { label: "Explore Mobile Apps →", action: "link-mobile" },
                { label: "Start a Project →", action: "lead-form" }
            ];
            return reply;
        }

        // 4. Social Media Marketing Queries (Direct or Follow-up)
        if (query.includes('social') || query.includes('smm') || query.includes('insta') || query.includes('instagram') || query.includes('facebook') || query.includes('marketing') || query.includes('reel') || query.includes('poster') || query.includes('growth') || query.includes('traffic') || query.includes('promote') || query.includes('campaign')) {
            session.service = "Social Media Marketing";
            reply.text = `ElavateX offers Social Media Marketing focused on content curation, high-engagement motion Reels, poster graphics, brand growth, and targeted ad campaigns. You can follow our official Instagram handle at **@elavatex_dev**.<br><br>Would you like to review our SMM service options or discuss your marketing goals?`;
            reply.buttons = [
                { label: "Explore SMM Services →", action: "link-smm" },
                { label: "Start a Project →", action: "lead-form" },
                { label: "Connect on WhatsApp →", action: "whatsapp" }
            ];
            return reply;
        }

        // 5. Projects & Case Studies
        if (query.includes('project') || query.includes('shelter') || query.includes('game') || query.includes('esports') || query.includes('trait') || query.includes('hellobotz') || query.includes('botz') || query.includes('study') || query.includes('abroad') || query.includes('edu') || query.includes('built') || query.includes('work') || query.includes('portfolio') || query.includes('client')) {
            reply.text = `Here are some of the real digital products built and deployed live by ElavateX:<br><br>
• **TRAIT Innovation**: Enterprise AI & intelligence systems ([traitinnovation.com](https://traitinnovation.com))<br>
• **HelloBotz**: Official WhatsApp Business API & automation platform ([hellobotz.com](https://hellobotz.com))<br>
• **The Edu Consultant (Direct Admissions)**: Academic direct seats & quota portal ([theeduconsultant.com](https://theeduconsultant.com))<br>
• **The Edu Consultant (Bengaluru)**: Institutions & college search engine ([bangalore.theeduconsultant.com](https://bangalore.theeduconsultant.com))<br>
• **The Edu Consultant (Study Abroad)**: Global overseas education consultancy ([theeduconsultant.in](https://theeduconsultant.in))<br>
• **Shelter Hunt Consultants**: Real estate portal ([shelterhuntconsultants.com](https://shelterhuntconsultants.com))<br>
• **Online Gaming Tournaments**: Esports competition platform ([elavatex.com/styles](https://elavatex.com/styles))<br>
• **Farhanulla Portfolio**: Showcase platform ([farhanulla.me](https://farhanulla.me))<br><br>
Would you like to build something similar for your business?`;
            reply.buttons = [
                { label: "View Our Work →", action: "link-projects" },
                { label: "Start a Project →", action: "lead-form" }
            ];
            return reply;
        }

        // 6. Pricing, Rates & Estimates
        if (query.includes('price') || query.includes('cost') || query.includes('how much') || query.includes('rate') || query.includes('estimate') || query.includes('package')) {
            reply.text = `Our pricing depends on your specific scope:<br><br>
• **Web Development**: Tailored based on design, pages, and web app requirements.<br>
• **Mobile App Dev**: Scoped by platform features, API integrations, and backend structure.<br>
• **Social Media Marketing**: Available via structured monthly content & growth plans.<br><br>
Share a few quick details about your project and I can get you an accurate quote!`;
            reply.buttons = [
                { label: "Start a Project / Get Quote →", action: "lead-form" },
                { label: "Connect on WhatsApp →", action: "whatsapp" }
            ];
            return reply;
        }

        // 7. Contact Info & Consultation
        if (query.includes('contact') || query.includes('phone') || query.includes('call') || query.includes('number') || query.includes('whatsapp') || query.includes('email') || query.includes('reach') || query.includes('hire')) {
            reply.text = `You can connect directly with the ElavateX team:<br><br>
• **WhatsApp Desk**: <a href="https://wa.me/917676808068" target="_blank" style="color:#25d366; font-weight:700;">Connect on WhatsApp Directly &rarr;</a><br>
• **Instagram**: @elavatex_dev<br>
• **Official Website**: ElavateX.com<br><br>
Would you like to start a project inquiry right now?`;
            reply.buttons = [
                { label: "Start a Project →", action: "lead-form" },
                { label: "Connect on WhatsApp →", action: "whatsapp" }
            ];
            return reply;
        }

        // Default Fallback / General Consultative Response
        reply.text = `At ElavateX, we help businesses grow through **Web Development**, **Mobile Applications**, and **Social Media Marketing**.<br><br>I don't have verified details about that specific question right now, but the ElavateX team can assist you directly!`;
        reply.buttons = [
            { label: "Start a Project →", action: "lead-form" },
            { label: "Connect on WhatsApp →", action: "whatsapp" }
        ];
        return reply;
    }

    function appendUserMessage(text) {
        if (!chatMessages) return;
        const msgDiv = document.createElement('div');
        msgDiv.className = 'chat-msg msg-user';
        msgDiv.innerHTML = `
            <div class="msg-bubble">${escapeHtml(text)}</div>
            <div class="msg-time">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
        `;
        chatMessages.appendChild(msgDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        chatState.history.push({ sender: 'user', text: text });
        saveChatState();
    }

    function showTypingIndicator() {
        if (!chatMessages) return;
        const typingDiv = document.createElement('div');
        typingDiv.className = 'chat-msg msg-bot';
        typingDiv.id = 'typing-indicator';
        typingDiv.innerHTML = `
            <div class="msg-bubble typing-bubble">
                <span class="typing-dot"></span>
                <span class="typing-dot"></span>
                <span class="typing-dot"></span>
            </div>
        `;
        chatMessages.appendChild(typingDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        setStatusIndicator("Thinking...", true);
    }

    function removeTypingIndicator() {
        const indicator = document.getElementById('typing-indicator');
        if (indicator) indicator.remove();
        setStatusIndicator("Online", false);
    }

    function appendBotMessage(replyObj) {
        removeTypingIndicator();
        if (!chatMessages) return;

        const msgDiv = document.createElement('div');
        msgDiv.className = 'chat-msg msg-bot';

        let buttonsHtml = "";
        if (replyObj.buttons && replyObj.buttons.length > 0) {
            buttonsHtml = `<div class="msg-actions">` +
                replyObj.buttons.map(b => {
                    if (b.action === 'whatsapp') {
                        return `<a href="${ELAVATEX_KNOWLEDGE.contact.whatsapp}" target="_blank" class="chat-action-btn chat-action-btn-whatsapp">${b.label}</a>`;
                    } else if (b.action === 'link-web') {
                        return `<a href="services/web-development.html" class="chat-action-btn">${b.label}</a>`;
                    } else if (b.action === 'link-mobile') {
                        return `<a href="services/mobile-app-development.html" class="chat-action-btn">${b.label}</a>`;
                    } else if (b.action === 'link-smm') {
                        return `<a href="services/social-media-management.html" class="chat-action-btn">${b.label}</a>`;
                    } else if (b.action === 'link-projects') {
                        return `<a href="#case-studies" class="chat-action-btn" onclick="document.getElementById('chatbot-container').classList.remove('open')">${b.label}</a>`;
                    } else if (b.action === 'link-brochure') {
                        return `<a href="brochure.html" class="chat-action-btn" target="_blank">${b.label}</a>`;
                    } else if (b.action === 'download-brochure') {
                        return `<a href="ElavateX-Company-Brochure-2026.pdf" download="ElavateX-Company-Brochure-2026.pdf" class="chat-action-btn chat-action-btn-whatsapp" target="_blank" style="background:var(--accent-purple);">${b.label}</a>`;
                    } else if (b.url) {
                        return `<a href="${b.url}" class="chat-action-btn" target="_blank">${b.label}</a>`;
                    } else {
                        return `<button type="button" class="chat-action-btn" data-action="${b.action}">${b.label}</button>`;
                    }
                }).join('') +
                `</div>`;
        }

        // Format Markdown boldness and bullet formatting
        let formattedText = replyObj.text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br>');

        msgDiv.innerHTML = `
            <div class="msg-bubble">${formattedText}${buttonsHtml}</div>
            <div class="msg-time">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
        `;

        chatMessages.appendChild(msgDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        chatState.history.push({ sender: 'bot', text: replyObj.text });
        saveChatState();

        // Attach action handlers for dynamic action buttons
        const actionBtns = msgDiv.querySelectorAll('button[data-action]');
        actionBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const act = btn.getAttribute('data-action');
                if (act === 'lead-form') {
                    renderInlineLeadForm();
                } else if (act === 'web') {
                    handleUserSubmit("Tell me about Web Development");
                } else if (act === 'mobile') {
                    handleUserSubmit("Tell me about Mobile App Development");
                } else if (act === 'smm') {
                    handleUserSubmit("Tell me about Social Media Marketing");
                }
            });
        });
    }

    // Render Inline Project Lead Capture Form Inside Chatbot Stream
    function renderInlineLeadForm() {
        if (!chatMessages) return;
        const existingForm = document.getElementById('chat-inline-lead-form');
        if (existingForm) {
            existingForm.scrollIntoView({ behavior: 'smooth' });
            return;
        }

        const formDiv = document.createElement('div');
        formDiv.className = 'chat-msg msg-bot';
        formDiv.id = 'chat-inline-lead-form';
        formDiv.innerHTML = `
            <div class="msg-bubble">
                <div class="chat-lead-container">
                    <div class="chat-lead-title">Start Your Project with ElavateX</div>
                    <form id="chat-lead-form-element">
                        <div class="chat-lead-field">
                            <label>Your Name *</label>
                            <input type="text" id="clead-name" placeholder="John Doe" required>
                        </div>
                        <div class="chat-lead-field">
                            <label>Business / Company (Optional)</label>
                            <input type="text" id="clead-company" placeholder="e.g. Acme Inc.">
                        </div>
                        <div class="chat-lead-field">
                            <label>Service Needed *</label>
                            <select id="clead-service">
                                <option value="Web Development" ${chatState.session.service === 'Web Development' ? 'selected' : ''}>Web Development</option>
                                <option value="Mobile Application Development" ${chatState.session.service === 'Mobile Application Development' ? 'selected' : ''}>Mobile Application Development</option>
                                <option value="Social Media Marketing" ${chatState.session.service === 'Social Media Marketing' ? 'selected' : ''}>Social Media Marketing</option>
                                <option value="Full Digital Solution">Full Digital Solution</option>
                            </select>
                        </div>
                        <div class="chat-lead-field">
                            <label>Requirement Overview *</label>
                            <textarea id="clead-req" rows="2" placeholder="Briefly describe your project..." required></textarea>
                        </div>
                        <div class="chat-lead-field">
                            <label>WhatsApp / Phone Number *</label>
                            <input type="tel" id="clead-phone" placeholder="Phone / WhatsApp (8-15 digits)" maxlength="15" required>
                        </div>
                        <button type="submit" class="chat-lead-submit" id="clead-submit-btn">Submit Enquiry &rarr;</button>
                    </form>
                </div>
            </div>
            <div class="msg-time">Just now</div>
        `;

        chatMessages.appendChild(formDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        const leadFormEl = document.getElementById('chat-lead-form-element');
        if (leadFormEl) {
            leadFormEl.addEventListener('submit', async (e) => {
                e.preventDefault();
                const name = document.getElementById('clead-name').value.trim();
                const company = document.getElementById('clead-company').value.trim() || 'N/A';
                const service = document.getElementById('clead-service').value;
                const requirement = document.getElementById('clead-req').value.trim();
                const phone = document.getElementById('clead-phone').value.trim().replace(/\D/g, '');

                if (phone.length < 8 || phone.length > 15) {
                    alert("Please enter a valid 8–15 digit phone / WhatsApp number.");
                    return;
                }

                const submitBtn = document.getElementById('clead-submit-btn');
                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.textContent = "Submitting...";
                }

                const leadObj = {
                    name,
                    company,
                    service,
                    requirement,
                    phone,
                    email: "",
                    budget: "",
                    source: "ElavateX AI",
                    status: "New",
                    timestamp: new Date().toLocaleString()
                };

                // Dispatch to Firebase Cloud Firestore via main.js helper
                try {
                    await dispatchLeadToFirebase(leadObj);
                } catch (err) {
                    console.warn("Firestore lead submission fallback active:", err);
                }

                // Also save locally for Admin Dashboard
                try {
                    const storedLeads = JSON.parse(localStorage.getItem('elavatex_leads') || '[]');
                    storedLeads.unshift({ ...leadObj, id: Date.now() });
                    localStorage.setItem('elavatex_leads', JSON.stringify(storedLeads));
                } catch (err) { }

                // Build WhatsApp continuation URL
                const waText = encodeURIComponent(
                    `*New Project Enquiry (ElavateX AI)*\n\n` +
                    `*Name:* ${name}\n` +
                    `*Business:* ${company}\n` +
                    `*Service:* ${service}\n` +
                    `*Phone:* ${phone}\n` +
                    `*Requirement:* ${requirement}\n\n` +
                    `Sent via ElavateX AI Assistant`
                );
                const whatsappUrl = `https://wa.me/917676808068?text=${waText}`;

                // Replace form card with success state & WhatsApp button
                formDiv.innerHTML = `
                    <div class="msg-bubble" style="background:#064e3b; border-color:#10b981;">
                        <strong>Thanks! Your enquiry has been received.</strong><br>
                        Our team will review your project requirements and contact you shortly.<br><br>
                        <a href="${whatsappUrl}" target="_blank" class="chat-action-btn chat-action-btn-whatsapp" style="margin-top:4px;">
                            Continue on WhatsApp &rarr;
                        </a>
                    </div>
                    <div class="msg-time">Just now</div>
                `;
                chatMessages.scrollTop = chatMessages.scrollHeight;
            });
        }
    }

    function handleUserSubmit(text) {
        if (!text || text.trim() === '') return;
        const queryText = text.trim();

        appendUserMessage(queryText);
        showTypingIndicator();

        // Reveal response smoothly without artificial delay
        setTimeout(() => {
            const botReply = generateBotResponse(queryText);
            appendBotMessage(botReply);
        }, 400);
    }

    if (chatForm) {
        chatForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const text = chatInput.value;
            chatInput.value = '';
            handleUserSubmit(text);
        });
    }

    chatChips.forEach(chip => {
        chip.addEventListener('click', () => {
            const query = chip.getAttribute('data-query');
            handleUserSubmit(query);
        });
    });

    function escapeHtml(str) {
        return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    // Initialize session state on load
    loadChatState();


    // ----------------------------------------------------------------------
    // 9. Consultation & Book a Call Modal Dialog (Multi-step Flow)
    // ----------------------------------------------------------------------
    const consultationModal = document.getElementById('consultation-modal');
    const modalCloseBtn = document.getElementById('modal-close-btn');
    const openConsultationBtns = document.querySelectorAll('.open-consultation-btn');
    const consultationForm = document.getElementById('consultation-form');
    const formServiceSelect = document.getElementById('form-service');

    // Step elements
    const modalStepSelector = document.getElementById('modal-step-selector');
    const modalStepForm = document.getElementById('modal-step-form');
    const modalStepSuccess = document.getElementById('modal-step-success');
    const channelOptCallback = document.getElementById('channel-opt-callback');
    const channelOptReserved = document.getElementById('channel-opt-reserved');
    const modalBackBtn = document.getElementById('modal-back-btn');
    
    // Form conditional elements
    const formChannel = document.getElementById('form-channel');
    const formReservedExclusive = document.getElementById('form-reserved-exclusive');
    const formDate = document.getElementById('form-date');
    const formTimeSlot = document.getElementById('form-time-slot');
    const formFlowBadge = document.getElementById('form-flow-badge');

    function openModal(preselectService) {
        if (preselectService && formServiceSelect) {
            for (let i = 0; i < formServiceSelect.options.length; i++) {
                if (formServiceSelect.options[i].value.includes(preselectService)) {
                    formServiceSelect.selectedIndex = i;
                    break;
                }
            }
        }
        
        // Always reset to Step 1 (Channel Selection) when opening
        if (modalStepSelector && modalStepForm && modalStepSuccess) {
            modalStepSelector.classList.add('active');
            modalStepForm.classList.remove('active');
            modalStepSuccess.classList.remove('active');
        }

        if (consultationModal) {
            consultationModal.showModal();
        }
    }

    function closeModal() {
        if (consultationModal) {
            consultationModal.close();
        }
    }

    // Step navigation actions
    if (channelOptCallback) {
        channelOptCallback.addEventListener('click', () => {
            if (formChannel) formChannel.value = "Direct Callback";
            if (formFlowBadge) formFlowBadge.textContent = "DIRECT PHONE CALLBACK";
            if (formReservedExclusive) formReservedExclusive.style.display = "none";
            if (formServiceSelect) formServiceSelect.required = false;
            if (formDate) formDate.required = false;
            if (formTimeSlot) formTimeSlot.required = false;
            
            if (modalStepSelector && modalStepForm) {
                modalStepSelector.classList.remove('active');
                modalStepForm.classList.add('active');
            }
        });
    }

    if (channelOptReserved) {
        channelOptReserved.addEventListener('click', () => {
            if (formChannel) formChannel.value = "In-Person / Reserved Slot";
            if (formFlowBadge) formFlowBadge.textContent = "RESERVED ADVISORY SLOT";
            if (formReservedExclusive) formReservedExclusive.style.display = "block";
            if (formServiceSelect) formServiceSelect.required = true;
            if (formDate) formDate.required = true;
            if (formTimeSlot) formTimeSlot.required = true;
            
            if (modalStepSelector && modalStepForm) {
                modalStepSelector.classList.remove('active');
                modalStepForm.classList.add('active');
            }
        });
    }

    if (modalBackBtn) {
        modalBackBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (modalStepSelector && modalStepForm) {
                modalStepForm.classList.remove('active');
                modalStepSelector.classList.add('active');
            }
        });
    }

    openConsultationBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const serviceAttr = btn.getAttribute('data-service');
            openModal(serviceAttr);
        });
    });

    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);

    if (consultationModal) {
        consultationModal.addEventListener('click', (e) => {
            const rect = consultationModal.getBoundingClientRect();
            const isInDialog = (rect.top <= e.clientY && e.clientY <= rect.top + rect.height &&
                rect.left <= e.clientX && e.clientX <= rect.left + rect.width);
            if (!isInDialog) {
                closeModal();
            }
        });
    }

    // Phone / WhatsApp validation & formatting (Digits-only, max 10 characters)
    const phoneInput = document.getElementById('form-phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
        });
    }

    // Date validation setup (Set minimum select value to today dynamically and enable visual click popup)
    if (formDate) {
        const todayStr = new Date().toLocaleDateString('en-CA'); // Matches YYYY-MM-DD local format
        formDate.setAttribute('min', todayStr);

        formDate.addEventListener('click', () => {
            if (typeof formDate.showPicker === 'function') {
                formDate.showPicker();
            }
        });
    }

    // Form Submission -> Firebase Dispatch & WhatsApp
    if (consultationForm) {
        consultationForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('form-name').value;
            const email = document.getElementById('form-email').value;
            const phone = document.getElementById('form-phone').value;
            
            const channel = formChannel ? formChannel.value : "Direct Callback";

            // Enforce exactly 10-digit number validation check
            if (phone.length !== 10) {
                alert("Please enter a valid 10-digit phone number.");
                return;
            }

            let leadObj;
            let formatDetailsText = `*Consultation Format:* ${channel}\n`;

            if (channel === 'In-Person / Reserved Slot') {
                const service = formServiceSelect ? formServiceSelect.value : "";
                const date = formDate ? formDate.value : "";
                const timeSlot = formTimeSlot ? formTimeSlot.value : "";
                const message = document.getElementById('form-message') ? document.getElementById('form-message').value : "";

                // Date validation (No past dates allowed)
                if (date) {
                    const selectedDate = new Date(date);
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    selectedDate.setHours(0, 0, 0, 0);
                    if (selectedDate < today) {
                        alert("Please select a current or future date for the consultation.");
                        return;
                    }
                } else {
                    alert("Please select a preferred date.");
                    return;
                }

                leadObj = { name, email, phone, service, date, timeSlot, message, channel };
                
                formatDetailsText += `*Service Requested:* ${service}\n` +
                                     `*Preferred Date:* ${date}\n` +
                                     `*Preferred Slot:* ${timeSlot}\n` +
                                     `*Project Overview:* ${message || 'N/A'}\n`;
            } else {
                leadObj = { name, email, phone, channel };
            }

            leadObj.id = Date.now();
            leadObj.timestamp = new Date().toLocaleString();

            dispatchLeadToFirebase(leadObj);

            // Trigger Google Ads Enhanced Conversion with in-page user_data
            if (typeof window.gtag_report_conversion === 'function') {
                window.gtag_report_conversion(null, {
                    name: name,
                    email: email,
                    phone: phone
                });
            }

            // Save lead locally for Admin Dashboard
            try {
                const storedLeads = JSON.parse(localStorage.getItem('elavatex_leads') || '[]');
                storedLeads.unshift(leadObj);
                localStorage.setItem('elavatex_leads', JSON.stringify(storedLeads));
            } catch (e) {
                console.error("Local lead save error:", e);
            }

            // Construct rich WhatsApp text
            const waText = encodeURIComponent(
                `*New Consultation Booking (ElavateX.com)*\n\n` +
                `*Name:* ${name}\n` +
                `*Email:* ${email}\n` +
                `*Phone:* ${phone}\n` +
                formatDetailsText +
                `\nSent via website: ElavateX.com`
            );

            const whatsappUrl = `https://wa.me/917676808068?text=${waText}`;

            // Transition to Step 3: Success Screen inside the modal
            if (modalStepForm && modalStepSuccess) {
                modalStepForm.classList.remove('active');
                modalStepSuccess.classList.add('active');
            }

            // Redirect to WhatsApp after 2 seconds delay
            setTimeout(() => {
                closeModal();
                window.open(whatsappUrl, '_blank');
            }, 2000);
        });
    }

    // ----------------------------------------------------------------------
    // 9. INTERACTIVE PROJECT DISCOVERY CHIP SYSTEM & FORM ROUTER
    // ----------------------------------------------------------------------
    function initInteractiveChips() {
        const allChips = document.querySelectorAll('.interactive-chip');
        allChips.forEach(chip => {
            chip.addEventListener('click', () => {
                const group = chip.getAttribute('data-group');
                const val = chip.getAttribute('data-val');
                const form = chip.closest('form');
                if (!form) return;

                const siblings = form.querySelectorAll(`.interactive-chip[data-group="${group}"]`);
                siblings.forEach(s => s.classList.remove('active'));
                chip.classList.add('active');

                const hiddenInput = form.querySelector(`input[name="${group}"], input#inp-selected-${group}, input#inp-${group}`);
                if (hiddenInput) {
                    hiddenInput.value = val;
                }
            });
        });
    }
    initInteractiveChips();

    function setupUniversalProjectForm(formId, isPageMode) {
        const form = document.getElementById(formId);
        if (!form) return;

        const phoneInput = form.querySelector('input[type="tel"]');
        if (phoneInput) {
            phoneInput.addEventListener('input', (e) => {
                e.target.value = e.target.value.replace(/\D/g, '').slice(0, 15);
            });
        }

        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const name = (form.querySelector('input[name="name"], #inp-name') || {}).value || '';
            const phone = (form.querySelector('input[name="phone"], #inp-phone') || {}).value || '';
            const email = (form.querySelector('input[name="email"], #inp-email') || {}).value || 'N/A';
            
            let service = '';
            const activeServiceChip = form.querySelector('.interactive-chip[data-group="service"].active');
            if (activeServiceChip) {
                service = activeServiceChip.getAttribute('data-val') || activeServiceChip.textContent.trim();
            } else {
                const serviceSelect = form.querySelector('#inp-service, select[name="service"]');
                service = serviceSelect ? serviceSelect.value : 'Custom Web & SaaS Development';
            }

            let budget = 'Flexible / Discuss Scope';
            const activeBudgetChip = form.querySelector('.interactive-chip[data-group="budget"].active');
            if (activeBudgetChip) {
                budget = activeBudgetChip.getAttribute('data-val') || activeBudgetChip.textContent.trim();
            }

            let timeline = 'Standard (1-2 Months)';
            const activeTimelineChip = form.querySelector('.interactive-chip[data-group="timeline"].active');
            if (activeTimelineChip) {
                timeline = activeTimelineChip.getAttribute('data-val') || activeTimelineChip.textContent.trim();
            }

            const message = (form.querySelector('textarea[name="message"], #inp-message') || {}).value || 'N/A';
            const statusEl = form.querySelector('.form-status-alert, #inpage-form-status');
            const successCard = document.getElementById('discovery-form-success');

            if (phone.trim().length < 8 || phone.trim().length > 15) {
                alert('Please enter a valid 8–15 digit WhatsApp/phone number (including country code if outside India).');
                return;
            }

            const leadObj = {
                id: Date.now(),
                name: name.trim(),
                phone: phone.trim(),
                email: email.trim(),
                service: service.trim(),
                budget: budget.trim(),
                timeline: timeline.trim(),
                message: message.trim(),
                channel: isPageMode ? 'Dedicated Contact Page' : 'Homepage Discovery Hub',
                timestamp: new Date().toLocaleString()
            };

            dispatchLeadToFirebase(leadObj);

            // Trigger Google Ads Enhanced Conversion with in-page user_data
            if (typeof window.gtag_report_conversion === 'function') {
                window.gtag_report_conversion(null, {
                    name: name,
                    email: email,
                    phone: phone
                });
            }

            try {
                const storedLeads = JSON.parse(localStorage.getItem('elavatex_leads') || '[]');
                storedLeads.unshift(leadObj);
                localStorage.setItem('elavatex_leads', JSON.stringify(storedLeads));
            } catch (err) {
                console.error('Lead storage error:', err);
            }

            if (statusEl) {
                statusEl.style.display = 'block';
                statusEl.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align:middle; margin-right:4px;"><polyline points="20 6 9 17 4 12"/></svg>Connecting you to WhatsApp with your project specifications...';
            }

            if (successCard) {
                form.style.display = 'none';
                successCard.style.display = 'block';
                const successName = successCard.querySelector('.client-name-slot');
                if (successName) successName.textContent = name.trim();
            }

            const waText = encodeURIComponent(
                `*New Project Discovery Brief (ElavateX.com)*\n\n` +
                `*Client Name:* ${name.trim()}\n` +
                `*WhatsApp / Phone:* ${phone.trim()}\n` +
                (email !== 'N/A' && email ? `*Email:* ${email.trim()}\n` : '') +
                `*Service Needed:* ${service.trim()}\n` +
                `*Approx. Budget:* ${budget.trim()}\n` +
                `*Target Timeline:* ${timeline.trim()}\n` +
                `*Project Overview:* ${message.trim() || 'N/A'}\n\n` +
                `_Sent directly via ElavateX Discovery Desk_`
            );

            const whatsappUrl = `https://wa.me/917676808068?text=${waText}`;

            setTimeout(() => {
                window.open(whatsappUrl, '_blank');
            }, 800);
        });
    }

    setupUniversalProjectForm('inpage-contact-form', false);
    setupUniversalProjectForm('project-discovery-form', true);

    // ----------------------------------------------------------------------
    // 9b. Universal Google Ads Contact Conversion Tracking
    // Fires conversion event on phone calls, WhatsApp clicks, and contact actions
    // ----------------------------------------------------------------------
    document.addEventListener('click', (e) => {
        const contactTarget = e.target.closest('a[href^="tel:"], a[href*="wa.me"], a[href*="whatsapp.com"], a[href^="whatsapp:"], .btn-whatsapp, .btn-submit-discovery, .drawer-cta-whatsapp');
        if (contactTarget && typeof window.gtag_report_conversion === 'function') {
            window.gtag_report_conversion();
        }
    }, { capture: true });

    // ----------------------------------------------------------------------
    // 10. Header Navbar Scroll, Mobile Menu Drawer & Bottom Dock Router
    // ----------------------------------------------------------------------
    const navbar = document.getElementById('navbar') || document.getElementById('main-navbar');
    const mobileToggle = document.getElementById('mobile-toggle');
    const mobileDrawer = document.getElementById('mobile-drawer');
    const drawerClose = document.getElementById('drawer-close');
    const drawerBackdrop = document.getElementById('drawer-backdrop');
    const drawerLinks = document.querySelectorAll('.drawer-link, .drawer-link-item');
    const bottomDockMenuBtn = document.getElementById('bottom-dock-menu-btn');

    window.addEventListener('scroll', () => {
        if (navbar) {
            navbar.classList.toggle('scrolled', window.scrollY > 40);
        }

        // Active Bottom Dock Item Sync
        const dockItems = document.querySelectorAll('.mobile-bottom-dock .dock-item[data-dock]');
        if (dockItems.length > 0) {
            const scrollPos = window.scrollY + 200;
            const useMobileSections = window.innerWidth <= 768 && document.getElementById('m-top');
            const sections = useMobileSections
                ? [
                    { id: 'm-top', key: 'home' },
                    { id: 'm-services', key: 'services' },
                    { id: 'm-projects', key: 'portfolio' },
                    { id: 'm-quote', key: 'contact' }
                  ]
                : [
                    { id: 'hero', key: 'home' },
                    { id: 'services', key: 'services' },
                    { id: 'portfolio', key: 'portfolio' },
                    { id: 'contact', key: 'contact' }
                  ];

            let currentKey = 'home';
            sections.forEach(sec => {
                const el = document.getElementById(sec.id);
                if (el && el.offsetTop <= scrollPos) {
                    currentKey = sec.key;
                }
            });

            dockItems.forEach(item => {
                if (item.getAttribute('data-dock') === currentKey) {
                    item.classList.add('active');
                } else if (item.getAttribute('data-dock') !== 'whatsapp' && item.getAttribute('data-dock') !== 'menu') {
                    item.classList.remove('active');
                }
            });
        }
    }, { passive: true });

    // Route desktop hash links to mobile sections on <= 768px across all pages
    document.addEventListener('click', (e) => {
        if (window.innerWidth > 768 || !document.getElementById('m-top')) return;
        const anchor = e.target.closest('a[href^="#"]');
        if (!anchor) return;
        const mobileTargetMap = {
            '#hero': '#m-top',
            '#services': '#m-services',
            '#portfolio': '#m-projects',
            '#testimonials': '#testimonials',
            '#faq': '#faq',
            '#contact': '#m-quote',
            '#project-form-anchor': '#m-quote',
            '#pricing-anchor': '#m-quote',
            '#web-projects': '#m-web-projects',
            '#app-projects': '#m-app-projects'
        };
        const mappedSelector = mobileTargetMap[anchor.getAttribute('href')];
        if (!mappedSelector) return;
        const targetEl = document.querySelector(mappedSelector);
        if (targetEl) {
            e.preventDefault();
            closeMobileDrawer();
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });

    // ----------------------------------------------------------------------
    // 10b. Shared Professional Consultation Form Builder & WhatsApp Dispatcher
    // Collects: Name, Mobile, Email, Services (incl. SEO & Google Ads),
    // Connection Mode (Call / Direct Meeting), Preferred Date & Timing
    // ----------------------------------------------------------------------
    const CONSULTATION_SERVICES = [
        { label: 'Web & SaaS', val: 'Website & SaaS Development' },
        { label: 'Mobile App', val: 'Mobile App (iOS & Android)' },
        { label: 'Social Media', val: 'Social Media & Paid Ads' },
        { label: 'SEO Growth', val: 'SEO (Search Engine Optimization)' },
        { label: 'Google Ads', val: 'Google Ads & Lead Campaigns' },
        { label: 'Custom Design', val: 'Customized Design & UI/UX' }
    ];

    function getTodayDateISO() {
        return new Date().toLocaleDateString('en-CA');
    }

    function buildProfessionalConsultationMarkup(prefix, defaultService, submitLabel) {
        const todayISO = getTodayDateISO();
        const chipsHtml = CONSULTATION_SERVICES.map((svc, idx) => {
            const isDefault = defaultService
                ? svc.val.toLowerCase().includes(defaultService.toLowerCase()) || defaultService.toLowerCase().includes(svc.label.toLowerCase())
                : idx === 0;
            return `<button type="button" class="pro-svc-chip${isDefault ? ' active' : ''}" data-val="${svc.val}">${svc.label}</button>`;
        }).join('');

        return `
            <div class="pro-field">
                <label for="${prefix}-name">Full Name *</label>
                <input type="text" id="${prefix}-name" class="pro-input" placeholder="Enter your full name" required>
            </div>
            <div class="pro-field">
                <label for="${prefix}-phone">Mobile / WhatsApp Number *</label>
                <input type="tel" id="${prefix}-phone" class="pro-input" inputmode="numeric" placeholder="WhatsApp / Phone (+91 / Intl)" required>
            </div>
            <div class="pro-field">
                <label for="${prefix}-email">Email ID *</label>
                <input type="email" id="${prefix}-email" class="pro-input" placeholder="you@company.com" required>
            </div>
            <div class="pro-field">
                <label>Services Looking For (Select one or more) *</label>
                <div class="pro-svc-grid" id="${prefix}-service-grid">${chipsHtml}</div>
            </div>
            <div class="pro-field">
                <label>How Would You Like to Connect? *</label>
                <div class="pro-connect-grid" id="${prefix}-connect-grid">
                    <button type="button" class="pro-connect-btn active" data-val="Phone Call">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                        <span>Phone Call</span>
                    </button>
                    <button type="button" class="pro-connect-btn" data-val="Direct Meeting">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                        <span>Direct Meeting</span>
                    </button>
                </div>
            </div>
            <div class="pro-timing-grid">
                <div class="pro-field">
                    <label for="${prefix}-date">Preferred Date *</label>
                    <input type="date" id="${prefix}-date" class="pro-input" min="${todayISO}" value="${todayISO}" required>
                </div>
                <div class="pro-field">
                    <label for="${prefix}-time">Preferred Timing *</label>
                    <select id="${prefix}-time" class="pro-input" required>
                        <option value="Morning (10 AM - 1 PM)">Morning (10 AM - 1 PM)</option>
                        <option value="Afternoon (2 PM - 5 PM)">Afternoon (2 PM - 5 PM)</option>
                        <option value="Evening (6 PM - 9 PM)">Evening (6 PM - 9 PM)</option>
                        <option value="Flexible / Anytime">Flexible / Anytime</option>
                    </select>
                </div>
            </div>
            <div class="pro-form-error" id="${prefix}-error"></div>
            <button type="submit" class="six-sec-submit-btn">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2z"/></svg>
                <span>${submitLabel || 'Book Free Consultation on WhatsApp &rarr;'}</span>
            </button>
        `;
    }

    function dispatchWhatsAppQuickQuote({ name, phone, email, services, connectVia, preferredDate, preferredTime, sourceLabel }) {
        const cleanDigits = String(phone || '').replace(/\D/g, '');
        const cleanEmail = String(email || '').trim().toLowerCase();
        if (!name || name.trim().length < 2) {
            return { ok: false, error: 'Please enter your full name.' };
        }
        if (cleanDigits.length < 10 || cleanDigits.length > 15) {
            return { ok: false, error: 'Please enter a valid 10-digit mobile number.' };
        }
        if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return { ok: false, error: 'Please enter a valid email address.' };
        }
        if (!services || services.length === 0) {
            return { ok: false, error: 'Please select at least one service.' };
        }

        const cleanName = name.trim();
        const cleanServiceList = Array.isArray(services) ? services.join(', ') : String(services);
        const cleanConnect = connectVia || 'Phone Call';
        const cleanDate = preferredDate || getTodayDateISO();
        const cleanTime = preferredTime || 'Flexible / Anytime';
        const viewMode = window.innerWidth <= 768 ? 'Mobile View' : 'Desktop View';

        const leadObj = {
            id: Date.now(),
            name: cleanName,
            phone: cleanDigits,
            email: cleanEmail,
            service: cleanServiceList,
            connectVia: cleanConnect,
            date: cleanDate,
            timeSlot: cleanTime,
            channel: sourceLabel || `Consultation Form (${viewMode})`,
            timestamp: new Date().toLocaleString()
        };

        dispatchLeadToFirebase(leadObj);

        if (typeof window.gtag_report_conversion === 'function') {
            window.gtag_report_conversion(null, { name: cleanName, email: cleanEmail, phone: cleanDigits });
        }

        try {
            const storedLeads = JSON.parse(localStorage.getItem('elavatex_leads') || '[]');
            storedLeads.unshift(leadObj);
            localStorage.setItem('elavatex_leads', JSON.stringify(storedLeads));
        } catch (err) {
            console.error('Lead storage error:', err);
        }

        const waText = encodeURIComponent(
            `*Free Consultation & Quotation Request (ElavateX.com)*\n\n` +
            `*Name:* ${cleanName}\n` +
            `*Mobile Number:* ${cleanDigits}\n` +
            `*Email ID:* ${cleanEmail}\n` +
            `*Service(s) Needed:* ${cleanServiceList}\n` +
            `*Connect Mode:* ${cleanConnect}\n` +
            `*Preferred Timing:* ${cleanDate} • ${cleanTime}\n` +
            `*Source:* ${leadObj.channel}\n\n` +
            `Hi ElavateX, please schedule my free consultation and share a quotation.`
        );
        const whatsappUrl = `https://wa.me/917676808068?text=${waText}`;

        window.open(whatsappUrl, '_blank', 'noopener');
        return { ok: true, whatsappUrl };
    }

    function wireConsultationForm(formEl, prefix, sourceLabel, onSuccess) {
        if (!formEl) return;
        const phoneInp = document.getElementById(`${prefix}-phone`);
        const errorEl = document.getElementById(`${prefix}-error`);
        const serviceChips = formEl.querySelectorAll('.pro-svc-chip');
        const connectBtns = formEl.querySelectorAll('.pro-connect-btn');

        // Ensure at least 1 service chip active
        if (!formEl.querySelector('.pro-svc-chip.active') && serviceChips.length > 0) {
            serviceChips[0].classList.add('active');
        }

        serviceChips.forEach(chip => {
            chip.addEventListener('click', () => {
                const activeCount = formEl.querySelectorAll('.pro-svc-chip.active').length;
                if (chip.classList.contains('active') && activeCount <= 1) return;
                chip.classList.toggle('active');
            });
        });

        connectBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                connectBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });

        if (phoneInp) {
            phoneInp.addEventListener('input', (e) => {
                e.target.value = e.target.value.replace(/\D/g, '').slice(0, 15);
            });
        }

        formEl.addEventListener('submit', (e) => {
            e.preventDefault();
            if (errorEl) errorEl.style.display = 'none';

            const selectedServices = Array.from(formEl.querySelectorAll('.pro-svc-chip.active'))
                .map(c => c.getAttribute('data-val'));
            const activeConnect = formEl.querySelector('.pro-connect-btn.active');

            const res = dispatchWhatsAppQuickQuote({
                name: (document.getElementById(`${prefix}-name`) || {}).value,
                phone: (phoneInp || {}).value,
                email: (document.getElementById(`${prefix}-email`) || {}).value,
                services: selectedServices,
                connectVia: activeConnect ? activeConnect.getAttribute('data-val') : 'Phone Call',
                preferredDate: (document.getElementById(`${prefix}-date`) || {}).value,
                preferredTime: (document.getElementById(`${prefix}-time`) || {}).value,
                sourceLabel
            });

            if (!res.ok) {
                if (errorEl) {
                    errorEl.textContent = res.error;
                    errorEl.style.display = 'block';
                }
                return;
            }
            if (typeof onSuccess === 'function') onSuccess(res);
        });
    }

    // Hydrate & bind unified professional form on all inline mobile quote sections
    const mobileInlineQuoteForm = document.getElementById('mobile-inline-quote-form');
    if (mobileInlineQuoteForm) {
        const existingSelect = document.getElementById('m-inp-service');
        const defaultSvc = existingSelect ? existingSelect.value : 'Website & SaaS Development';
        const statusEl = document.getElementById('m-quote-status');

        mobileInlineQuoteForm.className = 'pro-consult-form';
        mobileInlineQuoteForm.setAttribute('novalidate', 'true');
        mobileInlineQuoteForm.innerHTML = buildProfessionalConsultationMarkup(
            'm-pro',
            defaultSvc,
            'Book Free Consultation on WhatsApp &rarr;'
        ) + '<div id="m-quote-status" class="m-quote-status" style="display:none;"></div>';

        const hydratedStatus = document.getElementById('m-quote-status') || statusEl;
        wireConsultationForm(mobileInlineQuoteForm, 'm-pro', 'Mobile Consultation Form', (res) => {
            if (hydratedStatus) {
                hydratedStatus.style.display = 'block';
                hydratedStatus.style.color = '#34d399';
                hydratedStatus.innerHTML = `Opening WhatsApp... <a href="${res.whatsappUrl}" target="_blank" rel="noopener" style="color:#ffffff;text-decoration:underline;">Tap here if not redirected</a>`;
            }
        });
    }

    // ----------------------------------------------------------------------
    // 10c. 6-Second Auto-Popup: Free Consultation & Quotation -> WhatsApp
    // ----------------------------------------------------------------------
    function initSixSecLeadPopup() {
        let backdrop = document.getElementById('six-sec-lead-modal');
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = 'six-sec-lead-modal';
            backdrop.className = 'six-sec-modal-backdrop';
            backdrop.setAttribute('role', 'dialog');
            backdrop.setAttribute('aria-modal', 'true');
            backdrop.setAttribute('aria-hidden', 'true');
            backdrop.innerHTML = `
                <div class="six-sec-modal-card">
                    <button type="button" class="six-sec-close-btn" id="six-sec-close-btn" aria-label="Close popup">&times;</button>
                    <div id="six-sec-form-view">
                        <div class="six-sec-badge">
                            <span class="six-sec-badge-dot"></span>
                            <span>FREE CONSULTATION &amp; QUOTATION</span>
                        </div>
                        <h3 class="six-sec-title">Get Your Free Consultation &amp; Quote</h3>
                        <p class="six-sec-subtitle">Tell us your contact info, required services, and preferred time — we will connect on your chosen mode.</p>
                        <form id="six-sec-lead-form" class="pro-consult-form" novalidate>
                            ${buildProfessionalConsultationMarkup('six-sec', 'Website & SaaS Development', 'Send & Book Consultation on WhatsApp &rarr;')}
                            <div class="six-sec-note">100% Free Consultation &bull; <span style="white-space:nowrap;">+91 7676808068</span></div>
                        </form>
                    </div>
                    <div id="six-sec-success-view" class="six-sec-success-box" style="display:none;">
                        <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.4"><circle cx="12" cy="12" r="10"/><polyline points="8 12 11 15 16 9"/></svg>
                        <h4>Consultation Request Ready!</h4>
                        <p>Thank you. Your preferred connection mode and timing are sent—our team will contact you shortly.</p>
                        <a id="six-sec-wa-fallback" href="https://wa.me/917676808068" target="_blank" rel="noopener" class="six-sec-submit-btn" style="text-decoration:none;">Open WhatsApp Now &rarr;</a>
                    </div>
                </div>
            `;
            document.body.appendChild(backdrop);
        }

        const closeBtn = document.getElementById('six-sec-close-btn');
        const form = document.getElementById('six-sec-lead-form');
        const formView = document.getElementById('six-sec-form-view');
        const successView = document.getElementById('six-sec-success-view');
        const waFallback = document.getElementById('six-sec-wa-fallback');

        let hasInteractedOrSubmitted = false;

        function selectServiceSingle(val) {
            if (!val || !form) return;
            const chips = form.querySelectorAll('.pro-svc-chip');
            let matched = false;
            chips.forEach(c => {
                const isMatch = c.getAttribute('data-val').toLowerCase().includes(val.toLowerCase()) || val.toLowerCase().includes(c.textContent.trim().toLowerCase());
                c.classList.toggle('active', isMatch);
                if (isMatch) matched = true;
            });
            if (!matched && chips[0]) chips[0].classList.add('active');
        }

        function openSixSecModal(preselectService) {
            if (formView && successView) {
                formView.style.display = 'block';
                successView.style.display = 'none';
            }
            const errEl = document.getElementById('six-sec-error');
            if (errEl) errEl.style.display = 'none';
            if (preselectService) selectServiceSingle(preselectService);
            backdrop.classList.add('open');
            backdrop.setAttribute('aria-hidden', 'false');
        }

        function closeSixSecModal() {
            hasInteractedOrSubmitted = true;
            backdrop.classList.remove('open');
            backdrop.setAttribute('aria-hidden', 'true');
        }

        if (closeBtn) closeBtn.addEventListener('click', closeSixSecModal);
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) closeSixSecModal();
        });

        document.addEventListener('click', (e) => {
            const trigger = e.target.closest('.open-quick-quote-btn');
            if (trigger) {
                e.preventDefault();
                openSixSecModal(trigger.getAttribute('data-service'));
            }
        });

        wireConsultationForm(form, 'six-sec', '6-Sec Free Quote Popup', (res) => {
            hasInteractedOrSubmitted = true;
            if (waFallback) waFallback.href = res.whatsappUrl;
            if (formView && successView) {
                formView.style.display = 'none';
                successView.style.display = 'block';
            }
        });

        // Trigger smoothly once visitor scrolls past 45% of the showcase (skip dedicated form/legal/brochure pages)
        const path = window.location.pathname.toLowerCase();
        const isContactPage = path.includes('/contact') || path.includes('/advertise') || path.includes('/brochure') || path.includes('/privacy-policy') || path.includes('/terms');
        if (!isContactPage) {
            const maybeOpenPopup = () => {
                const otherModalOpen = document.querySelector('dialog[open]') || document.querySelector('.chat-drawer.open');
                if (!hasInteractedOrSubmitted && !otherModalOpen) {
                    hasInteractedOrSubmitted = true;
                    openSixSecModal();
                }
            };
            const onScrollPopup = () => {
                const docHeight = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
                if (window.scrollY / docHeight >= 0.45) {
                    window.removeEventListener('scroll', onScrollPopup);
                    maybeOpenPopup();
                }
            };
            window.addEventListener('scroll', onScrollPopup, { passive: true });
            setTimeout(maybeOpenPopup, 28000);
        }
    }
    initSixSecLeadPopup();

    // ----------------------------------------------------------------------
    // 10d. Modern Mobile Interactive Studio Hub (Service Tabs, Live Styles & Carousel Dots)
    // ----------------------------------------------------------------------
    function initMobileInteractiveHub() {
        const svcData = {
            web: {
                badge: 'NEXT.JS 15 &bull; REACT &bull; 10&ndash;21 DAYS',
                title: 'Website &amp; SaaS Development',
                desc: 'Fast, SEO-ready business websites, e-commerce stores &amp; custom web platforms engineered from scratch.',
                checks: ['100/100 Speed &amp; Mobile-First UI', 'Admin Dashboards, CRM &amp; Payment APIs', '100% Source Code &amp; IP Ownership'],
                link: 'services/web-development.html',
                linkLabel: 'Explore Web Suite &rarr;',
                quoteSvc: 'Website & SaaS Development'
            },
            app: {
                badge: 'FLUTTER &bull; SWIFT &bull; iOS &amp; ANDROID',
                title: 'Mobile App Development',
                desc: 'Smooth 60FPS mobile applications for iOS &amp; Android with push alerts, UPI/Stripe &amp; store publishing.',
                checks: ['Single Codebase for iOS &amp; Android', 'Offline Sync, GPS &amp; Instant Alerts', 'Play Store &amp; App Store Launch Included'],
                link: 'services/mobile-app-development.html',
                linkLabel: 'Explore App Suite &rarr;',
                quoteSvc: 'Mobile App (iOS & Android)'
            },
            growth: {
                badge: 'SEO &bull; GOOGLE ADS &bull; META LEADS',
                title: 'SEO, Google Ads &amp; Social Growth',
                desc: 'Full-funnel search ranking, Google Call/Lead Ads, Instagram Reels &amp; conversion tracking.',
                checks: ['Technical SEO &amp; Google Maps Ranking', 'High-ROI Google &amp; Meta Lead Campaigns', 'Live Conversion Tracking &amp; Weekly Reports'],
                link: 'services/social-media-management.html',
                linkLabel: 'Explore Growth Suite &rarr;',
                quoteSvc: 'SEO (Search Engine Optimization)'
            },
            custom: {
                badge: '100% BESPOKE &bull; ZERO TEMPLATES',
                title: 'Customized UI/UX &amp; Branding',
                desc: 'Tailor-made interfaces crafted around your brand identity, animations, and customer conversion journey.',
                checks: ['Custom Figma/Code Design System', 'Interactive Micro-Animations &amp; 3D UI', 'Built to Convert on Mobile &amp; Desktop'],
                link: 'styles.html',
                linkLabel: 'Explore Live Styles &rarr;',
                quoteSvc: 'Customized Design & UI/UX'
            }
        };

        const svcTabs = document.querySelectorAll('#m-svc-tabs .m-svc-tab');
        const svcStage = document.getElementById('m-svc-stage');
        if (svcTabs.length > 0 && svcStage) {
            svcTabs.forEach(tab => {
                tab.addEventListener('click', () => {
                    const key = tab.getAttribute('data-svc-key');
                    const data = svcData[key];
                    if (!data) return;

                    svcTabs.forEach(t => {
                        t.classList.remove('active');
                        t.setAttribute('aria-selected', 'false');
                    });
                    tab.classList.add('active');
                    tab.setAttribute('aria-selected', 'true');

                    svcStage.classList.remove('m-animate-pop');
                    void svcStage.offsetWidth;
                    svcStage.innerHTML = `
                        <div class="m-svc-stage-head">
                            <span class="m-svc-badge">${data.badge}</span>
                            <h3>${data.title}</h3>
                            <p>${data.desc}</p>
                        </div>
                        <ul class="m-svc-checks">
                            ${data.checks.map(c => `<li><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg><span>${c}</span></li>`).join('')}
                        </ul>
                        <div class="m-svc-actions">
                            <a href="${data.link}" class="m-link-pill">${data.linkLabel}</a>
                            <button type="button" class="m-quote-pill open-quick-quote-btn" data-service="${data.quoteSvc}">Get Free Quote</button>
                        </div>
                    `;
                    svcStage.classList.add('m-animate-pop');
                });
            });
        }

        const styleThemes = {
            bento: {
                cls: 'theme-bento',
                tag: 'BENTO SAAS GRID',
                title: 'Clean Modular SaaS Aesthetic',
                desc: 'Sharp bento grid cards, crisp contrast &amp; high conversion flow for tech startups and modern brands.'
            },
            glass: {
                cls: 'theme-glass',
                tag: 'GLASSMORPHISM 3D',
                title: 'Frosted Depth &amp; Luminous Cards',
                desc: 'Translucent blur layers with ambient indigo glow—ideal for AI platforms, fintech &amp; modern apps.'
            },
            luxury: {
                cls: 'theme-luxury',
                tag: 'LUXURY EDITORIAL',
                title: 'Warm Serif &amp; Gold Authority',
                desc: 'Refined editorial spacing &amp; high-trust prestige designed for real estate, clinics &amp; advisory firms.'
            },
            cyber: {
                cls: 'theme-cyber',
                tag: 'CYBER DARK &amp; WEBGL',
                title: 'High-Contrast Neon &amp; 3D Motion',
                desc: 'Obsidian dark canvas, glowing accents &amp; interactive 3D motion built for gaming, SaaS &amp; deep tech.'
            },
            custom: {
                cls: 'theme-custom',
                tag: '100% BESPOKE SYSTEM',
                title: 'Tailor-Made From Zero For Your Brand',
                desc: 'Custom color psychology, unique animations, and bespoke layouts crafted exclusively around your goals.'
            }
        };

        const styleTabs = document.querySelectorAll('#m-style-pills-row .m-style-tab');
        const previewBox = document.getElementById('m-style-preview-box');
        if (styleTabs.length > 0 && previewBox) {
            const tagEl = document.getElementById('m-preview-tag');
            const titleEl = document.getElementById('m-preview-title');
            const descEl = document.getElementById('m-preview-desc');

            styleTabs.forEach(tab => {
                tab.addEventListener('click', () => {
                    const key = tab.getAttribute('data-style-key');
                    const cfg = styleThemes[key];
                    if (!cfg) return;

                    styleTabs.forEach(t => t.classList.remove('active'));
                    tab.classList.add('active');

                    previewBox.className = `m-style-preview-box ${cfg.cls} m-animate-pop`;
                    if (tagEl) tagEl.innerHTML = cfg.tag;
                    if (titleEl) titleEl.innerHTML = cfg.title;
                    if (descEl) descEl.innerHTML = cfg.desc;
                });
            });
        }

        const carousel = document.getElementById('m-projects-carousel');
        const dotsWrap = document.getElementById('m-carousel-dots');
        if (carousel && dotsWrap) {
            const dots = dotsWrap.querySelectorAll('span');
            carousel.addEventListener('scroll', () => {
                const slides = carousel.querySelectorAll('.m-project-slide');
                if (slides.length === 0) return;
                const slideWidth = slides[0].offsetWidth + 14;
                const activeIdx = Math.min(dots.length - 1, Math.max(0, Math.round(carousel.scrollLeft / slideWidth)));
                dots.forEach((d, idx) => d.classList.toggle('active', idx === activeIdx));
            }, { passive: true });
        }
    }
    initMobileInteractiveHub();

    function openMobileDrawer() {
        if (mobileDrawer) {
            mobileDrawer.classList.add('open');
            document.body.style.overflow = 'hidden';
        }
    }

    function closeMobileDrawer() {
        if (mobileDrawer) {
            mobileDrawer.classList.remove('open');
            document.body.style.overflow = '';
        }
    }

    if (mobileToggle) {
        mobileToggle.addEventListener('click', openMobileDrawer);
    }
    if (bottomDockMenuBtn) {
        bottomDockMenuBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (mobileDrawer && mobileDrawer.classList.contains('open')) {
                closeMobileDrawer();
            } else {
                openMobileDrawer();
            }
        });
    }
    if (drawerClose) {
        drawerClose.addEventListener('click', closeMobileDrawer);
    }
    if (drawerBackdrop) {
        drawerBackdrop.addEventListener('click', closeMobileDrawer);
    }

    drawerLinks.forEach(link => {
        link.addEventListener('click', () => {
            closeMobileDrawer();
        });
    });

    // ----------------------------------------------------------------------
    // 10.5 Delegated Social Links Premium Click Animations & Coming Soon Toasts
    // ----------------------------------------------------------------------
    function showToast(message) {
        const existingToast = document.querySelector('.custom-toast');
        if (existingToast) existingToast.remove();

        const toast = document.createElement('div');
        toast.className = 'custom-toast';
        toast.innerHTML = `<span>${message}</span>`;
        document.body.appendChild(toast);

        // Center on screen horizontally and slide up
        gsap.fromTo(toast,
            { opacity: 0, y: 30, scale: 0.9, x: "-50%" },
            { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: "power2.out" }
        );

        setTimeout(() => {
            gsap.to(toast, {
                opacity: 0,
                y: -15,
                duration: 0.25,
                ease: "power2.in",
                onComplete: () => toast.remove()
            });
        }, 2200);
    }

    document.addEventListener('click', (e) => {
        // 1. Instagram Redirect Animations
        const instaLink = e.target.closest('a[href*="instagram.com/elavatex_dev"]');
        if (instaLink) {
            e.preventDefault();
            const targetUrl = instaLink.getAttribute('href');
            const isIconBtn = instaLink.classList.contains('social-icon-btn');

            if (isIconBtn) {
                gsap.timeline({
                    onComplete: () => {
                        window.open(targetUrl, '_blank');
                    }
                })
                .to(instaLink, {
                    rotateY: 360,
                    scale: 1.3,
                    backgroundColor: "#e1306c",
                    color: "#ffffff",
                    boxShadow: "0 0 20px rgba(225, 48, 108, 0.6)",
                    duration: 0.55,
                    ease: "back.out(1.7)"
                })
                .to(instaLink, {
                    scale: 1,
                    rotateY: 360,
                    boxShadow: "0 0 0px rgba(0,0,0,0)",
                    duration: 0.15,
                    clearProps: "all"
                });
            } else {
                gsap.timeline({
                    onComplete: () => {
                        window.open(targetUrl, '_blank');
                    }
                })
                .to(instaLink, {
                    scale: 1.08,
                    color: "#e1306c",
                    textShadow: "0 0 8px rgba(225, 48, 108, 0.4)",
                    x: 6,
                    duration: 0.22,
                    ease: "power2.out"
                })
                .to(instaLink, {
                    scale: 1,
                    x: 0,
                    duration: 0.2,
                    ease: "power2.in",
                    clearProps: "all"
                });
            }
            return;
        }

        // 2. Facebook / LinkedIn direct discovery routing (no dead-end placeholder)
        const socialRedirectBtn = e.target.closest('.social-icon-btn.facebook, .social-icon-btn.linkedin');
        if (socialRedirectBtn) {
            e.preventDefault();
            window.location.href = 'contact.html#project-form-anchor';
            return;
        }
    });

    // ===================================================================
    // 11. PREMIUM SCROLL REVEAL ANIMATIONS (GSAP + ScrollTrigger)
    // ===================================================================
    const revealItems = document.querySelectorAll('.reveal-item');
    if ('IntersectionObserver' in window) {
        const observerOptions = {
            root: null,
            rootMargin: '0px 0px -8% 0px', // Trigger slightly before entering view
            threshold: 0.05 // Trigger when 5% is visible
        };

        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('reveal-active');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, observerOptions);

        revealItems.forEach(item => {
            revealObserver.observe(item);
        });
    } else {
        // Fallback for older browsers: show all items immediately
        revealItems.forEach(item => {
            item.classList.add('reveal-active');
        });
    }

    // ===================================================================
    // 12. FAQ ACCORDION EXPAND / COLLAPSE ENGINE
    // ===================================================================
    const faqQuestions = document.querySelectorAll('.faq-question');
    faqQuestions.forEach(questionBtn => {
        questionBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const faqItem = questionBtn.closest('.faq-item');
            if (!faqItem) return;
            const faqAnswer = faqItem.querySelector('.faq-answer');
            const faqIcon = questionBtn.querySelector('.faq-icon');

            const isOpen = faqItem.classList.contains('active');

            // Close all open FAQs for clean single-accordion feel
            document.querySelectorAll('.faq-item').forEach(item => {
                item.classList.remove('active');
                const ans = item.querySelector('.faq-answer');
                const ic = item.querySelector('.faq-icon');
                if (ans) {
                    ans.style.maxHeight = null;
                    ans.style.padding = '0 1.8rem';
                }
                if (ic) ic.textContent = '+';
            });

            if (!isOpen && faqAnswer) {
                faqItem.classList.add('active');
                faqAnswer.style.maxHeight = (faqAnswer.scrollHeight + 40) + 'px';
                faqAnswer.style.padding = '0.8rem 1.8rem 1.4rem';
                if (faqIcon) faqIcon.textContent = '−';
            }
        });
    });

    // ===================================================================
    // 12b. INTERACTIVE PROJECT SCOPE & COST ESTIMATOR ENGINE
    // ===================================================================
    const estPlatformBtns = document.querySelectorAll('.est-choice-btn');
    const estSpeedBtns = document.querySelectorAll('.est-speed-btn');
    const estFeatureInputs = document.querySelectorAll('.est-feature-chip input');
    
    const estSummaryPlatform = document.getElementById('est-summary-platform');
    const estSummaryTimelineDesc = document.getElementById('est-summary-timeline-desc');
    const estCalcTime = document.getElementById('est-calc-time');
    const estSelectedList = document.getElementById('est-selected-list');
    const estWhatsappBtn = document.getElementById('est-whatsapp-btn');

    let currentPlatform = "Web Application";
    let baseDays = 14;
    let currentSpeed = "Rapid MVP";
    let speedDesc = "Rapid MVP Launch (10–21 Days)";
    let speedMultiplier = 1;

    function updateEstimator() {
        if (!estSummaryPlatform) return;

        let featureDays = 0;
        const selectedFeatures = [];
        estFeatureInputs.forEach(input => {
            if (input.checked) {
                featureDays += parseInt(input.getAttribute('data-days') || '2');
                selectedFeatures.push(input.value);
            }
        });

        const totalMinDays = Math.max(7, Math.round((baseDays + featureDays * 0.5) * speedMultiplier * 0.8));
        const totalMaxDays = Math.round((baseDays + featureDays) * speedMultiplier);

        let timelineText = `${totalMinDays} – ${totalMaxDays} Days`;
        if (speedMultiplier >= 2) {
            timelineText = `Dedicated Sprint (${totalMinDays}–${totalMaxDays} Days)`;
        }

        estSummaryPlatform.textContent = currentPlatform;
        if (estSummaryTimelineDesc) estSummaryTimelineDesc.textContent = speedDesc;
        if (estCalcTime) estCalcTime.textContent = timelineText;

        if (estSelectedList) {
            estSelectedList.innerHTML = '';
            if (selectedFeatures.length === 0) {
                const li = document.createElement('li');
                li.textContent = "Core Architecture Baseline";
                estSelectedList.appendChild(li);
            } else {
                selectedFeatures.forEach(feat => {
                    const li = document.createElement('li');
                    li.textContent = feat;
                    estSelectedList.appendChild(li);
                });
            }
        }

        if (estWhatsappBtn) {
            const featuresFormatted = selectedFeatures.map(f => `  • ${f}`).join('\n') || '  • Standard Baseline Architecture';
            const waMsg = encodeURIComponent(
                `*Project Scope & Estimation Spec (ElavateX.com)*\n\n` +
                `*Platform:* ${currentPlatform}\n` +
                `*Delivery Pace:* ${currentSpeed} (${timelineText})\n` +
                `*Selected Capabilities:*\n${featuresFormatted}\n` +
                `*Special Offer:* Instant 5% Discount Claimed\n\n` +
                `Hi ElavateX team, I configured this project specification on your website estimator and would like to schedule a strategy call & get a quote!`
            );
            estWhatsappBtn.href = `https://wa.me/917676808068?text=${waMsg}`;
        }
    }

    if (estPlatformBtns.length > 0) {
        estPlatformBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                estPlatformBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentPlatform = btn.getAttribute('data-platform') || "Web Application";
                baseDays = parseInt(btn.getAttribute('data-base-days') || '14');
                updateEstimator();
            });
        });
    }

    if (estSpeedBtns.length > 0) {
        estSpeedBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                estSpeedBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentSpeed = btn.getAttribute('data-speed') || "Rapid MVP";
                speedMultiplier = parseFloat(btn.getAttribute('data-multiplier') || '1');
                speedDesc = btn.getAttribute('data-speed-desc') || "Rapid MVP Launch (10–21 Days)";
                updateEstimator();
            });
        });
    }

    if (estFeatureInputs.length > 0) {
        estFeatureInputs.forEach(input => {
            input.addEventListener('change', updateEstimator);
        });
    }

    updateEstimator();

    // ===================================================================
    // 12c. HERO FLOATING PARALLAX & METRICS ANIMATED COUNTER ENGINE
    // ===================================================================
    if (typeof gsap !== 'undefined') {
        if (document.querySelector('.card-phone-overlay')) {
            gsap.to('.card-phone-overlay', { y: '-=12', duration: 3.5, repeat: -1, yoyo: true, ease: 'sine.inOut' });
        }
        if (document.querySelector('.card-code-overlay')) {
            gsap.to('.card-code-overlay', { y: '+=10', duration: 4.2, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 0.4 });
        }
        if (document.querySelector('.card-metrics-overlay')) {
            gsap.to('.card-metrics-overlay', { y: '-=8', duration: 3.8, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 0.8 });
        }
    }

    // Hero Metrics Count-Up
    const metricItems = document.querySelectorAll('.strip-number[data-target]');
    if (metricItems.length > 0 && 'IntersectionObserver' in window) {
        const counterObserver = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const el = entry.target;
                    const targetVal = parseFloat(el.getAttribute('data-target'));
                    const suffix = el.getAttribute('data-suffix') || '';
                    const decimals = parseInt(el.getAttribute('data-decimals') || '0');
                    const duration = 1600;
                    const startTime = performance.now();

                    function updateCount(currentTime) {
                        const elapsed = currentTime - startTime;
                        const progress = Math.min(elapsed / duration, 1);
                        const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
                        const currentVal = targetVal * ease;
                        el.textContent = currentVal.toFixed(decimals) + suffix;

                        if (progress < 1) {
                            requestAnimationFrame(updateCount);
                        }
                    }
                    requestAnimationFrame(updateCount);
                    obs.unobserve(el);
                }
            });
        }, { threshold: 0.2 });

        metricItems.forEach(el => counterObserver.observe(el));
    }

    // ===================================================================
    // 12d. DYNAMIC INTERACTIVE SPOTLIGHT CURSOR GLOW
    // ===================================================================
    document.addEventListener('mousemove', (e) => {
        const card = e.target.closest('.glass-panel, .service-card-creative, .portfolio-card-creative, .portfolio-spotlight-card, .why-card');
        if (card) {
            const rect = card.getBoundingClientRect();
            card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
            card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
        }
    });

    // ===================================================================
    // 13. 3D HERO SHOWCASE STAGE MOUSE PARALLAX ENGINE
    // ===================================================================
    const heroStage = document.getElementById('hero-visual-stage');
    if (heroStage) {
        heroStage.addEventListener('mousemove', (e) => {
            if (window.innerWidth <= 991) return;
            const rect = heroStage.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            
            const rotateX = (-y / rect.height) * 12;
            const rotateY = (x / rect.width) * 12;
            
            heroStage.style.transform = `perspective(1200px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        });

        heroStage.addEventListener('mouseleave', () => {
            if (window.innerWidth <= 991) return;
            heroStage.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg)';
        });
    }

    // ===================================================================
    // 14. CREATIVE SERVICE & PORTFOLIO CARD INTERACTIVE 3D TILT ENGINE
    // ===================================================================
    const tiltCards = document.querySelectorAll('.service-card-creative, .portfolio-card-creative, .portfolio-spotlight-card');
    tiltCards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            if (window.innerWidth <= 991) return;
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            
            const rotateX = (-y / rect.height) * 8;
            const rotateY = (x / rect.width) * 8;
            
            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-6px)`;
        });

        card.addEventListener('mouseleave', () => {
            if (window.innerWidth <= 991) return;
            card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)';
        });
    });

    // ===================================================================
    // 14b. PORTFOLIO INDUSTRY FILTER TABS CONTROLLER
    // ===================================================================
    const portfolioFilterTabs = document.querySelectorAll('#portfolio-filter-tabs .portfolio-filter-btn');
    const portfolioItems = document.querySelectorAll('.portfolio-item-wrap');

    if (portfolioFilterTabs.length > 0 && portfolioItems.length > 0) {
        portfolioFilterTabs.forEach(btn => {
            btn.addEventListener('click', () => {
                const filter = btn.getAttribute('data-filter') || 'all';

                portfolioFilterTabs.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                portfolioItems.forEach(item => {
                    const category = item.getAttribute('data-category');
                    if (filter === 'all' || category === filter) {
                        item.classList.remove('hidden-filter');
                    } else {
                        item.classList.add('hidden-filter');
                    }
                });
            });
        });
    }

    // ===================================================================
    // 15. FLOATING EXPLORE SERVICES BANNER CONTROLLER
    // ===================================================================
    const exploreBanner = document.getElementById('explore-services-floating-banner');
    const closeBannerBtn = document.getElementById('close-explore-banner');
    const exploreBannerCta = document.getElementById('explore-banner-cta');
    const servicesSection = document.getElementById('services-overview');
    
    let isBannerDismissed = false;

    if (exploreBanner && servicesSection) {
        function checkBannerVisibility() {
            if (isBannerDismissed) {
                exploreBanner.classList.remove('visible');
                return;
            }

            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;

            // Check if user is currently inside the Services section viewport
            const servicesRect = servicesSection.getBoundingClientRect();
            const isInsideServices = (servicesRect.top < window.innerHeight && servicesRect.bottom > 0);

            // Reveal early when scrolled >= 180px (or >= 8%) AND not currently inside the Services section
            if ((scrollTop >= 180 || scrollPercent >= 8) && !isInsideServices) {
                exploreBanner.classList.add('visible');
            } else {
                exploreBanner.classList.remove('visible');
            }
        }

        window.addEventListener('scroll', checkBannerVisibility, { passive: true });
        // Initial check in case user loaded page scrolled down
        checkBannerVisibility();

        if (closeBannerBtn) {
            closeBannerBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                isBannerDismissed = true;
                exploreBanner.classList.remove('visible');
            });
        }

        if (exploreBannerCta) {
            exploreBannerCta.addEventListener('click', (e) => {
                e.preventDefault();
                servicesSection.scrollIntoView({ behavior: 'smooth' });
            });
        }
    }

    // ===================================================================
    // 16. COMING SOON MODAL CONTROLLER (View All Projects)
    // ===================================================================
    const btnViewAllProjects = document.getElementById('btn-view-all-projects');
    const comingSoonModal = document.getElementById('coming-soon-modal');
    const closeComingSoonBtn = document.getElementById('close-coming-soon');
    let comingSoonTimer = null;

    function hideComingSoonModal() {
        if (comingSoonModal) {
            comingSoonModal.classList.remove('active');
        }
        if (comingSoonTimer) {
            clearTimeout(comingSoonTimer);
            comingSoonTimer = null;
        }
    }

    if (btnViewAllProjects && comingSoonModal) {
        btnViewAllProjects.addEventListener('click', (e) => {
            e.preventDefault();
            comingSoonModal.classList.add('active');

            if (comingSoonTimer) {
                clearTimeout(comingSoonTimer);
                comingSoonTimer = null;
            }
        });

        if (closeComingSoonBtn) {
            closeComingSoonBtn.addEventListener('click', () => {
                hideComingSoonModal();
            });
        }

        comingSoonModal.addEventListener('click', (e) => {
            if (e.target === comingSoonModal) {
                hideComingSoonModal();
            }
        });

        const csExploreWorkLink = document.getElementById('cs-explore-work-link');
        if (csExploreWorkLink) {
            csExploreWorkLink.addEventListener('click', () => {
                hideComingSoonModal();
            });
        }
    }

    // ===================================================================
    // 17. INSTANT PAGE REVEAL (NO BLOCKING PRELOADER OR NAV DELAY)
    // ===================================================================
    const pageLoader = document.getElementById('elavatex-page-loader');
    if (pageLoader) {
        pageLoader.classList.add('hidden-loader');
        pageLoader.style.display = 'none';
    }

    // --------------------------------------------------------------------------
    // 19. Hero Mobile Phone Realistic Interactive Controller
    // --------------------------------------------------------------------------
    function updateHeroPhoneClock() {
        const clock = document.getElementById('hero-phone-clock');
        if (clock) {
            clock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
    }
    updateHeroPhoneClock();
    setInterval(updateHeroPhoneClock, 30000);

    window.setHeroPhoneData = function(tf, btn) {
        document.querySelectorAll('.phone-tf-btn').forEach(b => b.classList.remove('active'));
        if (btn) btn.classList.add('active');
        
        const num = document.getElementById('hero-phone-num');
        const growth = document.getElementById('hero-phone-growth');
        const meta = document.getElementById('hero-phone-meta');
        const line = document.getElementById('hero-chart-line');
        const fill = document.getElementById('hero-chart-fill');
        
        if (tf === '1d') {
            if (num) num.textContent = '3.2K';
            if (growth) { growth.textContent = '+12.4%'; growth.style.color = '#38bdf8'; }
            if (meta) meta.textContent = "Today's Visitors";
            if (line) line.setAttribute('d', 'M0,60 Q50,45 90,50 T150,30 T200,20');
            if (fill) fill.setAttribute('d', 'M0,60 Q50,45 90,50 T150,30 T200,20 L200,70 L0,70 Z');
        } else if (tf === '7d') {
            if (num) num.textContent = '12.5K';
            if (growth) { growth.textContent = '+24.5%'; growth.style.color = '#10b981'; }
            if (meta) meta.textContent = 'Active Audience';
            if (line) line.setAttribute('d', 'M0,50 Q40,40 70,55 T140,25 T200,10');
            if (fill) fill.setAttribute('d', 'M0,50 Q40,40 70,55 T140,25 T200,10 L200,70 L0,70 Z');
        } else if (tf === '1m') {
            if (num) num.textContent = '48.9K';
            if (growth) { growth.textContent = '+118.2%'; growth.style.color = '#a855f7'; }
            if (meta) meta.textContent = 'Monthly Reach';
            if (line) line.setAttribute('d', 'M0,65 Q30,55 60,35 T130,20 T200,5');
            if (fill) fill.setAttribute('d', 'M0,65 Q30,55 60,35 T130,20 T200,5 L200,70 L0,70 Z');
        } else if (tf === '1y') {
            if (num) num.textContent = '184.2K';
            if (growth) { growth.textContent = '+340.5%'; growth.style.color = '#ec4899'; }
            if (meta) meta.textContent = 'Annual Conversions';
            if (line) line.setAttribute('d', 'M0,68 Q40,58 80,28 T140,12 T200,2');
            if (fill) fill.setAttribute('d', 'M0,68 Q40,58 80,28 T140,12 T200,2 L200,70 L0,70 Z');
        }
    };

    window.setHeroPhoneTab = function(icon) {
        document.querySelectorAll('.phone-nav-icon').forEach(i => i.classList.remove('active'));
        if (icon) icon.classList.add('active');
    };

    // -------------------------------------------------------------------------
    // HERO DYNAMIC WORD ROTATOR ("REAL GROWTH." -> "MAXIMUM REVENUE." etc.)
    // -------------------------------------------------------------------------
    function initHeroWordRotator() {
        const words = document.querySelectorAll('#hero-word-rotator .rotator-word');
        if (!words || words.length === 0) return;
        let currentIndex = 0;
        setInterval(() => {
            const currentWord = words[currentIndex];
            currentWord.classList.remove('active');
            currentWord.classList.add('exit');

            setTimeout(() => {
                currentWord.classList.remove('exit');
            }, 600);

            currentIndex = (currentIndex + 1) % words.length;
            words[currentIndex].classList.add('active');
        }, 2400);
    }
    initHeroWordRotator();

    // -------------------------------------------------------------------------
    // SOPHISTICATED HYBRID HUMAN-HUMANOID ANDROID (AUTONOMOUS EMOTIONAL LIFECYCLE)
    // -------------------------------------------------------------------------
    function initCyberBot() {
        const canvas = document.getElementById('robot-webgl-canvas');
        const container = document.getElementById('robot-canvas-stage');

        // Skip background WebGL workload on mobile viewports where desktop hero is hidden
        if (!canvas || !container || typeof THREE === 'undefined' || window.innerWidth <= 768) return;

        // Lightweight Editorial Three.js Sculptural Stage for Concept 2 Hero Showcase
        const editorialCard = document.getElementById('hero-editorial-card');
        if (editorialCard) {
            let w = container.clientWidth || 560;
            let h = container.clientHeight || 420;
            const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
            renderer.setSize(w, h);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 50);
            camera.position.set(0, 0, 5.2);

            const group = new THREE.Group();
            scene.add(group);

            const wireMat = new THREE.MeshBasicMaterial({ color: 0x4338ca, wireframe: true, transparent: true, opacity: 0.14 });
            const coreGeo = new THREE.IcosahedronGeometry(2.1, 1);
            const coreMesh = new THREE.Mesh(coreGeo, wireMat);
            group.add(coreMesh);

            const ringGeo = new THREE.TorusGeometry(2.55, 0.015, 16, 80);
            const ringMat = new THREE.MeshBasicMaterial({ color: 0x059669, transparent: true, opacity: 0.22 });
            const ringMesh = new THREE.Mesh(ringGeo, ringMat);
            ringMesh.rotation.x = Math.PI * 0.36;
            group.add(ringMesh);

            // Ambient particle constellation
            const ptsCount = 45;
            const pos = new Float32Array(ptsCount * 3);
            for (let i = 0; i < ptsCount; i++) {
                const r = 2.2 + Math.random() * 1.3;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
                pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
                pos[i * 3 + 2] = r * Math.cos(phi);
            }
            const ptGeo = new THREE.BufferGeometry();
            ptGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            const ptMat = new THREE.PointsMaterial({ color: 0x4338ca, size: 0.055, transparent: true, opacity: 0.45 });
            group.add(new THREE.Points(ptGeo, ptMat));

            let mx = 0, my = 0;
            let isHeroVisible = true;
            let threeAnimating = true;

            window.addEventListener('mousemove', (ev) => {
                if (!isHeroVisible || document.hidden) return;
                mx = (ev.clientX / window.innerWidth - 0.5) * 0.35;
                my = (ev.clientY / window.innerHeight - 0.5) * 0.25;
            }, { passive: true });

            function renderEditorialThree() {
                if (!isHeroVisible || document.hidden) {
                    threeAnimating = false;
                    return;
                }
                requestAnimationFrame(renderEditorialThree);
                group.rotation.y += 0.0022;
                group.rotation.x += (my - group.rotation.x) * 0.04;
                group.rotation.z += (-mx - group.rotation.z) * 0.04;
                editorialCard.style.transform = `perspective(1100px) rotateY(${mx * 5}deg) rotateX(${-my * 4}deg)`;
                renderer.render(scene, camera);
            }

            if ('IntersectionObserver' in window) {
                const threeObs = new IntersectionObserver((entries) => {
                    entries.forEach(entry => {
                        isHeroVisible = entry.isIntersecting;
                        if (isHeroVisible && !threeAnimating) {
                            threeAnimating = true;
                            requestAnimationFrame(renderEditorialThree);
                        }
                    });
                }, { threshold: 0.05 });
                threeObs.observe(container);
            }

            document.addEventListener('visibilitychange', () => {
                if (!document.hidden && isHeroVisible && !threeAnimating) {
                    threeAnimating = true;
                    requestAnimationFrame(renderEditorialThree);
                }
            });

            renderEditorialThree();

            window.addEventListener('resize', () => {
                w = container.clientWidth || 560;
                h = container.clientHeight || 420;
                camera.aspect = w / h;
                camera.updateProjectionMatrix();
                renderer.setSize(w, h);
            });
            return;
        }

        let width = container.clientWidth || 600;
        let height = container.clientHeight || 480;

        // 1. Crystal-Clear Transparent WebGL Renderer
        const renderer = new THREE.WebGLRenderer({
            canvas: canvas,
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance'
        });
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setClearColor(0x000000, 0);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.35;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        // 2. Camera Framing (Frames Android Humanoid in dynamic studio composition)
        const scene = new THREE.Scene();
        const isMobileInit = width < 640;
        const initFov = isMobileInit ? 36 : (width < 1024 ? 33 : 30);
        const initZ = isMobileInit ? 4.3 : (width < 1024 ? 4.1 : 3.8);
        const camera = new THREE.PerspectiveCamera(initFov, width / height, 0.1, 100);
        camera.position.set(0, 1.05, initZ);
        camera.lookAt(0, 0.95, 0);

        // 3. Cinematic Studio Lighting (Warm Key + Porcelain Fill + Cyan Cyber Edge)
        const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e293b, 0.85);
        scene.add(hemiLight);

        // Key light (soft warm white front-right)
        const keyLight = new THREE.DirectionalLight(0xfffbf5, 1.5);
        keyLight.position.set(2.8, 3.8, 3.2);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.width = 1024;
        keyLight.shadow.mapSize.height = 1024;
        keyLight.shadow.bias = -0.0005;
        scene.add(keyLight);

        // Fill light (porcelain skin compliment slate front-left)
        const fillLight = new THREE.DirectionalLight(0xd9e2ec, 0.75);
        fillLight.position.set(-3.0, 2.2, 2.5);
        scene.add(fillLight);

        // Cyan Rim / Cyber Backlight (Signature luminescent android silhouette)
        const rimLight = new THREE.DirectionalLight(0x00d2ff, 1.85);
        rimLight.position.set(1.5, 2.8, -2.8);
        scene.add(rimLight);

        // Subtle bottom blue ground glow
        const bottomGlow = new THREE.PointLight(0x0284c7, 1.2, 6);
        bottomGlow.position.set(0, 0.1, 0.5);
        scene.add(bottomGlow);

        // 4. Futuristic Ground Dais / Calibration Rings
        const daisGroup = new THREE.Group();
        daisGroup.position.y = 0.02;
        scene.add(daisGroup);

        const daisBase = new THREE.Mesh(
            new THREE.CylinderGeometry(0.85, 0.92, 0.04, 36),
            new THREE.MeshStandardMaterial({
                color: 0x0f172a,
                roughness: 0.6,
                metalness: 0.5
            })
        );
        daisBase.receiveShadow = true;
        daisGroup.add(daisBase);

        // Concentric Holographic Rings
        const ringOuter = new THREE.Mesh(
            new THREE.RingGeometry(0.72, 0.74, 48),
            new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
        );
        ringOuter.rotation.x = Math.PI * 0.5;
        ringOuter.position.y = 0.022;
        daisGroup.add(ringOuter);

        const ringInner = new THREE.Mesh(
            new THREE.RingGeometry(0.50, 0.52, 36),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
        );
        ringInner.rotation.x = Math.PI * 0.5;
        ringInner.position.y = 0.023;
        daisGroup.add(ringInner);

        const ringTicks = new THREE.Mesh(
            new THREE.RingGeometry(0.28, 0.29, 24),
            new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
        );
        ringTicks.rotation.x = Math.PI * 0.5;
        ringTicks.position.y = 0.024;
        daisGroup.add(ringTicks);

        // Dynamic Dual-Theme Lighting & Dais Synchronization
        function syncThreeTheme() {
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark' || document.body.classList.contains('dark-theme');
            if (isDark) {
                keyLight.color.setHex(0xfffbf5);
                keyLight.intensity = 1.50;
                fillLight.color.setHex(0x94a3b8);
                fillLight.intensity = 0.65;
                rimLight.color.setHex(0x00d2ff);
                rimLight.intensity = 1.90;
                bottomGlow.color.setHex(0x0284c7);
                bottomGlow.intensity = 1.3;
                hemiLight.color.setHex(0xffffff);
                hemiLight.groundColor.setHex(0x0f172a);
                hemiLight.intensity = 0.70;
                daisBase.material.color.setHex(0x0f172a);
                ringOuter.material.color.setHex(0x00f0ff);
                ringOuter.material.opacity = 0.75;
                ringInner.material.color.setHex(0x38bdf8);
                ringTicks.material.color.setHex(0x00f0ff);
            } else {
                keyLight.color.setHex(0xffffff);
                keyLight.intensity = 1.35;
                fillLight.color.setHex(0xcfd8dc);
                fillLight.intensity = 0.80;
                rimLight.color.setHex(0x0284c7);
                rimLight.intensity = 1.45;
                bottomGlow.color.setHex(0x00d2ff);
                bottomGlow.intensity = 0.95;
                hemiLight.color.setHex(0xffffff);
                hemiLight.groundColor.setHex(0xe2e8f0);
                hemiLight.intensity = 0.90;
                daisBase.material.color.setHex(0x1e293b);
                ringOuter.material.color.setHex(0x0284c7);
                ringOuter.material.opacity = 0.85;
                ringInner.material.color.setHex(0x00b4d8);
                ringTicks.material.color.setHex(0x0284c7);
            }
        }
        syncThreeTheme();

        if (typeof MutationObserver !== 'undefined') {
            const themeObserver = new MutationObserver(() => syncThreeTheme());
            themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
        }
        window.addEventListener('themeChanged', () => syncThreeTheme());

        // 5. Build Sophisticated Human-Humanoid Android Character (Photo Reference Match)
        function createAndroidHumanoidModel() {
            const robot = new THREE.Group();
            robot.name = 'Humanoid_Android';

            // Premium PBR Materials matching Photo Reference (media_1794818827155_e79cd8e8.jpg)
            const porcelainSkinMat = new THREE.MeshStandardMaterial({
                color: 0xf3efe8, // Warm porcelain cyber skin
                roughness: 0.38,
                metalness: 0.08
            });

            const whiteCeramicMat = new THREE.MeshStandardMaterial({
                color: 0xf8fafc, // High-gloss ceramic white armor plating
                roughness: 0.20,
                metalness: 0.18
            });

            const blackCarbonMat = new THREE.MeshStandardMaterial({
                color: 0x12151c, // Matte black carbon fiber under-chassis
                roughness: 0.58,
                metalness: 0.40
            });

            const darkTitaniumMat = new THREE.MeshStandardMaterial({
                color: 0x222632, // Dark gunmetal titanium joint pivots
                roughness: 0.35,
                metalness: 0.80
            });

            const chromeMat = new THREE.MeshStandardMaterial({
                color: 0xe2e8f0, // Polished mirror chrome hydraulic rods & vertebrae
                roughness: 0.10,
                metalness: 0.98
            });

            const lipMat = new THREE.MeshStandardMaterial({
                color: 0xc4b2a2, // Delicate natural human lips
                roughness: 0.42,
                metalness: 0.04
            });

            const eyeWhiteMat = new THREE.MeshStandardMaterial({
                color: 0xffffff,
                roughness: 0.12,
                metalness: 0.08
            });

            const eyeIrisMat = new THREE.MeshStandardMaterial({
                color: 0x00d2ff, // Luminous android iris
                roughness: 0.20,
                emissive: 0x00b4d8,
                emissiveIntensity: 0.55
            });

            const eyePupilMat = new THREE.MeshBasicMaterial({
                color: 0x05070d
            });

            const statusLedMat = new THREE.MeshBasicMaterial({
                color: 0x00f0ff // Status core LED (cyan in calm, amber/red in anger)
            });

            const deskMat = new THREE.MeshStandardMaterial({
                color: 0x0f172a,
                roughness: 0.12,
                metalness: 0.85,
                transparent: true,
                opacity: 0.88
            });

            // Root node for vertical elevation, sitting and global offset
            const root = new THREE.Group();
            robot.add(root);

            // Pelvis & Hip Structure
            const pelvis = new THREE.Group();
            pelvis.position.y = 0.96;
            root.add(pelvis);

            const pelvisCore = new THREE.Mesh(
                new THREE.CylinderGeometry(0.11, 0.09, 0.14, 16),
                blackCarbonMat
            );
            pelvis.add(pelvisCore);

            const hipLeftPlate = new THREE.Mesh(
                new THREE.BoxGeometry(0.055, 0.12, 0.14),
                whiteCeramicMat
            );
            hipLeftPlate.position.set(-0.125, 0.01, 0);
            pelvis.add(hipLeftPlate);

            const hipRightPlate = hipLeftPlate.clone();
            hipRightPlate.position.x = 0.125;
            pelvis.add(hipRightPlate);

            // Torso Group (Pivots from waist for human expressive posturing)
            const torso = new THREE.Group();
            torso.position.y = 0.08;
            pelvis.add(torso);

            // Abdominal Segmented Cyber-Spine
            for (let i = 0; i < 3; i++) {
                const spineSegment = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.085 - i * 0.005, 0.095 - i * 0.005, 0.045, 14),
                    blackCarbonMat
                );
                spineSegment.position.y = 0.04 + i * 0.05;
                torso.add(spineSegment);
            }

            // Chest & Clavicle Group
            const chestGroup = new THREE.Group();
            chestGroup.position.y = 0.22;
            torso.add(chestGroup);

            // Internal Carbon Chassis Core
            const chestCore = new THREE.Mesh(
                new THREE.BoxGeometry(0.25, 0.23, 0.17),
                blackCarbonMat
            );
            chestGroup.add(chestCore);

            // Ergonomic White Ceramic Chest Armor (Left & Right Pectorals)
            const leftPectoral = new THREE.Mesh(
                new THREE.BoxGeometry(0.125, 0.19, 0.10),
                whiteCeramicMat
            );
            leftPectoral.position.set(-0.068, 0.02, 0.055);
            chestGroup.add(leftPectoral);

            const rightPectoral = new THREE.Mesh(
                new THREE.BoxGeometry(0.125, 0.19, 0.10),
                whiteCeramicMat
            );
            rightPectoral.position.set(0.068, 0.02, 0.055);
            chestGroup.add(rightPectoral);

            // Collarbone / Clavicle Arch
            const clavicleBar = new THREE.Mesh(
                new THREE.BoxGeometry(0.24, 0.035, 0.08),
                whiteCeramicMat
            );
            clavicleBar.position.set(0, 0.115, 0.05);
            chestGroup.add(clavicleBar);

            // Central Sternum Status Core (Luminescent Gem / Eye)
            const sternumCore = new THREE.Mesh(
                new THREE.CylinderGeometry(0.022, 0.022, 0.012, 16),
                statusLedMat
            );
            sternumCore.rotation.x = Math.PI * 0.5;
            sternumCore.position.set(0, 0.03, 0.11);
            chestGroup.add(sternumCore);

            // Ergonomic White Backplate
            const backArmor = new THREE.Mesh(
                new THREE.BoxGeometry(0.22, 0.20, 0.08),
                whiteCeramicMat
            );
            backArmor.position.set(0, 0.02, -0.095);
            chestGroup.add(backArmor);

            // Cervical Spine Neck Assembly
            const neck = new THREE.Group();
            neck.position.y = 0.16;
            chestGroup.add(neck);

            // Central Vertebrae
            const cervicalColumn = new THREE.Mesh(
                new THREE.CylinderGeometry(0.032, 0.038, 0.085, 14),
                chromeMat
            );
            neck.add(cervicalColumn);

            // Exposed Neck Cables & Hydraulic Actuators (Matching Photo)
            const neckHydroL = new THREE.Mesh(
                new THREE.CylinderGeometry(0.009, 0.009, 0.075, 8),
                chromeMat
            );
            neckHydroL.position.set(-0.032, 0, 0.015);
            neck.add(neckHydroL);

            const neckHydroR = neckHydroL.clone();
            neckHydroR.position.x = 0.032;
            neck.add(neckHydroR);

            const neckCableL = new THREE.Mesh(
                new THREE.CylinderGeometry(0.006, 0.006, 0.08, 8),
                blackCarbonMat
            );
            neckCableL.position.set(-0.025, 0, -0.025);
            neckCableL.rotation.z = 0.12;
            neck.add(neckCableL);

            const neckCableR = neckCableL.clone();
            neckCableR.position.x = 0.025;
            neckCableR.rotation.z = -0.12;
            neck.add(neckCableR);

            // -------------------------------------------------------------
            // HEAD & SCULPTED HUMAN-HUMANOID FACE (Photo Match)
            // -------------------------------------------------------------
            const head = new THREE.Group();
            head.position.y = 0.075;
            neck.add(head);

            // 1. Ceramic White Cranium / Skull Helmet (Top, back and temples)
            const skullHelmet = new THREE.Mesh(
                new THREE.SphereGeometry(0.096, 24, 20),
                whiteCeramicMat
            );
            skullHelmet.scale.set(0.96, 1.25, 1.10);
            head.add(skullHelmet);

            // 2. Sculpted Porcelain Human Face Group
            const faceGroup = new THREE.Group();
            faceGroup.position.set(0, -0.005, 0.025);
            head.add(faceGroup);

            // Smooth Facial Base (Cheeks, Temples & Forehead)
            const faceBase = new THREE.Mesh(
                new THREE.SphereGeometry(0.085, 22, 18, 0, Math.PI, 0, Math.PI),
                porcelainSkinMat
            );
            faceBase.rotation.y = -Math.PI * 0.5;
            faceBase.scale.set(0.95, 1.18, 0.95);
            faceGroup.add(faceBase);

            // Sculpted Tapered Chin & Jawline
            const jawChin = new THREE.Mesh(
                new THREE.ConeGeometry(0.055, 0.08, 16),
                porcelainSkinMat
            );
            jawChin.rotation.x = Math.PI;
            jawChin.scale.set(0.95, 0.85, 0.58);
            jawChin.position.set(0, -0.076, 0.038);
            faceGroup.add(jawChin);

            // Defined Cheekbone Contours
            const cheekL = new THREE.Mesh(
                new THREE.BoxGeometry(0.032, 0.038, 0.025),
                porcelainSkinMat
            );
            cheekL.position.set(-0.042, -0.012, 0.072);
            cheekL.rotation.y = 0.3;
            faceGroup.add(cheekL);

            const cheekR = cheekL.clone();
            cheekR.position.x = 0.042;
            cheekR.rotation.y = -0.3;
            faceGroup.add(cheekR);

            // Sculpted Human Nose
            const noseBridge = new THREE.Mesh(
                new THREE.CylinderGeometry(0.004, 0.009, 0.044, 8),
                porcelainSkinMat
            );
            noseBridge.rotation.x = -0.32;
            noseBridge.position.set(0, 0.008, 0.092);
            faceGroup.add(noseBridge);

            const noseTip = new THREE.Mesh(
                new THREE.SphereGeometry(0.0075, 12, 10),
                porcelainSkinMat
            );
            noseTip.position.set(0, -0.012, 0.104);
            faceGroup.add(noseTip);

            // Sculpted Human Lips
            const upperLip = new THREE.Mesh(
                new THREE.CylinderGeometry(0.0035, 0.0035, 0.026, 8),
                lipMat
            );
            upperLip.rotation.z = Math.PI * 0.5;
            upperLip.position.set(0, -0.036, 0.088);
            faceGroup.add(upperLip);

            const lowerLip = new THREE.Mesh(
                new THREE.CylinderGeometry(0.0045, 0.0045, 0.022, 8),
                lipMat
            );
            lowerLip.rotation.z = Math.PI * 0.5;
            lowerLip.position.set(0, -0.046, 0.085);
            faceGroup.add(lowerLip);

            // Synthetic Eyebrow Lines
            const browL = new THREE.Mesh(
                new THREE.BoxGeometry(0.030, 0.003, 0.004),
                darkTitaniumMat
            );
            browL.position.set(-0.034, 0.045, 0.084);
            browL.rotation.z = -0.08;
            faceGroup.add(browL);

            const browR = browL.clone();
            browR.position.x = 0.034;
            browR.rotation.z = 0.08;
            faceGroup.add(browR);

            // 3. Humanoid Android Eyes (Realistic Iris & Sclera, as seen in photo)
            function buildEye(isLeft) {
                const eyeGroup = new THREE.Group();
                const side = isLeft ? -1 : 1;
                eyeGroup.position.set(side * 0.033, 0.022, 0.076);

                // White Sclera
                const sclera = new THREE.Mesh(
                    new THREE.SphereGeometry(0.015, 16, 12),
                    eyeWhiteMat
                );
                eyeGroup.add(sclera);

                // Glowing Cyan Iris Disc
                const iris = new THREE.Mesh(
                    new THREE.CircleGeometry(0.0085, 16),
                    eyeIrisMat
                );
                iris.position.z = 0.0145;
                eyeGroup.add(iris);

                // Deep Black Pupil
                const pupil = new THREE.Mesh(
                    new THREE.CircleGeometry(0.0042, 12),
                    eyePupilMat
                );
                pupil.position.z = 0.0148;
                eyeGroup.add(pupil);

                // Synthetic Upper Eyelid Frame (Lash line contour)
                const eyelidUpper = new THREE.Mesh(
                    new THREE.TorusGeometry(0.014, 0.0022, 6, 16, Math.PI),
                    darkTitaniumMat
                );
                eyelidUpper.rotation.z = Math.PI;
                eyelidUpper.position.set(0, 0.002, 0.0135);
                eyeGroup.add(eyelidUpper);

                return { eyeGroup, iris, pupil };
            }

            const leftEyeObj = buildEye(true);
            faceGroup.add(leftEyeObj.eyeGroup);

            const rightEyeObj = buildEye(false);
            faceGroup.add(rightEyeObj.eyeGroup);

            // 4. Mechanical Ear Pods with Glowing Rings (Matching Photo)
            function buildEarPod(isLeft) {
                const earGroup = new THREE.Group();
                const side = isLeft ? -1 : 1;
                earGroup.position.set(side * 0.098, 0.012, 0.005);

                const earHub = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.022, 0.022, 0.015, 16),
                    darkTitaniumMat
                );
                earHub.rotation.z = Math.PI * 0.5;
                earGroup.add(earHub);

                const earRingLight = new THREE.Mesh(
                    new THREE.RingGeometry(0.011, 0.018, 16),
                    statusLedMat
                );
                earRingLight.rotation.y = side * -Math.PI * 0.5;
                earRingLight.position.x = side * 0.0085;
                earGroup.add(earRingLight);

                return earGroup;
            }

            head.add(buildEarPod(true));
            head.add(buildEarPod(false));

            // -------------------------------------------------------------
            // LIMBS: Arms with Articulated 5-Finger Dexterous Hands
            // -------------------------------------------------------------
            function buildArm(isLeft) {
                const side = isLeft ? -1 : 1;
                const shoulderPivot = new THREE.Group();
                shoulderPivot.position.set(side * 0.19, 0.12, 0.01);

                // Shoulder Articulated Titanium Ball
                const shoulderBall = new THREE.Mesh(
                    new THREE.SphereGeometry(0.050, 16, 14),
                    darkTitaniumMat
                );
                shoulderPivot.add(shoulderBall);

                // White Ceramic Deltoid Shell
                const shoulderCowl = new THREE.Mesh(
                    new THREE.SphereGeometry(0.062, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
                    whiteCeramicMat
                );
                shoulderCowl.position.set(side * 0.014, 0.02, 0);
                shoulderPivot.add(shoulderCowl);

                // Upper Arm Group
                const upperArm = new THREE.Group();
                shoulderPivot.add(upperArm);

                const bicepCore = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.036, 0.032, 0.18, 12),
                    blackCarbonMat
                );
                bicepCore.position.y = -0.095;
                upperArm.add(bicepCore);

                const bicepArmor = new THREE.Mesh(
                    new THREE.BoxGeometry(0.052, 0.14, 0.055),
                    whiteCeramicMat
                );
                bicepArmor.position.set(side * 0.015, -0.095, 0.01);
                upperArm.add(bicepArmor);

                // Elbow Joint Group
                const elbowPivot = new THREE.Group();
                elbowPivot.position.y = -0.20;
                upperArm.add(elbowPivot);

                const elbowDisc = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.032, 0.032, 0.05, 14),
                    chromeMat
                );
                elbowDisc.rotation.z = Math.PI * 0.5;
                elbowPivot.add(elbowDisc);

                // Forearm Group
                const forearm = new THREE.Group();
                elbowPivot.add(forearm);

                const forearmCore = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.030, 0.024, 0.18, 12),
                    blackCarbonMat
                );
                forearmCore.position.y = -0.095;
                forearm.add(forearmCore);

                const forearmArmor = new THREE.Mesh(
                    new THREE.BoxGeometry(0.046, 0.14, 0.050),
                    whiteCeramicMat
                );
                forearmArmor.position.set(side * 0.008, -0.095, 0.012);
                forearm.add(forearmArmor);

                // Wrist Group
                const wristPivot = new THREE.Group();
                wristPivot.position.y = -0.20;
                forearm.add(wristPivot);

                const wristRing = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12),
                    darkTitaniumMat
                );
                wristPivot.add(wristRing);

                // Hand Group & Palm
                const hand = new THREE.Group();
                hand.position.y = -0.018;
                wristPivot.add(hand);

                const palm = new THREE.Mesh(
                    new THREE.BoxGeometry(0.044, 0.055, 0.018),
                    whiteCeramicMat
                );
                palm.position.y = -0.028;
                hand.add(palm);

                // 5 Articulated Fingers (Thumb, Index, Middle, Ring, Pinky)
                const fingers = [];
                const fingerConfigs = [
                    { x: side * 0.022, y: -0.018, z: 0.008, len: 0.025, isThumb: true },
                    { x: -0.015, y: -0.056, z: 0, len: 0.030 },
                    { x: -0.005, y: -0.058, z: 0, len: 0.033 },
                    { x: 0.006, y: -0.056, z: 0, len: 0.029 },
                    { x: 0.016, y: -0.052, z: 0, len: 0.024 }
                ];

                fingerConfigs.forEach((cfg) => {
                    const fingerBase = new THREE.Group();
                    fingerBase.position.set(cfg.x, cfg.y, cfg.z);
                    hand.add(fingerBase);

                    const knuckle = new THREE.Mesh(
                        new THREE.SphereGeometry(0.005, 8, 8),
                        darkTitaniumMat
                    );
                    fingerBase.add(knuckle);

                    const seg = new THREE.Mesh(
                        new THREE.CylinderGeometry(0.004, 0.0035, cfg.len, 6),
                        whiteCeramicMat
                    );
                    seg.position.y = -cfg.len * 0.5;
                    fingerBase.add(seg);

                    fingers.push(fingerBase);
                });

                return {
                    shoulder: shoulderPivot,
                    upperArm,
                    elbow: elbowPivot,
                    forearm,
                    wrist: wristPivot,
                    hand,
                    fingers
                };
            }

            const leftArm = buildArm(true);
            chestGroup.add(leftArm.shoulder);

            const rightArm = buildArm(false);
            chestGroup.add(rightArm.shoulder);

            // -------------------------------------------------------------
            // LEGS & BIPEDAL MOBILITY
            // -------------------------------------------------------------
            function buildLeg(isLeft) {
                const side = isLeft ? -1 : 1;
                const hipPivot = new THREE.Group();
                hipPivot.position.set(side * 0.11, -0.06, 0);

                const hipJoint = new THREE.Mesh(
                    new THREE.SphereGeometry(0.048, 16, 14),
                    darkTitaniumMat
                );
                hipPivot.add(hipJoint);

                // Thigh Group
                const thigh = new THREE.Group();
                hipPivot.add(thigh);

                const thighCore = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.042, 0.036, 0.38, 14),
                    blackCarbonMat
                );
                thighCore.position.y = -0.20;
                thigh.add(thighCore);

                const thighArmorFront = new THREE.Mesh(
                    new THREE.BoxGeometry(0.068, 0.30, 0.065),
                    whiteCeramicMat
                );
                thighArmorFront.position.set(0, -0.19, 0.022);
                thigh.add(thighArmorFront);

                // Knee Joint Group
                const kneePivot = new THREE.Group();
                kneePivot.position.y = -0.40;
                thigh.add(kneePivot);

                const kneeDisc = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.038, 0.038, 0.055, 16),
                    chromeMat
                );
                kneeDisc.rotation.z = Math.PI * 0.5;
                kneePivot.add(kneeDisc);

                // Calf / Shin Group
                const calf = new THREE.Group();
                kneePivot.add(calf);

                const shinCore = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.032, 0.028, 0.38, 14),
                    blackCarbonMat
                );
                shinCore.position.y = -0.20;
                calf.add(shinCore);

                const shinArmor = new THREE.Mesh(
                    new THREE.BoxGeometry(0.062, 0.30, 0.058),
                    whiteCeramicMat
                );
                shinArmor.position.set(0, -0.19, 0.02);
                calf.add(shinArmor);

                // Ankle & Foot
                const anklePivot = new THREE.Group();
                anklePivot.position.y = -0.40;
                calf.add(anklePivot);

                const foot = new THREE.Mesh(
                    new THREE.BoxGeometry(0.065, 0.042, 0.16),
                    darkTitaniumMat
                );
                foot.position.set(0, -0.025, 0.035);
                anklePivot.add(foot);

                const footArmor = new THREE.Mesh(
                    new THREE.BoxGeometry(0.060, 0.025, 0.09),
                    whiteCeramicMat
                );
                footArmor.position.set(0, -0.015, 0.02);
                anklePivot.add(footArmor);

                return {
                    hip: hipPivot,
                    thigh,
                    knee: kneePivot,
                    calf,
                    ankle: anklePivot,
                    foot
                };
            }

            const leftLeg = buildLeg(true);
            pelvis.add(leftLeg.hip);

            const rightLeg = buildLeg(false);
            pelvis.add(rightLeg.hip);

            // -------------------------------------------------------------
            // MINIMALIST MODERN OFFICE / STUDIO CONSOLE (Matching Photo Desk)
            // -------------------------------------------------------------
            const deskGroup = new THREE.Group();
            deskGroup.position.set(0, 0.62, 0.28);
            robot.add(deskGroup);

            const deskTop = new THREE.Mesh(
                new THREE.BoxGeometry(0.72, 0.024, 0.32),
                deskMat
            );
            deskTop.castShadow = true;
            deskTop.receiveShadow = true;
            deskGroup.add(deskTop);

            // Holographic Keyboard & Workspace Grid Strip
            const holoGrid = new THREE.Mesh(
                new THREE.PlaneGeometry(0.42, 0.16),
                new THREE.MeshBasicMaterial({
                    color: 0x00d2ff,
                    transparent: true,
                    opacity: 0.35,
                    side: THREE.DoubleSide
                })
            );
            holoGrid.rotation.x = -Math.PI * 0.5;
            holoGrid.position.set(0, 0.013, 0.02);
            deskGroup.add(holoGrid);

            return {
                robot,
                root,
                pelvis,
                torso,
                chestGroup,
                neck,
                head,
                leftEye: leftEyeObj,
                rightEye: rightEyeObj,
                statusLedMat,
                eyeIrisMat,
                leftArm,
                rightArm,
                leftLeg,
                rightLeg,
                deskGroup
            };
        }

        const bot = createAndroidHumanoidModel();
        scene.add(bot.robot);

        // 6. Kinematic State Machine & Autonomous Lifecycle
        // Cycles smoothly through: Sit -> Bored -> Greet -> Happy -> Walk -> Jump -> Anger -> Sit
        const emotionsCycle = ['Sit', 'Bored', 'Greet', 'Happy', 'Walk', 'Jump', 'Anger'];
        let currentEmotionIdx = 0;
        let currentAction = 'Sit';
        let actionElapsed = 0;

        function setAction(name) {
            currentAction = name;
            actionElapsed = 0;
        }

        // Color definitions for sentient emotional LED modulation
        const calmIrisColor = new THREE.Color(0x00d2ff);
        const calmIrisEmissive = new THREE.Color(0x00b4d8);
        const calmLedColor = new THREE.Color(0x00f0ff);

        const angryIrisColor = new THREE.Color(0xff3b30);
        const angryIrisEmissive = new THREE.Color(0xff453a);
        const angryLedColor = new THREE.Color(0xff2d55);

        const boredIrisColor = new THREE.Color(0x0284c7);
        const boredIrisEmissive = new THREE.Color(0x0369a1);
        const boredLedColor = new THREE.Color(0x0ea5e9);

        // 7. Interactive Mouse / Touch Drag Orbit
        let isDragging = false;
        let prevMouseX = 0;
        let orbitYaw = 0;
        let orbitVel = 0;

        // Cursor Tracking Variables (Head & eyes smoothly track cursor position)
        let mouseNormX = 0;
        let mouseNormY = 0;
        let targetHeadYaw = 0;
        let targetHeadPitch = 0;

        // Cached Canvas Geometry (Prevents forced synchronous reflow)
        let canvasRect = null;
        function updateCanvasRect() {
            if (canvas) canvasRect = canvas.getBoundingClientRect();
        }
        updateCanvasRect();
        window.addEventListener('resize', updateCanvasRect, { passive: true });
        window.addEventListener('scroll', updateCanvasRect, { passive: true });

        function onPointerMove(e) {
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;

            if (!canvasRect) updateCanvasRect();
            if (canvasRect && canvasRect.width > 0 && canvasRect.height > 0) {
                mouseNormX = ((clientX - canvasRect.left) / canvasRect.width) * 2 - 1;
                mouseNormY = ((clientY - canvasRect.top) / canvasRect.height) * 2 - 1;
            } else {
                mouseNormX = (clientX / window.innerWidth) * 2 - 1;
                mouseNormY = (clientY / window.innerHeight) * 2 - 1;
            }

            // Clamp values
            mouseNormX = Math.max(-1.5, Math.min(1.5, mouseNormX));
            mouseNormY = Math.max(-1.5, Math.min(1.5, mouseNormY));

            if (isDragging) {
                const deltaX = clientX - prevMouseX;
                orbitVel = deltaX * 0.007;
                orbitYaw += orbitVel;
                prevMouseX = clientX;
            }
        }

        function onPointerDown(e) {
            isDragging = true;
            prevMouseX = e.touches ? e.touches[0].clientX : e.clientX;
        }

        function onPointerUp() {
            isDragging = false;
        }

        window.addEventListener('mousemove', onPointerMove, { passive: true });
        window.addEventListener('touchmove', onPointerMove, { passive: true });
        container.addEventListener('mousedown', onPointerDown);
        window.addEventListener('mouseup', onPointerUp);
        container.addEventListener('touchstart', onPointerDown, { passive: true });
        window.addEventListener('touchend', onPointerUp, { passive: true });

        // 8. Real-time Animation & Kinematics Loop with Viewport Throttling
        const clock = new THREE.Clock();
        let isBotVisible = true;
        let isBotAnimating = true;

        function animate() {
            if (!isBotVisible) {
                isBotAnimating = false;
                return;
            }
            requestAnimationFrame(animate);

            const delta = Math.min(clock.getDelta(), 0.1);
            const time = clock.getElapsedTime();
            actionElapsed += delta;

            // Inertia decay for horizontal drag orbit
            if (!isDragging) {
                orbitVel *= 0.92;
                orbitYaw += orbitVel;
            }
            bot.robot.rotation.y = orbitYaw;

            // Dais subtle holographic rotation & pulse
            ringOuter.rotation.z = time * 0.15;
            ringInner.rotation.z = -time * 0.22;

            // SENTIENT EMOTIONAL COLOR & LIGHT MODULATION
            let targetIrisCol = calmIrisColor;
            let targetIrisEmissive = calmIrisEmissive;
            let targetLedCol = calmLedColor;
            let targetEmissiveIntensity = 0.55;

            if (currentAction === 'Anger') {
                targetIrisCol = angryIrisColor;
                targetIrisEmissive = angryIrisEmissive;
                targetLedCol = angryLedColor;
                targetEmissiveIntensity = 0.85 + Math.sin(time * 8.0) * 0.25;
            } else if (currentAction === 'Bored') {
                targetIrisCol = boredIrisColor;
                targetIrisEmissive = boredIrisEmissive;
                targetLedCol = boredLedColor;
                targetEmissiveIntensity = 0.30;
            } else if (currentAction === 'Happy') {
                targetIrisCol = calmIrisColor;
                targetIrisEmissive = calmIrisEmissive;
                targetLedCol = calmLedColor;
                targetEmissiveIntensity = 0.75 + Math.sin(time * 9.0) * 0.25;
            }

            bot.eyeIrisMat.color.lerp(targetIrisCol, 0.08);
            bot.eyeIrisMat.emissive.lerp(targetIrisEmissive, 0.08);
            bot.eyeIrisMat.emissiveIntensity = THREE.MathUtils.lerp(bot.eyeIrisMat.emissiveIntensity, targetEmissiveIntensity, 0.08);
            bot.statusLedMat.color.lerp(targetLedCol, 0.08);

            // CURSOR-DRIVEN HEAD & EYE TRACKING (Smooth lifelike response)
            targetHeadYaw = mouseNormX * 0.65;
            targetHeadPitch = mouseNormY * 0.35;
            let targetHeadRoll = -mouseNormX * 0.10;
            const targetTorsoYaw = mouseNormX * 0.18;

            // DESK DYNAMIC ELEVATION & SLIDE (In sit/bored, desk glides up; in standing, it sinks flush into dais)
            const isSeated = (currentAction === 'Sit' || currentAction === 'Bored');
            const targetDeskY = isSeated ? 0.62 : -0.50;
            bot.deskGroup.position.y = THREE.MathUtils.lerp(bot.deskGroup.position.y, targetDeskY, 0.12);
            bot.deskGroup.visible = (bot.deskGroup.position.y > -0.35);

            // -----------------------------------------------------------------
            // KINEMATICS ACCORDING TO EMOTIONAL ACTION
            // -----------------------------------------------------------------
            if (currentAction === 'Sit') {
                // FOCUSED CYBER WORK / RAPID CODING & TYPING
                bot.root.position.y = THREE.MathUtils.lerp(bot.root.position.y, -0.24, 0.12);
                bot.pelvis.rotation.z = THREE.MathUtils.lerp(bot.pelvis.rotation.z, 0, 0.12);

                // Torso slight forward lean with gentle natural breathing
                bot.torso.rotation.x = THREE.MathUtils.lerp(bot.torso.rotation.x, 0.08 + Math.sin(time * 2.2) * 0.015, 0.12);
                bot.torso.rotation.y = THREE.MathUtils.lerp(bot.torso.rotation.y, targetTorsoYaw * 0.5, 0.12);
                bot.torso.rotation.z = THREE.MathUtils.lerp(bot.torso.rotation.z, 0, 0.12);

                // Seated Legs (thighs horizontal, knees 90 deg down, feet flat)
                bot.leftLeg.hip.rotation.x = THREE.MathUtils.lerp(bot.leftLeg.hip.rotation.x, -1.48, 0.12);
                bot.rightLeg.hip.rotation.x = THREE.MathUtils.lerp(bot.rightLeg.hip.rotation.x, -1.48, 0.12);
                bot.leftLeg.hip.rotation.y = THREE.MathUtils.lerp(bot.leftLeg.hip.rotation.y, -0.06, 0.12);
                bot.rightLeg.hip.rotation.y = THREE.MathUtils.lerp(bot.rightLeg.hip.rotation.y, 0.06, 0.12);
                bot.leftLeg.knee.rotation.x = THREE.MathUtils.lerp(bot.leftLeg.knee.rotation.x, 1.54, 0.12);
                bot.rightLeg.knee.rotation.x = THREE.MathUtils.lerp(bot.rightLeg.knee.rotation.x, 1.54, 0.12);
                bot.leftLeg.ankle.rotation.x = THREE.MathUtils.lerp(bot.leftLeg.ankle.rotation.x, -0.08, 0.12);
                bot.rightLeg.ankle.rotation.x = THREE.MathUtils.lerp(bot.rightLeg.ankle.rotation.x, -0.08, 0.12);

                // Arms: Forearms over desk, hands typing on holographic keys
                bot.leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.x, -0.42, 0.15);
                bot.leftArm.shoulder.rotation.y = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.y, 0.18, 0.15);
                bot.leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.z, -0.15, 0.15);
                bot.leftArm.elbow.rotation.x = THREE.MathUtils.lerp(bot.leftArm.elbow.rotation.x, -1.25, 0.15);
                bot.leftArm.elbow.rotation.z = THREE.MathUtils.lerp(bot.leftArm.elbow.rotation.z, 0.15, 0.15);
                bot.leftArm.wrist.rotation.x = THREE.MathUtils.lerp(bot.leftArm.wrist.rotation.x, -0.12, 0.15);

                bot.rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.x, -0.42, 0.15);
                bot.rightArm.shoulder.rotation.y = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.y, -0.18, 0.15);
                bot.rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.z, 0.15, 0.15);
                bot.rightArm.elbow.rotation.x = THREE.MathUtils.lerp(bot.rightArm.elbow.rotation.x, -1.25, 0.15);
                bot.rightArm.elbow.rotation.z = THREE.MathUtils.lerp(bot.rightArm.elbow.rotation.z, -0.15, 0.15);
                bot.rightArm.wrist.rotation.x = THREE.MathUtils.lerp(bot.rightArm.wrist.rotation.x, -0.12, 0.15);

                // Dexterous 10-Finger Sinusoidal Typing Motion
                for (let f = 0; f < 5; f++) {
                    bot.leftArm.fingers[f].rotation.x = Math.sin(time * 14.0 + f * 1.3) * 0.22;
                    bot.rightArm.fingers[f].rotation.x = Math.sin(time * 14.0 + (f + 2.5) * 1.3) * 0.22;
                }

                // Head focused on workspace with cursor glance
                targetHeadPitch += 0.12;

            } else if (currentAction === 'Bored') {
                // BORED: CHIN RESTING ON PALM, LAZY FINGER TAPPING & DEEP SIGHS
                bot.root.position.y = THREE.MathUtils.lerp(bot.root.position.y, -0.24, 0.12);
                bot.pelvis.rotation.z = THREE.MathUtils.lerp(bot.pelvis.rotation.z, 0, 0.12);

                // Slight slouch and lean onto left elbow with slow deep breathing cycle
                const slowSigh = Math.sin(time * 1.2) * 0.025;
                bot.torso.rotation.x = THREE.MathUtils.lerp(bot.torso.rotation.x, 0.06 + slowSigh, 0.10);
                bot.torso.rotation.y = THREE.MathUtils.lerp(bot.torso.rotation.y, targetTorsoYaw * 0.3 - 0.05, 0.10);
                bot.torso.rotation.z = THREE.MathUtils.lerp(bot.torso.rotation.z, -0.06, 0.10);

                // Seated Legs
                bot.leftLeg.hip.rotation.x = THREE.MathUtils.lerp(bot.leftLeg.hip.rotation.x, -1.48, 0.12);
                bot.rightLeg.hip.rotation.x = THREE.MathUtils.lerp(bot.rightLeg.hip.rotation.x, -1.48, 0.12);
                bot.leftLeg.knee.rotation.x = THREE.MathUtils.lerp(bot.leftLeg.knee.rotation.x, 1.54, 0.12);
                bot.rightLeg.knee.rotation.x = THREE.MathUtils.lerp(bot.rightLeg.knee.rotation.x, 1.54, 0.12);

                // Left Arm: Elbow firmly propped on desk, hand supporting chin
                bot.leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.x, -0.55, 0.12);
                bot.leftArm.shoulder.rotation.y = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.y, 0.22, 0.12);
                bot.leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.z, -0.28, 0.12);
                bot.leftArm.elbow.rotation.x = THREE.MathUtils.lerp(bot.leftArm.elbow.rotation.x, -1.82, 0.12);
                bot.leftArm.elbow.rotation.z = THREE.MathUtils.lerp(bot.leftArm.elbow.rotation.z, 0.38, 0.12);
                bot.leftArm.wrist.rotation.x = THREE.MathUtils.lerp(bot.leftArm.wrist.rotation.x, -0.30, 0.12);
                bot.leftArm.wrist.rotation.z = THREE.MathUtils.lerp(bot.leftArm.wrist.rotation.z, -0.25, 0.12);

                for (let f = 0; f < 5; f++) {
                    bot.leftArm.fingers[f].rotation.x = 0.25; // gently curled palm
                }

                // Head tilted against left hand with wandering gaze
                targetHeadRoll = -0.22;
                targetHeadPitch = mouseNormY * 0.25 + 0.05;
                targetHeadYaw = mouseNormX * 0.40 - 0.10;

                // Right Arm: Resting lazily on desk, fingers tapping lazily in sequence
                bot.rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.x, -0.38, 0.12);
                bot.rightArm.shoulder.rotation.y = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.y, -0.12, 0.12);
                bot.rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.z, 0.22, 0.12);
                bot.rightArm.elbow.rotation.x = THREE.MathUtils.lerp(bot.rightArm.elbow.rotation.x, -1.05, 0.12);
                bot.rightArm.elbow.rotation.z = THREE.MathUtils.lerp(bot.rightArm.elbow.rotation.z, -0.20, 0.12);
                bot.rightArm.wrist.rotation.set(0, 0, 0);

                for (let f = 0; f < 5; f++) {
                    bot.rightArm.fingers[f].rotation.x = Math.max(0, Math.sin(time * 3.2 - f * 0.8)) * 0.35;
                }

            } else if (currentAction === 'Greet') {
                // GREET: COURTEOUS EXECUTIVE BOW & NATURAL HUMAN HAND WAVE BESIDE HEAD
                const waveCycle = Math.sin(time * 6.5);
                bot.root.position.y = THREE.MathUtils.lerp(bot.root.position.y, 0, 0.12);

                // Polite upper torso forward inclination
                bot.torso.rotation.x = THREE.MathUtils.lerp(bot.torso.rotation.x, 0.08, 0.12);
                bot.torso.rotation.y = THREE.MathUtils.lerp(bot.torso.rotation.y, targetTorsoYaw + 0.05, 0.10);
                bot.torso.rotation.z = THREE.MathUtils.lerp(bot.torso.rotation.z, -0.04, 0.10);

                // Right Arm: Shoulder abducts upper arm outward and forward beside head
                bot.rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.x, -1.50, 0.15);
                bot.rightArm.shoulder.rotation.y = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.y, -0.60, 0.15);
                bot.rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.z, 1.10, 0.15);
                // Forearm vertical beside temple waving side-to-side
                bot.rightArm.elbow.rotation.x = THREE.MathUtils.lerp(bot.rightArm.elbow.rotation.x, -1.15, 0.15);
                bot.rightArm.elbow.rotation.z = THREE.MathUtils.lerp(bot.rightArm.elbow.rotation.z, waveCycle * 0.25, 0.25);
                bot.rightArm.wrist.rotation.x = THREE.MathUtils.lerp(bot.rightArm.wrist.rotation.x, 0, 0.15);
                bot.rightArm.wrist.rotation.z = THREE.MathUtils.lerp(bot.rightArm.wrist.rotation.z, waveCycle * 0.35, 0.25);

                for (let f = 0; f < 5; f++) {
                    bot.rightArm.fingers[f].rotation.x = 0.08; // natural open wave hand
                }

                // Left Arm: Relaxed at side with natural elbow flexion
                bot.leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.x, 0.06, 0.12);
                bot.leftArm.shoulder.rotation.y = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.y, 0, 0.12);
                bot.leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.z, -0.14, 0.12);
                bot.leftArm.elbow.rotation.x = THREE.MathUtils.lerp(bot.leftArm.elbow.rotation.x, -0.22, 0.12);
                bot.leftArm.elbow.rotation.z = THREE.MathUtils.lerp(bot.leftArm.elbow.rotation.z, 0, 0.12);
                bot.leftArm.wrist.rotation.set(0, 0, 0);

                for (let f = 0; f < 5; f++) {
                    bot.leftArm.fingers[f].rotation.x = 0.05;
                }

                // Standing Legs
                bot.leftLeg.hip.rotation.set(0, 0, 0);
                bot.rightLeg.hip.rotation.set(0, 0, 0);
                bot.leftLeg.knee.rotation.x = THREE.MathUtils.lerp(bot.leftLeg.knee.rotation.x, 0.05, 0.12);
                bot.rightLeg.knee.rotation.x = THREE.MathUtils.lerp(bot.rightLeg.knee.rotation.x, 0.05, 0.12);
                bot.leftLeg.ankle.rotation.set(0, 0, 0);
                bot.rightLeg.ankle.rotation.set(0, 0, 0);

            } else if (currentAction === 'Happy') {
                // HAPPY / EXCITEMENT: CELEBRATORY GESTURES, ENERGETIC HEAD NODS & PULSING GLOW
                const happyBounce = Math.abs(Math.sin(time * 4.5)) * 0.04;
                bot.root.position.y = THREE.MathUtils.lerp(bot.root.position.y, happyBounce, 0.15);

                // Energetic upright torso with lively sway
                bot.torso.rotation.x = THREE.MathUtils.lerp(bot.torso.rotation.x, -0.05, 0.12);
                bot.torso.rotation.y = THREE.MathUtils.lerp(bot.torso.rotation.y, targetTorsoYaw + Math.sin(time * 4.5) * 0.06, 0.12);
                bot.torso.rotation.z = THREE.MathUtils.lerp(bot.torso.rotation.z, Math.sin(time * 3.0) * 0.03, 0.12);

                // Both arms raised cheerfully in celebratory welcoming posture
                bot.leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.x, -0.65, 0.15);
                bot.leftArm.shoulder.rotation.y = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.y, 0.30, 0.15);
                bot.leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.z, -0.75, 0.15);
                bot.leftArm.elbow.rotation.x = THREE.MathUtils.lerp(bot.leftArm.elbow.rotation.x, -0.95, 0.15);
                bot.leftArm.elbow.rotation.z = THREE.MathUtils.lerp(bot.leftArm.elbow.rotation.z, 0, 0.15);

                bot.rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.x, -0.65, 0.15);
                bot.rightArm.shoulder.rotation.y = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.y, -0.30, 0.15);
                bot.rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.z, 0.75, 0.15);
                bot.rightArm.elbow.rotation.x = THREE.MathUtils.lerp(bot.rightArm.elbow.rotation.x, -0.95, 0.15);
                bot.rightArm.elbow.rotation.z = THREE.MathUtils.lerp(bot.rightArm.elbow.rotation.z, 0, 0.15);

                for (let f = 0; f < 5; f++) {
                    bot.leftArm.fingers[f].rotation.x = -0.15; // splayed open joyful palms
                    bot.rightArm.fingers[f].rotation.x = -0.15;
                }

                // Cheerful head nod & tilt
                targetHeadPitch += Math.sin(time * 5.0) * 0.09;
                targetHeadRoll += Math.cos(time * 2.5) * 0.07;

                // Standing Legs
                bot.leftLeg.hip.rotation.set(0, 0, 0);
                bot.rightLeg.hip.rotation.set(0, 0, 0);
                bot.leftLeg.knee.rotation.x = THREE.MathUtils.lerp(bot.leftLeg.knee.rotation.x, 0.05, 0.12);
                bot.rightLeg.knee.rotation.x = THREE.MathUtils.lerp(bot.rightLeg.knee.rotation.x, 0.05, 0.12);

            } else if (currentAction === 'Anger') {
                // ANGER: CROSSED ARMS, HEAD SHAKE DISAPPROVAL, IMPATIENT FOOT TAPPING & RED GLOW
                bot.root.position.y = THREE.MathUtils.lerp(bot.root.position.y, 0, 0.12);

                // Rigid stern torso posture
                bot.torso.rotation.x = THREE.MathUtils.lerp(bot.torso.rotation.x, -0.04, 0.12);
                bot.torso.rotation.y = THREE.MathUtils.lerp(bot.torso.rotation.y, 0, 0.12);
                bot.torso.rotation.z = THREE.MathUtils.lerp(bot.torso.rotation.z, 0.04, 0.12);

                // Arms tightly crossed across chest
                // Left arm crossed over
                bot.leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.x, -0.68, 0.15);
                bot.leftArm.shoulder.rotation.y = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.y, 0.48, 0.15);
                bot.leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.z, -0.58, 0.15);
                bot.leftArm.elbow.rotation.x = THREE.MathUtils.lerp(bot.leftArm.elbow.rotation.x, -1.78, 0.15);
                bot.leftArm.elbow.rotation.z = THREE.MathUtils.lerp(bot.leftArm.elbow.rotation.z, 0.55, 0.15);

                // Right arm crossed under
                bot.rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.x, -0.62, 0.15);
                bot.rightArm.shoulder.rotation.y = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.y, -0.48, 0.15);
                bot.rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.z, 0.58, 0.15);
                bot.rightArm.elbow.rotation.x = THREE.MathUtils.lerp(bot.rightArm.elbow.rotation.x, -1.72, 0.15);
                bot.rightArm.elbow.rotation.z = THREE.MathUtils.lerp(bot.rightArm.elbow.rotation.z, -0.55, 0.15);

                for (let f = 0; f < 5; f++) {
                    bot.leftArm.fingers[f].rotation.x = 0.4; // folded hands
                    bot.rightArm.fingers[f].rotation.x = 0.4;
                }

                // Head shakes side-to-side in stern disapproval
                targetHeadYaw += Math.sin(time * 5.5) * 0.22;

                // Right foot taps impatiently on the dais floor
                const footTap = Math.max(0, Math.sin(time * 8.5)) * 0.16;
                bot.rightLeg.ankle.rotation.x = THREE.MathUtils.lerp(bot.rightLeg.ankle.rotation.x, footTap, 0.35);
                bot.rightLeg.knee.rotation.x = THREE.MathUtils.lerp(bot.rightLeg.knee.rotation.x, 0.05 + footTap * 0.25, 0.35);

                bot.leftLeg.hip.rotation.set(0, 0, 0);
                bot.leftLeg.knee.rotation.x = THREE.MathUtils.lerp(bot.leftLeg.knee.rotation.x, 0.05, 0.12);
                bot.leftLeg.ankle.rotation.set(0, 0, 0);

            } else if (currentAction === 'Walk') {
                // WALK: NATURAL HUMANOID BIPEDAL STRIDE
                const walkFreq = 3.6;
                const w = time * walkFreq;
                const legSwing = Math.sin(w) * 0.45;
                const armSwing = Math.sin(w) * 0.38;

                // Pelvis bounce & hips counter-oscillation
                bot.root.position.y = Math.abs(Math.sin(w)) * 0.035;
                bot.pelvis.rotation.z = Math.sin(w) * 0.03;
                bot.torso.rotation.y = THREE.MathUtils.lerp(bot.torso.rotation.y, targetTorsoYaw - Math.sin(w) * 0.08, 0.12);
                bot.torso.rotation.x = 0.04;

                // Legs kinematics
                bot.leftLeg.hip.rotation.x = legSwing;
                bot.rightLeg.hip.rotation.x = -legSwing;
                bot.leftLeg.knee.rotation.x = Math.max(0, -Math.cos(w) * 0.58);
                bot.rightLeg.knee.rotation.x = Math.max(0, Math.cos(w) * 0.58);
                bot.leftLeg.ankle.rotation.x = -legSwing * 0.5;
                bot.rightLeg.ankle.rotation.x = legSwing * 0.5;

                // Arms reciprocal swing
                bot.leftArm.shoulder.rotation.x = -armSwing;
                bot.leftArm.shoulder.rotation.y = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.y, 0, 0.15);
                bot.leftArm.shoulder.rotation.z = -0.15;
                bot.leftArm.elbow.rotation.x = -0.25 - Math.max(0, -armSwing * 0.35);
                bot.leftArm.elbow.rotation.z = THREE.MathUtils.lerp(bot.leftArm.elbow.rotation.z, 0, 0.15);
                bot.leftArm.wrist.rotation.set(0, 0, 0);

                bot.rightArm.shoulder.rotation.x = armSwing;
                bot.rightArm.shoulder.rotation.y = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.y, 0, 0.15);
                bot.rightArm.shoulder.rotation.z = 0.15;
                bot.rightArm.elbow.rotation.x = -0.25 - Math.max(0, armSwing * 0.35);
                bot.rightArm.elbow.rotation.z = THREE.MathUtils.lerp(bot.rightArm.elbow.rotation.z, 0, 0.15);
                bot.rightArm.wrist.rotation.set(0, 0, 0);

                for (let f = 0; f < 5; f++) {
                    bot.leftArm.fingers[f].rotation.x = 0.10;
                    bot.rightArm.fingers[f].rotation.x = 0.10;
                }

            } else if (currentAction === 'Jump') {
                // JUMP: ATHLETIC HUMANOID LEAP & CUSHION
                const jumpPeriod = 1.6;
                const phase = (actionElapsed % jumpPeriod) / jumpPeriod;

                if (phase < 0.25) {
                    // Crouch prepare
                    const p = phase / 0.25;
                    bot.root.position.y = -0.12 * Math.sin(p * Math.PI);
                    bot.leftLeg.hip.rotation.x = -0.35 * p;
                    bot.rightLeg.hip.rotation.x = -0.35 * p;
                    bot.leftLeg.knee.rotation.x = 0.65 * p;
                    bot.rightLeg.knee.rotation.x = 0.65 * p;
                    bot.leftArm.shoulder.rotation.x = 0.4 * p;
                    bot.rightArm.shoulder.rotation.x = 0.4 * p;
                } else if (phase < 0.70) {
                    // Airborne Jump Peak
                    const p = (phase - 0.25) / 0.45;
                    const jumpHeight = Math.sin(p * Math.PI) * 0.48;
                    bot.root.position.y = jumpHeight;

                    bot.leftLeg.hip.rotation.x = 0.25;
                    bot.rightLeg.hip.rotation.x = -0.15;
                    bot.leftLeg.knee.rotation.x = 0.35;
                    bot.rightLeg.knee.rotation.x = 0.45;

                    // Arms flared for aerodynamic balance
                    bot.leftArm.shoulder.rotation.z = -0.7;
                    bot.rightArm.shoulder.rotation.z = 0.7;
                    bot.leftArm.shoulder.rotation.x = -0.3;
                    bot.rightArm.shoulder.rotation.x = -0.3;
                } else {
                    // Landing cushion
                    bot.root.position.y = THREE.MathUtils.lerp(bot.root.position.y, 0, 0.2);
                    bot.leftLeg.hip.rotation.x = THREE.MathUtils.lerp(bot.leftLeg.hip.rotation.x, 0, 0.2);
                    bot.rightLeg.hip.rotation.x = THREE.MathUtils.lerp(bot.rightLeg.hip.rotation.x, 0, 0.2);
                    bot.leftLeg.knee.rotation.x = THREE.MathUtils.lerp(bot.leftLeg.knee.rotation.x, 0.05, 0.2);
                    bot.rightLeg.knee.rotation.x = THREE.MathUtils.lerp(bot.rightLeg.knee.rotation.x, 0.05, 0.2);
                    bot.leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(bot.leftArm.shoulder.rotation.z, -0.15, 0.2);
                    bot.rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(bot.rightArm.shoulder.rotation.z, 0.15, 0.2);
                }

                for (let f = 0; f < 5; f++) {
                    bot.leftArm.fingers[f].rotation.x = 0.10;
                    bot.rightArm.fingers[f].rotation.x = 0.10;
                }
            }

            // Head and Neck Smooth Cursor Tracking (Applied dynamically across all actions)
            bot.head.rotation.y = THREE.MathUtils.lerp(bot.head.rotation.y, targetHeadYaw, 0.10);
            bot.head.rotation.x = THREE.MathUtils.lerp(bot.head.rotation.x, targetHeadPitch, 0.10);
            bot.head.rotation.z = THREE.MathUtils.lerp(bot.head.rotation.z, targetHeadRoll, 0.10);

            renderer.render(scene, camera);
        }

        // Viewport Intersection Throttling (Halts Three.js rendering when scrolled away)
        if ('IntersectionObserver' in window && container) {
            const botObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    isBotVisible = entry.isIntersecting;
                    if (isBotVisible && !isBotAnimating) {
                        isBotAnimating = true;
                        clock.getDelta();
                        requestAnimationFrame(animate);
                    }
                });
            }, { threshold: 0.05 });
            botObserver.observe(container);
        }

        animate();

        // 9. Dynamic Responsive Resize Handler
        function onWindowResize() {
            if (!container) return;
            width = container.clientWidth || 600;
            height = container.clientHeight || 480;

            camera.aspect = width / height;
            if (width < 640) {
                camera.fov = 36;
                camera.position.set(0, 1.05, 4.3);
            } else if (width < 1024) {
                camera.fov = 33;
                camera.position.set(0, 1.05, 4.1);
            } else {
                camera.fov = 30;
                camera.position.set(0, 1.05, 3.8);
            }
            camera.updateProjectionMatrix();
            renderer.setSize(width, height);
        }
        window.addEventListener('resize', onWindowResize);

        // 10. Autonomous Sentient Emotional Lifecycle
        // Seamlessly cycles every 6.5s: Sit -> Bored -> Greet -> Happy -> Walk -> Jump -> Anger -> Sit
        setInterval(() => {
            currentEmotionIdx = (currentEmotionIdx + 1) % emotionsCycle.length;
            setAction(emotionsCycle[currentEmotionIdx]);
        }, 6500);
    }
    initCyberBot();

    // ----------------------------------------------------------------------
    // 11. LIVE FEATURED PARTNER / SPONSOR AD SLOTS (FIRESTORE REAL-TIME)
    // ----------------------------------------------------------------------
    async function initFeaturedSponsorsSlot() {
        const container = document.getElementById('featured-partners-slot');
        if (!container) return;

        try {
            const isNestedPath = /\/(services|guides)\//.test(window.location.pathname);
            const modPath = isNestedPath ? '../firebase-config.js' : './firebase-config.js';
            const { subscribeToCollection, updateRecordInFirestore } = await import(modPath);
            if (typeof subscribeToCollection !== 'function') return;

            const isStylesPage = window.location.pathname.includes('styles');
            const renderSponsorsSlot = (records) => {
                const now = Date.now();
                const slotPriority = { all_site_bundle: 0, featured_home: 1, styles_hub: 2 };
                const activeAds = (records || []).filter((r) => {
                    if (!(r.active === true || r.status === 'active')) return false;
                    if (r.expiresAt && Number(r.expiresAt) < now) return false;
                    if (!r.url || !/^https?:\/\//i.test(r.url)) return false;
                    const slot = r.slot || 'featured_home';
                    if (isStylesPage) return slot === 'styles_hub' || slot === 'featured_home' || slot === 'all_site_bundle';
                    return slot === 'featured_home' || slot === 'all_site_bundle';
                }).sort((a, b) => (slotPriority[a.slot] ?? 3) - (slotPriority[b.slot] ?? 3));

                container.innerHTML = '';
                const wrap = document.createElement('div');
                wrap.className = 'container';

                const head = document.createElement('div');
                head.className = 'featured-sponsors-head';
                const kicker = document.createElement('span');
                kicker.className = 'featured-sponsors-kicker';
                kicker.textContent = 'FEATURED PARTNERS & SPONSORS';
                const cta = document.createElement('a');
                cta.className = 'featured-sponsors-cta';
                const advHref = isNestedPath ? '../advertise.html' : 'advertise.html';
                cta.href = advHref;
                cta.textContent = 'Advertise Here →';
                head.append(kicker, cta);

                const grid = document.createElement('div');
                grid.className = 'featured-sponsors-grid';

                if (activeAds.length === 0) {
                    const promo = document.createElement('a');
                    promo.className = 'sponsor-live-card';
                    promo.href = advHref;

                    const top = document.createElement('div');
                    top.className = 'sponsor-card-top';
                    const badge = document.createElement('span');
                    badge.className = 'sponsor-badge-tag';
                    badge.textContent = 'SPONSOR SLOT AVAILABLE';
                    const brand = document.createElement('span');
                    brand.className = 'sponsor-brand-chip';
                    brand.textContent = 'From ₹499 / week';
                    top.append(badge, brand);

                    const h3 = document.createElement('h3');
                    h3.className = 'sponsor-card-title';
                    h3.textContent = 'Feature Your SaaS, AI Tool or Brand on ElavateX.com';

                    const desc = document.createElement('p');
                    desc.className = 'sponsor-card-desc';
                    desc.textContent = 'Reach founders, CTOs, and business buyers across our Homepage & Styles Directory. Reserve online and pay via UPI or Razorpay.';

                    const foot = document.createElement('div');
                    foot.className = 'sponsor-card-foot';
                    const host = document.createElement('span');
                    host.className = 'sponsor-domain-label';
                    host.textContent = 'elavatex.com/advertise';
                    const pill = document.createElement('span');
                    pill.className = 'sponsor-cta-pill';
                    pill.textContent = 'Book Ad Slot →';
                    foot.append(host, pill);

                    promo.append(top, h3, desc, foot);
                    grid.appendChild(promo);
                    wrap.append(head, grid);
                    container.appendChild(wrap);
                    container.hidden = false;
                    return;
                }

                activeAds.slice(0, 3).forEach((ad) => {
                    const card = document.createElement('a');
                    card.className = 'sponsor-live-card';
                    card.href = ad.url;
                    card.target = '_blank';
                    card.rel = 'sponsored noopener noreferrer';

                    const top = document.createElement('div');
                    top.className = 'sponsor-card-top';
                    const badge = document.createElement('span');
                    badge.className = 'sponsor-badge-tag';
                    badge.textContent = 'PARTNER • SPONSORED';
                    const brand = document.createElement('span');
                    brand.className = 'sponsor-brand-chip';
                    brand.textContent = ad.brand || 'Featured Partner';
                    top.append(badge, brand);

                    const h3 = document.createElement('h3');
                    h3.className = 'sponsor-card-title';
                    h3.textContent = ad.headline || ad.brand || '';

                    const desc = document.createElement('p');
                    desc.className = 'sponsor-card-desc';
                    desc.textContent = ad.description || '';

                    const foot = document.createElement('div');
                    foot.className = 'sponsor-card-foot';
                    const host = document.createElement('span');
                    host.className = 'sponsor-domain-label';
                    try {
                        host.textContent = new URL(ad.url).hostname.replace(/^www\./, '');
                    } catch {
                        host.textContent = 'partner';
                    }
                    const pill = document.createElement('span');
                    pill.className = 'sponsor-cta-pill';
                    pill.textContent = (ad.ctaLabel || 'Visit Website') + ' ↗';
                    foot.append(host, pill);

                    card.append(top, h3, desc, foot);
                    card.addEventListener('click', () => {
                        if (ad.id && typeof updateRecordInFirestore === 'function') {
                            updateRecordInFirestore('sponsors', ad.id, { clicks: (Number(ad.clicks) || 0) + 1 });
                        }
                    });
                    grid.appendChild(card);
                });

                wrap.append(head, grid);
                container.appendChild(wrap);
                container.hidden = false;
            };

            renderSponsorsSlot([]);
            subscribeToCollection('sponsors', renderSponsorsSlot, () => renderSponsorsSlot([]));

            // 12. GOOGLE ADSENSE AUTO-ADS & DISPLAY SLOTS (Only on editorial/content/tool/service pages — never on legal/contact/checkout)
            let adsenseBooted = false;
            const curPath = window.location.pathname.toLowerCase();
            const isAdExcludedPage = /\/(contact|advertise|privacy-policy|terms|admin|poster)(\/|$|\.)/.test(curPath);
            if (!isAdExcludedPage) subscribeToCollection('site_settings', (settings) => {
                if (adsenseBooted) return;
                const cfg = (settings || []).find(r => r.settingKey === 'ads_payment' || r.id === 'ads_payment');
                const pubId = (cfg?.adsensePubId || 'ca-pub-5306467521118476').trim();
                const slotId = (cfg?.adsenseSlotId || '5589517681').trim();
                const enabled = cfg?.adsenseEnabled !== false;

                if (!enabled || !/^ca-pub-\d{10,20}$/i.test(pubId)) return;
                adsenseBooted = true;

                if (!document.querySelector('meta[name="google-adsense-account"]')) {
                    const meta = document.createElement('meta');
                    meta.name = 'google-adsense-account';
                    meta.content = pubId;
                    document.head.appendChild(meta);
                }

                if (!document.querySelector('script[src*="adsbygoogle.js"]')) {
                    const script = document.createElement('script');
                    script.async = true;
                    script.crossOrigin = 'anonymous';
                    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(pubId)}`;
                    document.head.appendChild(script);
                }

                document.querySelectorAll('.elavatex-adsense-slot').forEach((slotEl) => {
                    if (slotEl.dataset.adsInit === '1' || slotEl.querySelector('ins.adsbygoogle')) return;
                    slotEl.dataset.adsInit = '1';
                    slotEl.hidden = false;

                    if (/^\d{6,16}$/.test(slotId)) {
                        const ins = document.createElement('ins');
                        ins.className = 'adsbygoogle';
                        ins.style.display = 'block';
                        ins.setAttribute('data-ad-client', pubId);
                        ins.setAttribute('data-ad-slot', slotId);
                        ins.setAttribute('data-ad-format', 'auto');
                        ins.setAttribute('data-full-width-responsive', 'true');
                        slotEl.appendChild(ins);
                        try {
                            (window.adsbygoogle = window.adsbygoogle || []).push({});
                        } catch {}
                    }
                });
            });
        } catch (err) {
            console.warn('Sponsor slot load warning:', err);
        }
    }
    initFeaturedSponsorsSlot();
});
