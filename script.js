/* ===== Tombol scroll ke atas (asli) ===== */
const scrollUp = document.querySelector(".scroll-up");
const navbar = document.querySelector(".navbar");

window.addEventListener("scroll", () => {
    scrollUp.classList.toggle("scroll-active", window.scrollY > 500);
    navbar.classList.toggle("scrolled", window.scrollY > 40);
});

/* ===== Scroll halus saat pindah section lewat navbar ===== */
const reduceScroll = matchMedia("(prefers-reduced-motion: reduce)").matches;

document.querySelectorAll('.navbar-box .menu a[href^="#"]').forEach(link => {
    link.addEventListener("click", e => {
        const target = document.querySelector(link.getAttribute("href"));
        if (!target) return;
        e.preventDefault();
        history.pushState(null, "", link.getAttribute("href"));

        const maxY = document.documentElement.scrollHeight - innerHeight;
        const endY = Math.max(0, Math.min(target.getBoundingClientRect().top + scrollY - 90, maxY));

        if (reduceScroll) { scrollTo(0, endY); return; }

        const startY = scrollY, distance = Math.abs(endY - startY);
        const duration = Math.min(1400, 500 + distance * 0.4);
        const t0 = performance.now();
        const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        document.documentElement.style.scrollBehavior = "auto";
        const step = now => {
            const p = Math.min((now - t0) / duration, 1);
            scrollTo(0, startY + (endY - startY) * ease(p));
            if (p < 1) requestAnimationFrame(step);
            else document.documentElement.style.scrollBehavior = "";
        };
        requestAnimationFrame(step);
    });
});

