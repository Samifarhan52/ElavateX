/**
 * ElavateX Services Editorial Engine
 * Charcoal Grey #17181C | Moonlit Silver #E6E9EE | Signal Red #E10600
 * Distinct Bespoke 3D Physics & Canvas per Service Page
 */
(function() {
    'use strict';

    document.addEventListener('DOMContentLoaded', () => {
        initServiceNavbar();
        initServiceScrollTrack();
        initBespokeAmbientCanvas();
    });

    // -------------------------------------------------------------------------
    // 1. NAVBAR & MOBILE DRAWER ORCHESTRATION
    // -------------------------------------------------------------------------
    function initServiceNavbar() {
        const navbar = document.getElementById('navbar') || document.querySelector('.dedicated-fixed-navbar');
        const mobileToggle = document.getElementById('mobile-toggle');
        const mobileDrawer = document.getElementById('mobile-drawer');
        const drawerClose = document.getElementById('drawer-close');
        const drawerLinks = document.querySelectorAll('.drawer-link, .drawer-service-link');
        const switcherBtn = document.getElementById('service-switcher-btn');
        const switcherDropdown = document.querySelector('.service-switcher-dropdown');

        if (navbar) {
            window.addEventListener('scroll', () => {
                if (window.scrollY > 30) {
                    navbar.classList.add('scrolled');
                } else {
                    navbar.classList.remove('scrolled');
                }
            }, { passive: true });
        }

        if (switcherBtn && switcherDropdown) {
            switcherBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const isOpen = switcherDropdown.classList.contains('show');
                switcherDropdown.classList.toggle('show');
                switcherBtn.setAttribute('aria-expanded', !isOpen);
            });

            document.addEventListener('click', (e) => {
                if (!switcherBtn.contains(e.target) && !switcherDropdown.contains(e.target)) {
                    switcherDropdown.classList.remove('show');
                    switcherBtn.setAttribute('aria-expanded', 'false');
                }
            });
        }

        if (mobileToggle && mobileDrawer) {
            mobileToggle.addEventListener('click', (e) => {
                e.stopPropagation();
                mobileDrawer.classList.toggle('open');
                document.body.style.overflow = mobileDrawer.classList.contains('open') ? 'hidden' : '';
            });
        }

        if (drawerClose && mobileDrawer) {
            drawerClose.addEventListener('click', () => {
                mobileDrawer.classList.remove('open');
                document.body.style.overflow = '';
            });
        }

        // Tap outside drawer to close
        document.addEventListener('click', (e) => {
            if (mobileDrawer && mobileDrawer.classList.contains('open')) {
                if (!mobileDrawer.contains(e.target) && (!mobileToggle || !mobileToggle.contains(e.target))) {
                    mobileDrawer.classList.remove('open');
                    document.body.style.overflow = '';
                }
            }
        });

        // Escape key dismiss
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && mobileDrawer && mobileDrawer.classList.contains('open')) {
                mobileDrawer.classList.remove('open');
                document.body.style.overflow = '';
            }
        });

        drawerLinks.forEach(link => {
            link.addEventListener('click', () => {
                if (mobileDrawer) {
                    mobileDrawer.classList.remove('open');
                    document.body.style.overflow = '';
                }
            });
        });
    }

    // -------------------------------------------------------------------------
    // 2. VERTICAL SCROLL TRACK THUMB TRACKING (Right Screen Edge)
    // -------------------------------------------------------------------------
    function initServiceScrollTrack() {
        const thumb = document.querySelector('.service-track-thumb');
        if (!thumb) return;

        window.addEventListener('scroll', () => {
            const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
            if (maxScroll <= 0) return;
            const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
            // Move thumb along the 220px track
            thumb.style.top = `${progress * 190 + 15}px`;
        }, { passive: true });
    }

    // -------------------------------------------------------------------------
    // 3. BESPOKE 3D AMBIENT CANVAS PER SERVICE PAGE
    // -------------------------------------------------------------------------
    function initBespokeAmbientCanvas() {
        const canvas = document.getElementById('service-matrix-canvas');
        if (!canvas || window.innerWidth <= 768) return;
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let width = 0;
        let height = 0;
        let mouseX = 0;
        let mouseY = 0;
        let targetMouseX = 0;
        let targetMouseY = 0;
        let isCanvasVisible = true;
        let canvasAnimating = false;
        let activeLoop = null;

        function startLoop() {
            if (!activeLoop || canvasAnimating || !isCanvasVisible || document.hidden) return;
            canvasAnimating = true;
            requestAnimationFrame(activeLoop);
        }

        if ('IntersectionObserver' in window && canvas.parentElement) {
            const obs = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    isCanvasVisible = entry.isIntersecting;
                    if (isCanvasVisible) startLoop();
                });
            }, { threshold: 0.05 });
            obs.observe(canvas.parentElement);
        }

        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) startLoop();
        });

        function resize() {
            const rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
            width = canvas.width = rect.width;
            height = canvas.height = rect.height;
        }

        window.addEventListener('resize', resize, { passive: true });
        resize();

        window.addEventListener('mousemove', (e) => {
            if (!isCanvasVisible || document.hidden) return;
            const rect = canvas.getBoundingClientRect();
            targetMouseX = ((e.clientX - rect.left) / (width || 1) - 0.5) * 40;
            targetMouseY = ((e.clientY - rect.top) / (height || 1) - 0.5) * 40;
        }, { passive: true });

        // Identify which service page is active
        const isSMM = document.getElementById('smm-hero') !== null;
        const isApp = document.getElementById('app-hero') !== null;
        const isWeb = document.getElementById('web-hero') !== null;

        // A. SOCIAL MEDIA: Lightweight Particles (no expensive per-frame blur filter)
        if (isSMM) {
            const items = [];
            const COUNT = 26;

            for (let i = 0; i < COUNT; i++) {
                items.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    size: Math.random() * 2.5 + 1.5,
                    alpha: Math.random() * 0.4 + 0.15,
                    vx: (Math.random() - 0.5) * 0.35,
                    vy: -(Math.random() * 0.45 + 0.2),
                    color: Math.random() < 0.5 ? '#4338CA' : '#059669'
                });
            }

            activeLoop = function animateSMM() {
                if (!isCanvasVisible || document.hidden) { canvasAnimating = false; return; }
                mouseX += (targetMouseX - mouseX) * 0.05;
                mouseY += (targetMouseY - mouseY) * 0.05;
                ctx.clearRect(0, 0, width, height);

                for (let i = 0; i < items.length; i++) {
                    const p = items[i];
                    p.x += p.vx;
                    p.y += p.vy;
                    if (p.y < -20) { p.y = height + 20; p.x = Math.random() * width; }
                    if (p.x < 0) p.x = width;
                    if (p.x > width) p.x = 0;

                    ctx.globalAlpha = p.alpha;
                    ctx.fillStyle = p.color;
                    ctx.beginPath();
                    ctx.arc(p.x + mouseX * 0.4, p.y + mouseY * 0.4, p.size, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.globalAlpha = 1;
                requestAnimationFrame(activeLoop);
            };
            startLoop();
            return;
        }

        // B. WEB DEVELOPMENT: Lightweight 3D Constellation Nodes
        if (isWeb) {
            const nodes = [];
            const NODE_COUNT = 28;

            for (let i = 0; i < NODE_COUNT; i++) {
                nodes.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    z: Math.random() * 350 + 120,
                    vx: (Math.random() - 0.5) * 0.4,
                    vy: (Math.random() - 0.5) * 0.4,
                    radius: Math.random() * 2 + 1,
                    isAccent: Math.random() < 0.35
                });
            }

            activeLoop = function animateWeb() {
                if (!isCanvasVisible || document.hidden) { canvasAnimating = false; return; }
                mouseX += (targetMouseX - mouseX) * 0.05;
                mouseY += (targetMouseY - mouseY) * 0.05;
                ctx.clearRect(0, 0, width, height);

                for (let i = 0; i < nodes.length; i++) {
                    const n = nodes[i];
                    n.x += n.vx;
                    n.y += n.vy;

                    if (n.x < 0) n.x = width;
                    if (n.x > width) n.x = 0;
                    if (n.y < 0) n.y = height;
                    if (n.y > height) n.y = 0;

                    const drawX = n.x + mouseX * (160 / n.z);
                    const drawY = n.y + mouseY * (160 / n.z);

                    ctx.globalAlpha = n.isAccent ? 0.55 : 0.25;
                    ctx.fillStyle = n.isAccent ? '#4338CA' : '#94A3B8';
                    ctx.beginPath();
                    ctx.arc(drawX, drawY, n.radius, 0, Math.PI * 2);
                    ctx.fill();

                    for (let j = i + 1; j < nodes.length; j++) {
                        const n2 = nodes[j];
                        const dx = n.x - n2.x;
                        const dy = n.y - n2.y;
                        if (dx * dx + dy * dy < 12100) {
                            ctx.globalAlpha = 1;
                            ctx.beginPath();
                            ctx.moveTo(drawX, drawY);
                            ctx.lineTo(n2.x + mouseX * (160 / n2.z), n2.y + mouseY * (160 / n2.z));
                            ctx.strokeStyle = (n.isAccent || n2.isAccent) ? 'rgba(67, 56, 202, 0.2)' : 'rgba(148, 163, 184, 0.09)';
                            ctx.lineWidth = 0.8;
                            ctx.stroke();
                        }
                    }
                }
                ctx.globalAlpha = 1;
                requestAnimationFrame(activeLoop);
            };
            startLoop();
            return;
        }

        // C. MOBILE APPS: Lightweight Gyro Rings
        if (isApp) {
            const rings = [
                { r: 160, tilt: 0.6, speed: 0.008, color: 'rgba(67, 56, 202, 0.2)' },
                { r: 230, tilt: -0.4, speed: -0.006, color: 'rgba(5, 150, 105, 0.16)' }
            ];
            let angle = 0;

            activeLoop = function animateApp() {
                if (!isCanvasVisible || document.hidden) { canvasAnimating = false; return; }
                mouseX += (targetMouseX - mouseX) * 0.05;
                mouseY += (targetMouseY - mouseY) * 0.05;
                ctx.clearRect(0, 0, width, height);

                angle += 0.01;
                const centerX = width * 0.72 + mouseX * 0.5;
                const centerY = height * 0.5 + mouseY * 0.5;

                for (let i = 0; i < rings.length; i++) {
                    const rg = rings[i];
                    ctx.save();
                    ctx.translate(centerX, centerY);
                    ctx.rotate(angle * rg.speed * 100);
                    ctx.scale(1, rg.tilt);
                    ctx.beginPath();
                    ctx.arc(0, 0, rg.r, 0, Math.PI * 2);
                    ctx.strokeStyle = rg.color;
                    ctx.lineWidth = 1.4;
                    ctx.stroke();
                    ctx.restore();
                }

                requestAnimationFrame(activeLoop);
            };
            startLoop();
        }
    }
})();
