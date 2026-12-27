// منصة أكاديمية النسور — نفس صفحات السيرفر الحقيقي، بس بترسم في المتصفح
// (نسخة عرض استاتيكية: البيانات بتتحفظ على جهاز الزائر بس)
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.NUSOUR_RENDER = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    const esc = (value) => String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');

    const BELTS = [
        { id: 'yellow', name: 'أصفر', color: '#e6c235' },
        { id: 'orange', name: 'برتقالي', color: '#e07b2a' },
        { id: 'green', name: 'أخضر', color: '#3f8f4f' },
        { id: 'blue', name: 'أزرق', color: '#2f6fb5' },
        { id: 'brown', name: 'بني', color: '#7a4b2a' },
        { id: 'black', name: 'أسود', color: '#141414' },
    ];
    const beltOf = (id) => BELTS.find((belt) => belt.id === id) ?? BELTS[0];

    const TABS = [
        { href: 'index.html', label: 'الرئيسية', icon: 'home' },
        { href: 'players.html', label: 'اللاعبين', icon: 'users' },
        { href: 'schedule.html', label: 'المواعيد', icon: 'calendar' },
        { href: 'pay.html', label: 'الاشتراك', icon: 'card' },
        { href: 'account.html', label: 'حسابي', icon: 'user' },
    ];

    const ICONS = {
        home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z',
        users: 'M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3.3 2.7-6 6-6s6 2.7 6 6zm13.5 0c0-2.2-.9-4.2-2.4-5.6.8-.2 1.6-.4 2.4-.4 3.3 0 6 2.7 6 6z',
        calendar: 'M4 5h16v16H4zM4 9h16M8 3v4M16 3v4',
        card: 'M3 6h18v12H3zM3 10h18',
        user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9c0-4 3.6-7 8-7s8 3 8 7',
        wrench: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 2.5v2.6M12 18.9v2.6M4.6 12H2M22 12h-2.6M6.7 6.7 4.9 4.9M19.1 19.1l-1.8-1.8M17.3 6.7l1.8-1.8M4.9 19.1l1.8-1.8',
    };

    const MESSAGES = {
        'dev-only': 'الصفحة دي للمطوّرين بس.',
        'bad-login': 'الإيميل أو الباسورد غلط.',
        'bad-player': 'رقم ولي الأمر أو الرقم السري غلط.',
        'login-required': 'لازم تدخل الأول.',
        'registered': 'اللاعب اتسجّل. تقدر تدخل بحسابه برقم ولي الأمر والرقم السري.',
        'saved': 'التعديل اتحفظ.',
        'chat-sent': 'الرسالة وصلت لشات الفريق.',
        'bad-input': 'في بيانات ناقصة أو غلط.',
        'dev-added': 'المطوّر التاني اتضاف.',
        'max-devs': 'المنصة بتسمح بمطوّرين بس.',
        'phone-taken': 'رقم ولي الأمر ده مسجّل قبل كده. لو اللاعب عنده حساب، ادخل بيه.',
    };

    let DATA = { settings: {}, sessions: [], players: [], developers: [], chat: [] };
    const setData = (data) => { DATA = data; };
    const getSetting = (key, fallback = '') => (DATA.settings && DATA.settings[key] != null ? DATA.settings[key] : fallback);
    const scheduleRows = () => DATA.sessions.slice().sort((a, b) => a.position - b.position);
    const allPlayers = () => DATA.players.slice().sort((a, b) => a.id - b.id);
    const allDevelopers = () => DATA.developers.slice().sort((a, b) => a.id - b.id);
    const allChat = () => DATA.chat.slice().sort((a, b) => a.id - b.id);

    function icon(name, className = 'tab-icon') {
        return '<svg class="' + className + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (ICONS[name] || ICONS.home) + '"/></svg>';
    }

    function layout({ title, active, session, body }) {
        const tabs = [...TABS];
        if (session?.kind === 'dev') tabs.push({ href: 'developer.html', label: 'المطوّر', icon: 'wrench' });
        const nav = tabs.map((tab) => {
            const isActive = tab.href === active ? ' is-active' : '';
            return '<a class="tab' + isActive + '" href="' + tab.href + '">' + icon(tab.icon) + '<span>' + esc(tab.label) + '</span></a>';
        }).join('');
        return {
            title,
            body: '<main class="page"><article class="card">' + body + '</article></main>'
                + '<nav class="tabbar">' + nav + '</nav>',
        };
    }

    function header({ title, fact, factKnown = false, intro }) {
        return '<header class="head">'
            + '<h1 class="title">' + esc(title) + '</h1>'
            + (fact ? '<p class="fact' + (factKnown ? ' is-known' : '') + '">' + esc(fact) + '</p>' : '')
            + (intro ? '<p class="intro">' + esc(intro) + '</p>' : '')
            + '</header>';
    }

    const group = (label, inner) => '<section class="group"><h2 class="group-label">' + esc(label) + '</h2>' + inner + '</section>';
    const caption = (text) => '<p class="caption">' + esc(text) + '</p>';
    const notice = (text, tone = 'ok') => (text ? '<p class="notice is-' + tone + '">' + esc(text) + '</p>' : '');

    function facts(items) {
        return '<dl class="facts">' + items.map((item) => '<div class="fact-row"><dt>' + esc(item.label) + '</dt><dd' + (item.known ? ' class="is-known"' : '') + '><bdi>' + esc(item.value) + '</bdi></dd></div>').join('') + '</dl>';
    }

    function beltChip(belt, extraClass = '') {
        return '<span class="belt-chip' + (extraClass ? ' ' + extraClass : '') + '" style="--belt-color:' + belt.color + '">'
            + '<span class="belt-dot"></span>' + esc(belt.name) + '</span>';
    }

    function card(title, text) {
        return '<div class="mini-card"><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p></div>';
    }

    function field(label, name, type, value = '', placeholder = '', dir = '') {
        return '<div class="field"><label class="label" for="f-' + name + '">' + esc(label) + '</label>'
            + '<input class="input" id="f-' + name + '" name="' + name + '" type="' + type + '"'
            + (value ? ' value="' + esc(value) + '"' : '')
            + (placeholder ? ' placeholder="' + esc(placeholder) + '"' : '')
            + (dir ? ' dir="' + dir + '"' : '')
            + '></div>';
    }

    function beltsSection() {
        const items = BELTS.map((belt, index) => '<li class="belt-row" style="--belt-color:' + belt.color + '">'
            + '<span class="belt-step">' + (index + 1) + '</span>'
            + '<span class="belt-name">' + esc(belt.name) + '</span></li>').join('');
        return group('الأحزمة', '<ol class="belts">' + items + '</ol>'
            + caption('الترتيب من أول حزام لآخر حزام في الأكاديمية. الحزام بيتحدد لكل لاعب من صفحة المطوّر.'));
    }

    const phoneLabel = () => getSetting('academy_phone') + (getSetting('academy_phone_note') ? ' (' + getSetting('academy_phone_note') + ')' : '');

    // ---------------------------------------------------------------- pages

    function homePage(session, flags) {
        const rows = scheduleRows();
        const days = [...new Set(rows.map((row) => row.day))];
        const price = getSetting('price', '350');
        const body = header({
            title: 'من أول حزام لآخر بطولة.',
            fact: 'أكاديمية النسور · كونغ فو · القاهرة',
            intro: 'أكاديمية النسور بقت منصة واحدة: نسبة تعلّم كل لاعب بتتحدّث من المطوّر، المواعيد واضحة، والاشتراك بيتم من غير لف ودوران.',
        })
            + '<div class="hero"><img src="assets/photos/nusour-hero.jpg" alt="رسم توضيحي لثلاثة لاعبين في وقفة كونغ فو"></div>'
            + caption('رسم توضيحي، مش صورة من التمرين.')
            + '<div class="stats">'
            + '<div class="stat"><b>' + rows.length + '</b><span>حصص في الأسبوع</span></div>'
            + '<div class="stat"><b>' + esc(price) + ' ج.م</b><span>الباقة الشهرية</span></div>'
            + '<div class="stat"><b>' + days.length + ' أيام</b><span>أيام التمرين</span></div>'
            + '</div>'
            + group('ابدأ', '<div class="cta">'
                + '<a class="btn primary" href="players.html">سجّل لاعب</a>'
                + '<a class="btn secondary" href="schedule.html">المواعيد والباقات</a>'
                + '<a class="btn secondary" href="app.html">التطبيق</a>'
                + '</div>')
            + group('اللي في المنصة', '<div class="cards">'
                + card('تسجيل اللاعبين', 'الاسم الكامل ورقم ولي الأمر، من غير إيميل.')
                + card('نسبة التعلّم', 'المطوّر بيحدّثها لكل لاعب، واللاعب بيشوفها في حسابه.')
                + card('المواعيد والباقات', 'بتتعدّل من صفحة المطوّر بس.')
                + card('شات الفريق', 'مساحة للمطوّرين والمدربين يتواصلوا فيها.')
                + card('الاشتراك', 'إنستاباي وفودافون كاش واتصالات كاش في صفحة واحدة.')
                + card('التطبيق', 'نفس المنصة على الموبايل، والزرار جوه الموقع.')
                + '</div>')
            + beltsSection()
            + group('المكان', facts([
                { label: 'العنوان', value: 'القاهرة، مصر' },
                { label: 'أيام التمرين', value: days.join('، ') + '، 5 م و 6 م' },
                { label: 'التواصل', value: phoneLabel() },
            ]))
            + caption('دي نسخة عرض: البيانات بتتحفظ على الجهاز اللي بتفتح منه بس.')
            + notice(MESSAGES[flags.ok], 'ok')
            + notice(MESSAGES[flags.err] || (flags.err ? flags.err : ''), 'error');
        return layout({ title: 'أكاديمية النسور', active: 'index.html', session, body });
    }

    function loginPage(session, flags) {
        const body = header({
            title: 'الدخول',
            fact: 'المطوّرين واللاعبين',
            intro: 'المطوّر بيدخل بالإيميل والباسورد. اللاعب بيدخل برقم ولي الأمر والرقم السري اللي اختاره وقت التسجيل.',
        })
            + notice(MESSAGES[flags.ok], 'ok')
            + notice(MESSAGES[flags.err] || (flags.err ? flags.err : ''), 'error')
            + group('مطوّر', '<form class="form" data-action="login-dev">'
                + field('الإيميل', 'email', 'email', '', 'name@example.com')
                + field('الباسورد', 'password', 'password')
                + '<button class="btn primary" type="submit">دخول المطوّر</button>'
                + '</form>'
                + caption('دخول تجريبي: karim@nusour.app / NusourDemo2026!'))
            + group('لاعب', '<form class="form" data-action="login-player">'
                + field('رقم ولي الأمر', 'phone', 'tel', '', '01xxxxxxxxx', 'ltr')
                + field('الرقم السري', 'pin', 'password', '', '••••')
                + '<button class="btn primary" type="submit">دخول اللاعب</button>'
                + '</form>'
                + caption('دخول تجريبي: 01012345678 / 1234'))
            + caption('مفيش إيميل للاعبين. التسجيل من صفحة اللاعبين.');
        return layout({ title: 'الدخول · أكاديمية النسور', active: 'account.html', session, body });
    }

    function playersPage(session, flags) {
        const isDev = session?.kind === 'dev';
        const rows = allPlayers();
        const groups = ['المجموعة الأولى', 'المجموعة التانية'];

        let roster = '';
        if (isDev) {
            roster = rows.length
                ? '<ul class="roster">' + rows.map((player) => playerCard(player, true)).join('') + '</ul>'
                : caption('مفيش لاعبين مسجّلين لسه.');
        } else if (session?.kind === 'player') {
            roster = '<ul class="roster">' + playerCard(session.player, false) + '</ul>'
                + caption('إنت شايف بياناتك إنت بس. باقي اللاعبين مش ظاهرين لحد.');
        } else {
            roster = caption('في ' + rows.length + ' لاعب مسجّل في الأكاديمية. اللاعب بيدخل بحسابه ويشوف بياناته هو بس.');
        }

        const body = header({
            title: 'اللاعبين',
            fact: rows.length + ' لاعب مسجّل',
            intro: 'كل لاعب بيسجّل باسمه الكامل ورقم ولي الأمر، من غير إيميل. نسبة التعلّم بيحدّدها المطوّر من صفحته.',
        })
            + notice(MESSAGES[flags.ok], 'ok')
            + notice(MESSAGES[flags.err] || (flags.err ? flags.err : ''), 'error')
            + group('تسجيل لاعب جديد', '<form class="form" data-action="register">'
                + field('الاسم الكامل', 'full_name', 'text', '', 'أحمد محمد علي')
                + field('رقم ولي الأمر', 'guardian_phone', 'tel', '', '01xxxxxxxxx', 'ltr')
                + '<label class="label">المجموعة</label><div class="choice">'
                + groups.map((name, index) => '<label class="chip"><input type="radio" name="group_name" value="' + esc(name) + '"' + (index === 0 ? ' checked' : '') + '><span>' + esc(name) + '</span></label>').join('')
                + '</div>'
                + field('الرقم السري للاعب (4 أرقام)', 'pin', 'password', '', '••••', 'ltr')
                + '<button class="btn primary" type="submit">سجّل اللاعب</button>'
                + '</form>'
                + caption('الرقم السري بيدخل بيه اللاعب على حسابه. مفيش إيميل خالص.'))
            + group(isDev ? 'اللاعبين المسجّلين' : 'بياناتك', roster);
        return layout({ title: 'اللاعبين · أكاديمية النسور', active: 'players.html', session, body });
    }

    function playerCard(player, editable) {
        const belt = beltOf(player.belt);
        const head = '<div class="player-head"><span class="player-name">' + esc(player.full_name) + '</span>'
            + '<span class="player-pct">' + player.progress + '%</span>' + beltChip(belt) + '</div>'
            + '<div class="bar"><span style="width:' + player.progress + '%"></span></div>'
            + '<div class="player-meta">' + esc(player.group_name) + ' · ولي الأمر ' + esc(player.guardian_phone) + '</div>';

        if (!editable) return '<li class="player">' + head + '</li>';

        const beltOptions = BELTS.map((item) => '<label class="belt-opt" style="--belt-color:' + item.color + '">'
            + '<input type="radio" name="belt" value="' + item.id + '"' + (item.id === player.belt ? ' checked' : '') + '>'
            + '<span class="belt-face"><span class="belt-dot"></span><span>' + esc(item.name) + '</span></span></label>').join('');

        return '<li class="player"><form data-action="player" data-player-id="' + player.id + '">'
            + head
            + '<div class="label-row"><label class="label" for="r' + player.id + '">نسبة التعلّم</label>'
            + '<output class="range-value" id="p' + player.id + '">' + player.progress + '%</output></div>'
            + '<input class="range" id="r' + player.id + '" type="range" name="progress" min="0" max="100" step="1" value="' + player.progress + '" data-output="p' + player.id + '">'
            + '<label class="label">الحزام</label><div class="belt-picker">' + beltOptions + '</div>'
            + '<button class="btn primary" type="submit">احفظ</button>'
            + '</form></li>';
    }

    function schedulePage(session, flags) {
        const rows = scheduleRows();
        const days = [...new Set(rows.map((row) => row.day))];
        const cards = days.map((day) => {
            const slots = rows.filter((row) => row.day === day);
            return '<li class="day"><span class="day-name">' + esc(day) + '</span><span class="day-slots">'
                + slots.map((slot) => '<span class="slot"><span class="slot-group">' + esc(slot.group_name) + '</span><span class="slot-time">' + esc(slot.time) + '</span></span>').join('')
                + '</span></li>';
        }).join('');

        const body = header({
            title: 'المواعيد والباقات',
            fact: days.length + ' أيام · 5 م و 6 م',
            intro: 'حصص الأسبوع لكل مجموعة، والباقة الشهرية. الجدول والأسعار بيتعدّلوا من صفحة المطوّر.',
        })
            + notice(MESSAGES[flags.ok], 'ok')
            + group('حصص الأسبوع', '<ul class="days">' + cards + '</ul>'
                + caption('كل يوم فيه حصتين: المجموعة الأولى 5 العصر، والمجموعة التانية 6 مساءً. الخميس راحة.'))
            + group('الباقات', facts([{ label: 'شهري', value: getSetting('price', '350') + ' ج.م · طول الشهر', known: true }]))
            + caption('الباقة الشهرية بس هي اللي متسجلة دلوقتي. لو فيه باقة ربع سنوية أو سنوية، تتضاف من صفحة المطوّر.');
        return layout({ title: 'المواعيد · أكاديمية النسور', active: 'schedule.html', session, body });
    }

    function payPage(session, flags) {
        const methods = [
            { label: 'إنستاباي', value: getSetting('pay_instapay') },
            { label: 'فودافون كاش', value: getSetting('pay_vodafone') },
            { label: 'اتصالات كاش', value: getSetting('pay_etisalat') },
        ];
        const cards = methods.map((method) => '<div class="pay-card"><span class="pay-name">' + esc(method.label) + '</span>'
            + (method.value
                ? '<span class="pay-number" dir="ltr"><bdi>' + esc(method.value) + '</bdi></span>'
                : '<span class="pay-empty">الرقم لسه مش متسجل</span>')
            + '</div>').join('');

        const body = header({
            title: 'الاشتراك',
            fact: getSetting('price', '350') + ' ج.م في الشهر',
            factKnown: true,
            intro: 'حوّل قيمة الباقة على أي رقم من التلاتة، وبعدها ابعت صورة التحويل على رقم الأكاديمية.',
        })
            + notice(MESSAGES[flags.ok], 'ok')
            + group('طرق الدفع', '<div class="pay">' + cards + '</div>'
                + caption('الأرقام دي بتتكتب من صفحة المطوّر. أول ما تتسجل، بتظهر هنا على طول.'))
            + group('رقم الأكاديمية', facts([{ label: 'للتحويل والتواصل', value: phoneLabel() }]));
        return layout({ title: 'الاشتراك · أكاديمية النسور', active: 'pay.html', session, body });
    }

    function accountPage(session, flags) {
        if (!session) {
            return layout({
                title: 'حسابي · أكاديمية النسور',
                active: 'account.html',
                session,
                body: header({ title: 'حسابي', fact: 'لازم تدخل الأول', intro: 'اللاعب بيدخل برقم ولي الأمر والرقم السري، والمطوّر بالإيميل والباسورد.' })
                    + notice(MESSAGES[flags.err] || (flags.err ? flags.err : ''), 'error')
                    + '<p><a class="btn primary" href="login.html">الدخول</a></p>'
                    + '<p><a class="btn secondary" href="players.html">تسجيل لاعب جديد</a></p>',
            });
        }
        if (session.kind === 'player') {
            const player = session.player;
            const belt = beltOf(player.belt);
            const body = header({
                title: 'حسابي',
                fact: player.group_name,
                intro: 'بياناتك ونسبة تعلّمك. نسبة التعلّم والحزام بيحدّثهم المطوّر.',
            })
                + group('نسبة التعلّم', '<div class="player"><div class="player-head"><span class="player-name">' + esc(player.full_name) + '</span>'
                    + '<span class="player-pct">' + player.progress + '%</span>' + beltChip(belt) + '</div>'
                    + '<div class="bar"><span style="width:' + player.progress + '%"></span></div>'
                    + '<div class="player-meta">' + esc(player.group_name) + '</div></div>')
                + group('بياناتك', facts([
                    { label: 'الحزام', value: belt.name, known: true },
                    { label: 'ولي الأمر', value: player.guardian_phone },
                    { label: 'المجموعة', value: player.group_name },
                    { label: 'الباقة', value: getSetting('price', '350') + ' ج.م · شهري' },
                ]))
                + '<form data-action="logout"><button class="btn secondary" type="submit">خروج</button></form>'
                + notice(MESSAGES[flags.ok], 'ok');
            return layout({ title: 'حسابي · أكاديمية النسور', active: 'account.html', session, body });
        }
        const dev = session.dev;
        const body = header({
            title: 'حسابي',
            fact: 'مطوّر',
            intro: 'إنت داخل كمطوّر. من هنا بتوصل لصفحة المطوّر.',
        })
            + group('بياناتك', facts([
                { label: 'الاسم', value: dev.name, known: true },
                { label: 'الإيميل', value: dev.email },
                { label: 'الصلاحية', value: 'مطوّر — كل الصفحات' },
            ]))
            + '<p><a class="btn primary" href="developer.html">صفحة المطوّر</a></p>'
            + '<form data-action="logout"><button class="btn secondary" type="submit">خروج</button></form>';
        return layout({ title: 'حسابي · أكاديمية النسور', active: 'account.html', session, body });
    }

    function developerPage(session, flags) {
        if (session?.kind !== 'dev') {
            return layout({
                title: 'صفحة المطوّر · أكاديمية النسور',
                active: 'developer.html',
                session,
                body: header({ title: 'صفحة المطوّر', fact: 'لازم تدخل كمطوّر', intro: 'الصفحة دي للمطوّرين بس. الدخول بالإيميل والباسورد.' })
                    + notice(MESSAGES['dev-only'], 'error')
                    + '<p><a class="btn primary" href="login.html">الدخول</a></p>'
                    + caption('دخول تجريبي: karim@nusour.app / NusourDemo2026!'),
            });
        }
        const rows = allPlayers();
        const schedule = scheduleRows();
        const developers = allDevelopers();
        const messages = allChat();

        const progressSection = rows.length
            ? '<ul class="roster">' + rows.map((player) => playerCard(player, true)).join('') + '</ul>'
            : caption('مفيش لاعبين لسه. سجّل لاعبين من صفحة اللاعبين.');

        const scheduleForm = '<form class="form" data-action="schedule">'
            + schedule.map((slot) => '<div class="field"><label class="label" for="t' + slot.id + '">' + esc(slot.day) + ' · ' + esc(slot.group_name) + '</label>'
                + '<input class="input" id="t' + slot.id + '" name="time_' + slot.id + '" value="' + esc(slot.time) + '"></div>').join('')
            + '<button class="btn primary" type="submit">احفظ المواعيد</button></form>';

        const chatHtml = '<div class="chat">'
            + messages.map((message) => '<div class="bubble' + (message.role === 'system' ? ' is-system' : '') + '">'
                + '<div class="bubble-meta">' + esc(message.author) + ' · ' + esc(new Date(message.created_at).toLocaleString('ar-EG', { hour: '2-digit', minute: '2-digit' })) + '</div>'
                + '<p>' + esc(message.body) + '</p></div>').join('')
            + '</div>'
            + '<form class="form" data-action="chat">'
            + '<label class="label" for="chat-body">رسالة للفريق</label>'
            + '<textarea class="input" id="chat-body" name="body" rows="3" placeholder="اكتب رسالتك"></textarea>'
            + '<button class="btn primary" type="submit">إرسال</button></form>';

        const devList = '<ul class="roster">' + developers.map((dev, index) => '<li class="player"><div class="player-head"><span class="player-name">' + esc(dev.name) + '</span>'
            + '<span class="player-meta">' + (index === 0 ? 'المطوّر الأساسي' : 'مطوّر') + '</span></div>'
            + '<div class="player-meta">' + esc(dev.email) + '</div></li>').join('') + '</ul>'
            + (developers.length < 2
                ? '<form class="form" data-action="developer">'
                    + field('اسم المطوّر التاني', 'name', 'text')
                    + field('إيميله', 'email', 'email')
                    + field('باسورد مبدئي', 'password', 'password')
                    + '<button class="btn primary" type="submit">ضيف المطوّر</button></form>'
                    + caption('المنصة بتسمح بمطوّرين بس.')
                : caption('المطوّرين اكتملوا (2).'));

        const body = header({
            title: 'صفحة المطوّر',
            fact: 'وضع المطوّر شغّال · ' + esc(session.dev.email),
            factKnown: true,
            intro: 'من هنا بتتحكم في المنصة: نسبة تعلّم كل لاعب، المواعيد، الباقات، أرقام الدفع، والمطوّرين.',
        })
            + notice(MESSAGES[flags.ok], 'ok')
            + notice(MESSAGES[flags.err] || (flags.err ? flags.err : ''), 'error')
            + group('نسبة التعلّم والحزام', progressSection + caption('التعديل بيتحفظ، واللاعب بيشوفه في حسابه.'))
            + group('المواعيد', scheduleForm)
            + group('الباقات وأرقام الدفع', '<form class="form" data-action="site">'
                + field('سعر الباقة الشهرية (ج.م)', 'price', 'text', getSetting('price'), '', 'ltr')
                + field('إنستاباي', 'pay_instapay', 'text', getSetting('pay_instapay'), '010xxxxxxxx', 'ltr')
                + field('فودافون كاش', 'pay_vodafone', 'text', getSetting('pay_vodafone'), '010xxxxxxxx', 'ltr')
                + field('اتصالات كاش', 'pay_etisalat', 'text', getSetting('pay_etisalat'), '011xxxxxxxx', 'ltr')
                + field('رقم الأكاديمية للتواصل', 'academy_phone', 'text', getSetting('academy_phone'), '01xxxxxxxxx', 'ltr')
                + '<button class="btn primary" type="submit">احفظ</button></form>'
                + caption('أرقام الدفع بتظهر في صفحة الاشتراك على طول بعد الحفظ.'))
            + group('شات الفريق', chatHtml)
            + group('المطوّرين', devList);
        return layout({ title: 'صفحة المطوّر · أكاديمية النسور', active: 'developer.html', session, body });
    }

    function appPage(session) {
        const body = header({
            title: 'التطبيق',
            fact: 'نفس المنصة، على الموبايل',
            intro: 'التطبيق هو نفس المنصة اللي هنا، بحساب واحد للاعب والمطوّر. الزرار اللي جوه الموقع هو اللي هيودّي عليه.',
        })
            + group('تطبيق أكاديمية النسور', '<div class="mini-card"><h3>تطبيق أكاديمية النسور</h3>'
                + '<p>المنصة شغّالة على الموبايل من المتصفح. التطبيق نفسه لسه محتاج بناء ونشر على المتاجر، والزرار جاهز ومكانه محجوز.</p></div>')
            + caption('التطبيق المنفصل خطوة بعد كده.');
        return layout({ title: 'التطبيق · أكاديمية النسور', active: 'app.html', session, body });
    }

    const PAGES = {
        '/': homePage,
        '/players': playersPage,
        '/schedule': schedulePage,
        '/pay': payPage,
        '/account': accountPage,
        '/developer': developerPage,
        '/login': loginPage,
        '/app': appPage,
    };

    function renderPage(route, session, flags) {
        const page = PAGES[route] || homePage;
        return page(session, flags || {});
    }

    return {
        BELTS, TABS, MESSAGES, esc, beltOf, setData, renderPage, PAGES,
        getSetting, scheduleRows, allPlayers, allDevelopers, allChat,
        homePage, playersPage, schedulePage, payPage, accountPage, developerPage, loginPage, appPage,
    };
});
