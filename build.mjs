// يبني صفحات الموقع الاستاتيك من نفس دوال الرسم بتاعة المنصة
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync, copyFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const R = require('./assets/render.js');

const here = path.dirname(new URL(import.meta.url).pathname);
const out = path.join(here);

const DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الجمعة'];
const GROUPS = ['المجموعة الأولى', 'المجموعة التانية'];

const demo = {
    settings: {
        price: '350',
        pay_instapay: '',
        pay_vodafone: '',
        pay_etisalat: '',
        academy_phone: '01000000000',
        academy_phone_note: 'مؤقت',
    },
    sessions: (() => {
        const rows = [];
        let position = 0;
        for (const day of DAYS) {
            rows.push({ id: ++position, day, group_name: GROUPS[0], time: '5:00 م', position });
            rows.push({ id: ++position, day, group_name: GROUPS[1], time: '6:00 م', position });
        }
        return rows;
    })(),
    players: [
        { id: 1, full_name: 'أحمد محمد علي', guardian_phone: '01012345678', group_name: GROUPS[0], progress: 65, belt: 'blue' },
        { id: 2, full_name: 'محمود سيد حسن', guardian_phone: '01098765432', group_name: GROUPS[0], progress: 40, belt: 'orange' },
        { id: 3, full_name: 'يوسف طارق', guardian_phone: '01055566677', group_name: GROUPS[1], progress: 80, belt: 'green' },
    ],
    developers: [{ id: 1, name: 'كريم ايهاب القطان', email: 'karim@nusour.app' }],
    chat: [
        { id: 1, author: 'النظام', role: 'system', body: 'ده شات الفريق.', created_at: new Date().toISOString() },
    ],
};

R.setData(demo);

const PAGES = [
    { file: 'index.html', route: '/', desc: 'أكاديمية النسور للكونغ فو في القاهرة: المواعيد، الباقات، تسجيل اللاعبين، ونسبة تعلّم كل لاعب.' },
    { file: 'players.html', route: '/players', desc: 'تسجيل لاعب جديد في أكاديمية النسور بالاسم الكامل ورقم ولي الأمر، ونسبة تعلّم كل لاعب.' },
    { file: 'schedule.html', route: '/schedule', desc: 'مواعيد حصص أكاديمية النسور: 6 أيام في الأسبوع، حصتين كل يوم، 5 العصر و6 مساءً.' },
    { file: 'pay.html', route: '/pay', desc: 'الاشتراك الشهري في أكاديمية النسور وطرق الدفع: إنستاباي، فودافون كاش، اتصالات كاش.' },
    { file: 'account.html', route: '/account', desc: 'حساب اللاعب في أكاديمية النسور: نسبة التعلّم والحزام.' },
    { file: 'developer.html', route: '/developer', desc: 'صفحة المطوّر في منصة أكاديمية النسور.' },
    { file: 'login.html', route: '/login', desc: 'الدخول لمنصة أكاديمية النسور: المطوّر بالإيميل، واللاعب برقم ولي الأمر.' },
    { file: 'app.html', route: '/app', desc: 'تطبيق أكاديمية النسور.' },
];

function documentFor({ file, route, desc }) {
    const page = R.renderPage(route, null, {});
    return '<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n'
        + '<meta charset="utf-8">\n'
        + '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        + '<title>' + page.title + '</title>\n'
        + '<meta name="description" content="' + desc + '">\n'
        + '<meta name="theme-color" content="#0f0c08">\n'
        + '<meta property="og:type" content="website">\n'
        + '<meta property="og:title" content="' + page.title + '">\n'
        + '<meta property="og:description" content="' + desc + '">\n'
        + '<meta property="og:image" content="assets/photos/nusour-hero.jpg">\n'
        + '<link rel="stylesheet" href="assets/app.css">\n'
        + '</head>\n<body>\n'
        + page.body + '\n'
        + '<script src="assets/render.js"></script>\n'
        + '<script src="assets/app.js"></script>\n'
        + '</body>\n</html>\n';
}

for (const spec of PAGES) {
    writeFileSync(path.join(out, spec.file), documentFor(spec), 'utf8');
    console.log('wrote', spec.file);
}

// الأصول
const pub = process.env.NUSOUR_PUBLIC || path.join(here, 'assets');
mkdirSync(path.join(out, 'assets/photos'), { recursive: true });
mkdirSync(path.join(out, 'assets/fonts'), { recursive: true });
function copyAsset(from, to) {
    if (path.resolve(from) === path.resolve(to)) return;
    if (!existsSync(from)) { console.warn('missing asset, skipped:', from); return; }
    copyFileSync(from, to);
}
copyAsset(path.join(pub, 'app.css'), path.join(out, 'assets/app.css'));
copyAsset(path.join(pub, 'photos/nusour-hero.jpg'), path.join(out, 'assets/photos/nusour-hero.jpg'));
for (const font of ['aime-300.woff2', 'aime-400.woff2', 'aime-700.woff2', 'melange-grotesk-400.woff2', 'melange-grotesk-600.woff2']) {
    copyAsset(path.join(pub, 'fonts', font), path.join(out, 'assets/fonts', font));
}
writeFileSync(path.join(out, '.nojekyll'), '', 'utf8');
console.log('assets copied');
