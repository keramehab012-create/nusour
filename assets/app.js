// نسخة العرض الاستاتيكية: البيانات بتتحفظ في المتصفح (localStorage)
// نفس صفحات وأزرار المنصة الحقيقية، من غير سيرفر.
(function () {
    const KEY = 'nusour_demo_v1';
    const SKEY = 'nusour_demo_session';

    const DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الجمعة'];
    const GROUPS = ['المجموعة الأولى', 'المجموعة التانية'];

    function seed() {
        const sessions = [];
        let position = 0;
        for (const day of DAYS) {
            sessions.push({ id: ++position, day, group_name: GROUPS[0], time: '5:00 م', position });
            sessions.push({ id: ++position, day, group_name: GROUPS[1], time: '6:00 م', position });
        }
        return {
            settings: {
                price: '350',
                pay_instapay: '',
                pay_vodafone: '',
                pay_etisalat: '',
                academy_phone: '01000000000',
                academy_phone_note: 'مؤقت',
            },
            sessions,
            players: [
                { id: 1, full_name: 'أحمد محمد علي', guardian_phone: '01012345678', group_name: GROUPS[0], progress: 65, belt: 'blue', pin: '1234' },
                { id: 2, full_name: 'محمود سيد حسن', guardian_phone: '01098765432', group_name: GROUPS[0], progress: 40, belt: 'orange', pin: '1234' },
                { id: 3, full_name: 'يوسف طارق', guardian_phone: '01055566677', group_name: GROUPS[1], progress: 80, belt: 'green', pin: '1234' },
            ],
            developers: [{ id: 1, name: 'كريم ايهاب القطان', email: 'karim@nusour.app', password: 'NusourDemo2026!' }],
            chat: [
                { id: 1, author: 'النظام', role: 'system', body: 'ده شات الفريق. الرسائل بتتحفظ على الجهاز ده في نسخة العرض.', created_at: new Date().toISOString() },
                { id: 2, author: 'كريم ايهاب القطان', role: 'dev', body: 'التمرين السبت 5 العصر. راجعوا الحضور قبل الحصة.', created_at: new Date().toISOString() },
            ],
        };
    }

    function load() {
        try {
            const raw = localStorage.getItem(KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && parsed.settings && Array.isArray(parsed.players)) return parsed;
            }
        } catch (error) { /* تجاهل وابدأ من جديد */ }
        const fresh = seed();
        save(fresh);
        return fresh;
    }

    function save(state) {
        try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (error) { /* التخزين مقفول */ }
    }

    function loadSession() {
        try {
            const raw = localStorage.getItem(SKEY);
            return raw ? JSON.parse(raw) : null;
        } catch (error) { return null; }
    }

    function saveSession(session) {
        try {
            if (session) localStorage.setItem(SKEY, JSON.stringify(session));
            else localStorage.removeItem(SKEY);
        } catch (error) { /* التخزين مقفول */ }
    }

    const ROUTES = {
        'index.html': '/', '': '/', '/': '/',
        'players.html': '/players', 'schedule.html': '/schedule', 'pay.html': '/pay',
        'account.html': '/account', 'developer.html': '/developer', 'login.html': '/login', 'app.html': '/app',
    };

    const routeOf = () => {
        const file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
        return ROUTES[file] || '/';
    };

    let state = load();
    let session = null;

    function resolveSession() {
        const raw = loadSession();
        if (!raw) return null;
        if (raw.kind === 'dev') {
            const dev = state.developers.find((item) => item.id === raw.devId);
            return dev ? { kind: 'dev', dev } : null;
        }
        const player = state.players.find((item) => item.id === raw.playerId);
        return player ? { kind: 'player', player } : null;
    }

    const digits = (value) => String(value || '').replace(/[^0-9]/g, '');
    const nextId = (list) => list.reduce((max, item) => Math.max(max, item.id), 0) + 1;

    function handle(action, data, form) {
        if (action === 'register') {
            const name = String(data.get('full_name') || '').trim();
            const phone = digits(data.get('guardian_phone'));
            const pin = digits(data.get('pin'));
            const groupName = String(data.get('group_name') || GROUPS[0]);
            if (name.length < 3 || phone.length < 10 || pin.length < 4) return { err: 'bad-input' };
            if (state.players.some((player) => player.guardian_phone === phone)) return { err: 'phone-taken' };
            state.players.push({
                id: nextId(state.players),
                full_name: name,
                guardian_phone: phone,
                group_name: groupName,
                progress: 0,
                belt: 'yellow',
                pin,
            });
            save(state);
            return { ok: 'registered' };
        }

        if (action === 'login-dev') {
            const email = String(data.get('email') || '').trim().toLowerCase();
            const password = String(data.get('password') || '');
            const dev = state.developers.find((item) => item.email.toLowerCase() === email && item.password === password);
            if (!dev) return { err: 'bad-login', route: '/login' };
            saveSession({ kind: 'dev', devId: dev.id });
            return { ok: '', route: '/developer' };
        }

        if (action === 'login-player') {
            const phone = digits(data.get('phone'));
            const pin = digits(data.get('pin'));
            const player = state.players.find((item) => item.guardian_phone === phone && item.pin === pin);
            if (!player) return { err: 'bad-player', route: '/login' };
            saveSession({ kind: 'player', playerId: player.id });
            return { ok: '', route: '/account' };
        }

        if (action === 'logout') {
            saveSession(null);
            return { ok: '', route: '/login' };
        }

        if (action === 'player') {
            if (!resolveSession() || resolveSession().kind !== 'dev') return { err: 'dev-only', route: '/login' };
            const id = Number(form.dataset.playerId);
            const player = state.players.find((item) => item.id === id);
            if (!player) return { err: 'bad-input' };
            const progress = Number(data.get('progress'));
            player.progress = Number.isFinite(progress) ? Math.max(0, Math.min(100, Math.round(progress))) : player.progress;
            player.belt = String(data.get('belt') || player.belt);
            save(state);
            return { ok: 'saved' };
        }

        if (action === 'schedule') {
            if (!resolveSession() || resolveSession().kind !== 'dev') return { err: 'dev-only', route: '/login' };
            for (const slot of state.sessions) {
                const value = data.get('time_' + slot.id);
                if (value != null && String(value).trim()) slot.time = String(value).trim();
            }
            save(state);
            return { ok: 'saved' };
        }

        if (action === 'site') {
            if (!resolveSession() || resolveSession().kind !== 'dev') return { err: 'dev-only', route: '/login' };
            for (const key of ['price', 'pay_instapay', 'pay_vodafone', 'pay_etisalat', 'academy_phone']) {
                const value = data.get(key);
                if (value != null) state.settings[key] = String(value).trim();
            }
            save(state);
            return { ok: 'saved' };
        }

        if (action === 'chat') {
            const current = resolveSession();
            if (!current || current.kind !== 'dev') return { err: 'dev-only', route: '/login' };
            const body = String(data.get('body') || '').trim();
            if (!body) return { err: 'bad-input' };
            state.chat.push({ id: nextId(state.chat), author: current.dev.name, role: 'dev', body, created_at: new Date().toISOString() });
            save(state);
            return { ok: 'chat-sent' };
        }

        if (action === 'developer') {
            if (!resolveSession() || resolveSession().kind !== 'dev') return { err: 'dev-only', route: '/login' };
            if (state.developers.length >= 2) return { err: 'max-devs' };
            const name = String(data.get('name') || '').trim();
            const email = String(data.get('email') || '').trim();
            const password = String(data.get('password') || '');
            if (name.length < 3 || !email.includes('@') || password.length < 8) return { err: 'bad-input' };
            state.developers.push({ id: nextId(state.developers), name, email, password });
            save(state);
            return { ok: 'dev-added' };
        }

        return { err: 'bad-input' };
    }

    function render(flags) {
        session = resolveSession();
        NUSOUR_RENDER.setData(state);
        const page = NUSOUR_RENDER.renderPage(routeOf(), session, flags || {});
        document.title = page.title;
        document.body.innerHTML = page.body;
        document.documentElement.setAttribute('dir', 'rtl');
        document.documentElement.setAttribute('lang', 'ar');
        syncRanges();
    }

    function syncRanges() {
        document.querySelectorAll('input.range').forEach((input) => {
            const out = document.getElementById(input.dataset.output || '');
            const paint = () => {
                if (out) out.textContent = input.value + '%';
                const pct = ((input.value - input.min) / (input.max - input.min)) * 100;
                input.style.setProperty('--fill', pct + '%');
            };
            paint();
        });
    }

    document.addEventListener('input', (event) => {
        const input = event.target;
        if (!input.classList || !input.classList.contains('range')) return;
        const out = document.getElementById(input.dataset.output || '');
        if (out) out.textContent = input.value + '%';
        const pct = ((input.value - input.min) / (input.max - input.min)) * 100;
        input.style.setProperty('--fill', pct + '%');
    });

    document.addEventListener('submit', (event) => {
        const form = event.target;
        if (!form.dataset || !form.dataset.action) return;
        event.preventDefault();
        const result = handle(form.dataset.action, new FormData(form), form);
        if (result.route) {
            location.href = result.route.replace('/', '') + '.html';
            return;
        }
        const flags = { ok: result.ok, err: result.err };
        if (history.replaceState) history.replaceState(null, '', location.pathname);
        render(flags);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    const params = new URLSearchParams(location.search);
    render({ ok: params.get('ok'), err: params.get('err') });
})();