/* ===== Animasi scroll (GSAP) + objek 3D (Three.js) ===== */
(function () {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = matchMedia("(pointer: coarse)").matches;
    const canvas = document.getElementById("bg3d");
    const hasGSAP = window.gsap && window.ScrollTrigger;
    if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

    /* ---------- 3D: satu objek yang ikut scroll & ganti posisi/warna per bagian ---------- */
    const state = { nx: 0.86, ny: 0.5, s: 1.1, op: 0.9, color: { r: 0, g: 0.7, b: 0.6 } };
    let currentSection = "hero";

    function sectionStates() {
        const wide = innerWidth >= 900;
        return {
            hero:   { pos: wide ? { nx: 0.86, ny: 0.5,  s: 1.1,  op: 0.9 }  : { nx: 0.82, ny: 0.28, s: 0.42, op: 0.6 },  hex: 0x00b496 },
            about:  { pos: wide ? { nx: 0.95, ny: 0.5,  s: 0.36, op: 0.85 } : { nx: 0.88, ny: 0.1,  s: 0.28, op: 0.35 }, hex: 0xffffff },
            proyek: { pos: wide ? { nx: 0.05, ny: 0.5,  s: 0.36, op: 0.85 } : { nx: 0.12, ny: 0.1,  s: 0.28, op: 0.35 }, hex: 0x00a88c },
            footer: { pos: { nx: 0.5, ny: 0.9, s: 0.3, op: 0.9 }, hex: 0xffffff }
        };
    }

    function go(name) {
        currentSection = name;
        const t = sectionStates()[name], c = new THREE.Color(t.hex);
        gsap.to(state, Object.assign({ duration: 1.4, ease: "power3.inOut", overwrite: true }, t.pos));
        gsap.to(state.color, { r: c.r, g: c.g, b: c.b, duration: 1 });
    }

    function initThree() {
        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
        } catch (e) { canvas.style.display = "none"; return; }
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

        const FOV = 50, Z = 8;
        const scene = new THREE.Scene();
        const cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
        cam.position.z = Z;

        const mats = [];
        const wire = (geo, op) => {
            const m = new THREE.MeshBasicMaterial({ wireframe: true, transparent: true, opacity: op });
            mats.push(m);
            return new THREE.Mesh(geo, m);
        };

        const main = new THREE.Group();
        const knot = wire(new THREE.TorusKnotGeometry(1, 0.3, 100, 12), 1);
        const sats = new THREE.Group();
        const ico = wire(new THREE.IcosahedronGeometry(0.28, 0), 1);
        const octa = wire(new THREE.OctahedronGeometry(0.22, 0), 1);
        const ring = wire(new THREE.TorusGeometry(1.9, 0.012, 6, 90), 0.6);
        ico.position.set(1.9, 0, 0);
        octa.position.set(-1.9, 0.3, 0);
        ring.rotation.x = 1.2;
        sats.add(ico, octa, ring);
        main.add(knot, sats);
        scene.add(main);

        const N = 320, arr = new Float32Array(N * 3);
        for (let i = 0; i < N; i++) {
            arr[i * 3] = (Math.random() - 0.5) * 20;
            arr[i * 3 + 1] = (Math.random() - 0.5) * 14;
            arr[i * 3 + 2] = -8 + Math.random() * 10;
        }
        const pg = new THREE.BufferGeometry();
        pg.setAttribute("position", new THREE.BufferAttribute(arr, 3));
        const pm = new THREE.PointsMaterial({ size: 0.05, transparent: true, opacity: 0.6 });
        const pts = new THREE.Points(pg, pm);
        scene.add(pts);

        function resize() {
            renderer.setSize(innerWidth, innerHeight, false);
            cam.aspect = innerWidth / innerHeight;
            cam.updateProjectionMatrix();
        }
        resize();

        const mouse = { x: 0, y: 0 }, sm = { x: 0, y: 0 };
        if (!coarse) addEventListener("pointermove", e => {
            mouse.x = e.clientX / innerWidth - 0.5;
            mouse.y = e.clientY / innerHeight - 0.5;
        });

        let wasWide = innerWidth >= 900, last = performance.now(), t = 0;
        addEventListener("resize", () => {
            resize();
            const w = innerWidth >= 900;
            if (w !== wasWide && hasGSAP) { wasWide = w; go(currentSection); }
        });

        function frame(now) {
            const dt = Math.min((now - last) / 1000, 0.05); last = now;
            if (!reduce) t += dt;
            sm.x += (mouse.x - sm.x) * 0.06;
            sm.y += (mouse.y - sm.y) * 0.06;
            const sy = scrollY;

            const halfH = Math.tan(FOV / 2 * Math.PI / 180) * Z, halfW = halfH * cam.aspect;
            main.position.set((state.nx * 2 - 1) * halfW, (1 - state.ny * 2) * halfH + Math.sin(t) * 0.1, 0);
            main.scale.setScalar(state.s);

            knot.rotation.x = t * 0.25 + sm.y * 0.8;
            knot.rotation.y = t * 0.35 + sy * 0.004 + sm.x * 1.0;
            sats.rotation.y = -t * 0.6 + sy * 0.002;
            sats.rotation.z = Math.sin(t * 0.4) * 0.3;
            pts.rotation.y = t * 0.02 + sy * 0.0004;
            pts.rotation.x = sy * 0.0003;

            const col = state.color;
            mats.forEach(m => m.color.setRGB(col.r, col.g, col.b));
            pm.color.setRGB(col.r, col.g, col.b);
            knot.material.opacity = state.op;
            ico.material.opacity = octa.material.opacity = state.op;
            ring.material.opacity = state.op * 0.6;
            pm.opacity = state.op * 0.6;

            renderer.render(scene, cam);
            if (!reduce) requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
        if (reduce) addEventListener("scroll", () => requestAnimationFrame(frame), { passive: true });
    }

    if (window.THREE && canvas) {
        const first = sectionStates().hero;
        Object.assign(state, first.pos);
        const c0 = new THREE.Color(first.hex);
        state.color = { r: c0.r, g: c0.g, b: c0.b };
        initThree();
    } else if (canvas) { canvas.style.display = "none"; }

    if (!hasGSAP || reduce) return;

    /* ---------- Posisi/warna objek 3D per bagian ---------- */
    if (window.THREE) {
        [["header", "hero", "top 55%"], ["#tentang", "about", "top 55%"],
         ["#proyek", "proyek", "top 55%"], ["footer", "footer", "top bottom"]].forEach(([sel, name, start], i, all) => {
            ScrollTrigger.create({
                trigger: sel, start, end: "bottom 55%",
                onEnter: () => go(name),
                onEnterBack: () => go(name),
                onLeaveBack: () => i > 0 && go(all[i - 1][1])
            });
        });
    }

    /* ---------- Progress bar ---------- */
    gsap.to(".scroll-progress", {
        scaleX: 1, ease: "none",
        scrollTrigger: { trigger: document.documentElement, start: "top top", end: "bottom bottom", scrub: 0.2 }
    });

    /* ---------- Hero ---------- */
    gsap.from(".hero-box img", { scale: 0.6, opacity: 0, rotate: -8, duration: 1.2, ease: "back.out(1.6)" });
    gsap.from(".hero-box h1", { y: 40, opacity: 0, duration: 1, delay: 0.3, ease: "power3.out" });
    gsap.to(".hero-box img", { y: -14, duration: 2.4, repeat: -1, yoyo: true, ease: "sine.inOut", delay: 1.2 });
    gsap.to(".hero-box", {
        y: -90, opacity: 0.15, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top 20%", end: "bottom top", scrub: true }
    });

    /* ---------- Judul: muncul per kata ---------- */
    document.querySelectorAll(".tentang .container > h1, .tentang-box .box:nth-child(2) > h1, .proyek .container > h1").forEach(h => {
        const text = h.textContent.trim();
        h.setAttribute("aria-label", text);
        h.innerHTML = text.split(/\s+/).map(w => '<span class="w" aria-hidden="true"><span class="wi">' + w + "</span></span>").join(" ");
        gsap.from(h.querySelectorAll(".wi"), {
            yPercent: 115, rotate: 4, duration: 1, stagger: 0.08, ease: "power4.out",
            scrollTrigger: { trigger: h, start: "top 88%", once: true }
        });
    });

    /* ---------- Tentang ---------- */
    const aboutImg = document.querySelector(".tentang-box .box:nth-child(1) img");
    gsap.from(aboutImg, {
        x: -120, rotationY: 35, opacity: 0, transformPerspective: 900, duration: 1.3, ease: "power3.out",
        scrollTrigger: { trigger: aboutImg, start: "top 85%", once: true }
    });
    gsap.from(".tentang-box .box:nth-child(1) > div", {
        x: 120, opacity: 0, duration: 1.3, ease: "power3.out",
        scrollTrigger: { trigger: aboutImg, start: "top 85%", once: true }
    });
    gsap.from(".tentang-box .box:nth-child(2) > p", {
        y: 30, opacity: 0, duration: 1, ease: "power3.out",
        scrollTrigger: { trigger: ".tentang-box .box:nth-child(2) > p", start: "top 90%", once: true }
    });

    /* ---------- Tools & Proyek: kartu masuk bergantian dengan efek 3D ---------- */
    gsap.set(".tools-box", { opacity: 0 });
    gsap.set(".proyek-box .box", { opacity: 0 });
    gsap.set(".proyek-box .box img", { clipPath: "inset(0% 0% 100% 0% round 10px)" });

    ScrollTrigger.batch(".tools-box", {
        start: "top 92%", once: true,
        onEnter: b => gsap.fromTo(b, { y: 60, rotationX: -45, transformPerspective: 700 },
            { y: 0, rotationX: 0, opacity: 1, stagger: 0.1, duration: 0.9, ease: "power3.out" })
    });
    ScrollTrigger.batch(".proyek-box .box", {
        start: "top 90%", once: true,
        onEnter: b => {
            gsap.fromTo(b, { y: 80, rotationX: 18, transformPerspective: 900 },
                { y: 0, rotationX: 0, opacity: 1, stagger: 0.18, duration: 1.1, ease: "power3.out" });
            b.forEach((box, i) => gsap.to(box.querySelector("img"), {
                clipPath: "inset(0% 0% 0% 0% round 10px)", duration: 1.3, delay: 0.15 + i * 0.18, ease: "power3.inOut"
            }));
        }
    });

    /* ---------- Footer ---------- */
    gsap.from("footer > *", {
        y: 30, opacity: 0, stagger: 0.15, duration: 0.9, ease: "power3.out",
        scrollTrigger: { trigger: "footer", start: "top 98%", once: true }
    });

    /* ---------- Interaksi: kartu miring 3D mengikuti kursor + tombol magnetik ---------- */
    if (!coarse) {
        document.querySelectorAll(".tools-box, .proyek-box .box").forEach(el => {
            el.addEventListener("pointermove", e => {
                const r = el.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
                gsap.to(el, { rotationY: x * 10, rotationX: -y * 10, transformPerspective: 800, duration: 0.4, ease: "power2.out", overwrite: "auto" });
            });
            el.addEventListener("pointerleave", () =>
                gsap.to(el, { rotationY: 0, rotationX: 0, duration: 0.6, ease: "power3.out", overwrite: "auto" }));
        });
        document.querySelectorAll(".tentang-box .box:nth-child(1) a, .proyek-btn a").forEach(a => {
            const qx = gsap.quickTo(a, "x", { duration: 0.4, ease: "power3" });
            const qy = gsap.quickTo(a, "y", { duration: 0.4, ease: "power3" });
            a.addEventListener("pointermove", e => {
                const r = a.getBoundingClientRect();
                qx((e.clientX - r.left - r.width / 2) * 0.25);
                qy((e.clientY - r.top - r.height / 2) * 0.35);
            });
            a.addEventListener("pointerleave", () => { qx(0); qy(0); });
        });
    }

    addEventListener("load", () => ScrollTrigger.refresh());
})();