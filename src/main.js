import './style.css';
import sitePagesData from './data/site-pages.json';
import {
  extractGoogleDriveId,
  normalizeImageUrl,
  normalizePageLayout,
  normalizeSafeUrl,
} from './lib/sheetsCms.js';

const defaultHeroSlides = [
  {
    image: '/images/hero-belong.jpg',
    eyebrow: 'A place to belong · 一個可以同行的家',
    title: '在恩典裡，\n一起走得更遠。',
    copy: '歡迎來到傳恩浸信會。我們相信，信仰不只在主日發生，也在每一次相遇、關心與彼此扶持之中。',
  },
  {
    image: '/images/hero-community.jpg',
    eyebrow: 'Grow together · 一起成長',
    title: '從一個問候，\n開始一段新連結。',
    copy: '無論你是第一次來，還是正在尋找一個可以安頓的群體，這裡都有一個位置留給你。',
  },
  {
    image: '/images/hero-worship.jpg',
    eyebrow: 'Worship with us · 與我們敬拜',
    title: '讓心安靜下來，\n聽見盼望。',
    copy: '在敬拜、祈禱與真實的分享裡，我們一起重新得力，也把盼望帶回日常生活。',
  },
];

const ministries = [
  {
    icon: '✦',
    label: '主日崇拜',
    en: 'Sunday worship',
    time: '每週日 上午 10:00',
    text: '一起敬拜、聆聽信息，在新的一週重新對焦。',
    href: '/聚會時間',
  },
  {
    icon: '⌂',
    label: '主日學',
    en: 'Sunday school',
    time: '兒童 · 青少年 · 成人',
    text: '按著不同年齡與需要，在真理裡學習與成長。',
    href: '/事工部門/培訓部',
  },
  {
    icon: '◌',
    label: '團契小組',
    en: 'Fellowship groups',
    time: '六個年齡與生活群組',
    text: '從餐桌、對話到禱告，建立真實而有溫度的關係。',
    href: '/團契小組',
  },
  {
    icon: '↗',
    label: '青少年與兒童',
    en: 'Next generation',
    time: '幼兒至大專 · 週日聚會',
    text: '讓下一代被看見、被聆聽，也有勇氣活出信仰。',
    href: '/事工部門/青少年崇拜部',
  },
  {
    icon: '＋',
    label: '圖書館與靈修',
    en: 'Library & devotion',
    time: '全年讀經計劃 · 屬靈書目',
    text: '以神的話語滋養生命，養成安靜閱讀與靈修的習慣。',
    href: '/圖書館',
  },
  {
    icon: '◎',
    label: '事工與社區關懷',
    en: 'Ministries & care',
    time: '閱覽室 · 講座 · 社區服侍',
    text: '扎根梨木樹邨，在不同季節成為彼此照顧的群體。',
    href: '/事工部門',
  },
];

const defaultNewsItems = [
  {
    tag: '2026\n09–12',
    kicker: 'Sunday school · 主日學',
    title: '第三期主日學\n現正接受報名',
    summary: '9–12 月課程開放報名，歡迎按需要選擇合適的班別，一起在真理裡成長。',
    action: '查看報名資料',
    href: '#resources',
    internal: true,
    featured: true,
  },
  {
    tag: 'WEATHER\n01',
    kicker: 'Gathering arrangements · 聚會安排',
    title: '暴風雨下的聚會安排',
    summary: '八號或以上颱風或黑色暴雨訊號下，聚會安排以安全為首要考量。',
    action: '閱讀安排',
    href: '#weather-note',
    internal: true,
    featured: false,
  },
];

const defaultResources = [
  {
    type: 'PDF · 活動資訊',
    title: '如何幫助子女面對學習上的困難 2026 海報',
    en: 'Helping children face learning challenges',
    href: 'https://drive.google.com/uc?id=1dYiPxeByfMGDHRRijXBZUzFzAks-lq5s&export=download',
    action: '下載海報',
  },
  {
    type: 'PDF · 第三期 9–12 月',
    title: '2026 年主日學第三期報名表',
    en: 'Sunday school registration form',
    href: 'https://drive.google.com/uc?id=19HaphZIh3nvhjYMh399VIv67J00-685y&export=download',
    action: '下載報名表',
  },
  {
    type: 'INFO · 介紹及報名',
    title: '主日學單張簡介及報名表',
    en: 'Programme overview and registration',
    href: 'https://drive.google.com/file/d/1VXzC5Lmen_kP5KLAGAVLi1y3Mnpm8vtu/view?usp=sharing',
    action: '查看資料',
  },
  {
    type: 'AUDIO · 影音資源',
    title: '講道錄音檔案（2025–2026）',
    en: 'Sermon recordings archive',
    href: '/講道錄音',
    action: '收聽講道',
    internal: true,
  },
];

const cmsState = {
  loaded: false,
  configured: false,
  source: 'defaults',
  updatedAt: null,
  settings: {},
  news: [],
  resources: [],
  pages: [],
  pagesByPath: new Map(),
};

let memberAuthState = null; // null = unknown, true = authenticated, false = unauthenticated
let routeRenderId = 0;

function getSetting(key, fallback = '') {
  const val = cmsState.settings?.[key];
  return val !== undefined && String(val).trim() !== '' ? String(val).trim() : fallback;
}

function getHeroSlides() {
  return defaultHeroSlides.map((slide, i) => {
    const n = i + 1;
    return {
      image: slide.image,
      eyebrow: getSetting(`hero${n}_eyebrow`, slide.eyebrow),
      title: getSetting(`hero${n}_title`, slide.title),
      copy: getSetting(`hero${n}_copy`, slide.copy),
    };
  });
}

function getNewsItems() {
  return cmsState.news.length > 0 ? cmsState.news : defaultNewsItems;
}

function getResourcesList() {
  return cmsState.resources.length > 0 ? cmsState.resources : defaultResources;
}

const sitePages = {
  news: '/最新消息',
  about: '/關於傳恩家',
  schedule: '/聚會時間',
  groups: '/團契小組',
  ministries: '/事工部門',
  children: '/事工部門/兒童部',
  youth: '/事工部門/青少年崇拜部',
  library: '/圖書館',
  sermons: '/講道錄音',
  sermonArchivePage: '/講道錄音檔案',
  sermonArchive: 'https://sites.google.com/view/gracetoallchurch/%E8%AC%9B%E9%81%93%E9%8C%84%E9%9F%B3%E6%AA%94%E6%A1%88',
  login: '/登入',
  contact: '/聯絡本會',
  contentManager: '/網站內容管理',
  contentManagerLogin: '/網站內容管理/登入',
};

const fellowshipGroups = [
  {
    path: '/團契小組/婦女天地',
    title: '婦女天地',
    en: 'Women’s fellowship',
    audience: '婦女',
    schedule: '週二 · 上午十時正至十一時半',
    welcome: '歡迎婦女出席聚會',
    image: '/images/group-women.jpg',
    imageNote: '主題氛圍圖・非本會活動照',
    sourceUrl: 'https://www.gracetoallchurch.org/團契小組/婦女天地',
  },
  {
    path: '/團契小組/長者天地',
    title: '長者天地',
    en: 'Seniors’ fellowship',
    audience: '長者',
    schedule: '週四 · 上午十時正至十一時半',
    welcome: '歡迎長者出席聚會',
    image: '/images/group-seniors.jpg',
    imageNote: '主題氛圍圖・非本會活動照',
    sourceUrl: 'https://www.gracetoallchurch.org/團契小組/長者天地',
  },
  {
    path: '/團契小組/弟兄小組',
    title: '弟兄小組',
    en: 'Men’s fellowship',
    audience: '弟兄',
    schedule: '每月一次 · 日期請向牧者查詢',
    welcome: '歡迎各弟兄參加',
    image: '/images/group-men.jpg',
    imageNote: '主題氛圍圖・非本會活動照',
    sourceUrl: 'https://www.gracetoallchurch.org/團契小組/弟兄小組',
  },
  {
    path: '/團契小組/約書亞團',
    legacyPath: '/團契小組/約書亞團職青',
    title: '約書亞團（職青）',
    en: 'Joshua fellowship · Young adults',
    audience: '職青及任何人士',
    schedule: '週六 · 晚上六時半至八時半',
    welcome: '歡迎任何人士參加',
    image: '/images/group-joshua.jpg',
    imageNote: '主題氛圍圖・非本會活動照',
    sourceUrl: 'https://www.gracetoallchurch.org/團契小組/約書亞團職青',
  },
  {
    path: '/團契小組/夫婦小組',
    title: '夫婦小組',
    en: 'Couples’ fellowship',
    audience: '夫婦',
    schedule: '逢週六晚上 · 每月一次',
    welcome: '歡迎夫婦參加',
    image: '/group-images/夫婦小組.jpg',
    imageNote: '來源網站公開相片',
    sourceUrl: 'https://www.gracetoallchurch.org/團契小組/夫婦小組',
  },
  {
    path: '/團契小組/SUN天地小組',
    legacyPath: '/團契小組/sun天地小組成人',
    title: 'SUN天地小組（成人）',
    en: 'SUN fellowship · Adults',
    audience: '成人及任何人士',
    schedule: '星期日 · 上午十一時四十五分至一時十五分（每月一次）',
    welcome: '歡迎任何人士參加',
    image: '/images/group-sun.jpg',
    imageNote: '主題氛圍圖・非本會活動照',
    sourceUrl: 'https://www.gracetoallchurch.org/團契小組/sun天地小組成人',
  },
];

const fellowshipByPath = new Map(
  fellowshipGroups.flatMap((group) => [
    [group.path, group],
    ...(group.legacyPath ? [[group.legacyPath, group]] : []),
  ]),
);

const routeTitles = {
  '/': '傳恩浸信會 · Grace to All Church',
  '/最新消息': '最新消息',
  '/關於傳恩家': '關於傳恩家',
  '/關於傳恩家/本會歷史': '本會歷史',
  '/關於傳恩家/本會教義': '本會教義',
  '/關於傳恩家/今年事工計劃': '今年事工計劃',
  '/關於傳恩家/今年行事曆': '今年行事曆',
  '/關於傳恩家/本會教牧同工': '本會教牧同工',
  '/聚會時間': '聚會時間',
  '/團契小組': '團契小組',
  '/團契小組/婦女天地': '婦女天地',
  '/團契小組/長者天地': '長者天地',
  '/團契小組/弟兄小組': '弟兄小組',
  '/團契小組/約書亞團': '約書亞團（職青）',
  '/團契小組/約書亞團職青': '約書亞團（職青）',
  '/團契小組/夫婦小組': '夫婦小組',
  '/團契小組/SUN天地小組': 'SUN天地小組（成人）',
  '/團契小組/sun天地小組成人': 'SUN天地小組（成人）',
  '/事工部門': '事工部門',
  '/事工部門/執事會': '執事會',
  '/事工部門/培訓部': '培訓部',
  '/事工部門/培訓部/部員名單': '培訓部部員名單',
  '/事工部門/培訓部/全年讀經靈修計劃': '全年讀經靈修計劃',
  '/事工部門/培訓部/全年讀經靈修計劃/2020讀經靈修進度表電子版': '讀經靈修進度表電子版',
  '/事工部門/傳道部': '傳道部',
  '/事工部門/會堂部': '會堂部',
  '/事工部門/青少年崇拜部': '青少年崇拜部',
  '/事工部門/兒童部': '兒童部',
  '/事工部門/中心管理委員會cmc': '中心管理委員會（CMC）',
  '/事工部門/中心管理委員會cmc/專題講座': '專題講座',
  '/事工部門/中心管理委員會cmc/梨木樹浸信會閱覽室': '梨木樹浸信會閱覽室',
  '/事工部門/中心管理委員會cmc/summersuper暑期班': 'SummerSuper 暑期班',
  '/圖書館': '圖書館',
  '/圖書館/借閱章則': '借閱章則',
  '/圖書館/書目表': '書目表',
  '/講道錄音': '講道錄音',
  '/講道錄音檔案': '講道錄音檔案',
  '/聯絡本會': '聯絡本會',
  '/登入': '會員登入',
  '/網站內容管理': '網站內容管理',
  '/網站內容管理/登入': '管理員登入',
};

const contentOverrideStorageKey = 'graceall_content_overrides';
const adminSessionStorageKey = 'graceall_admin_session';

let cachedPages = null;
let cachedRecordings = null;
let activeSlideTimer = null;

function clearActiveTimers() {
  if (activeSlideTimer) {
    window.clearInterval(activeSlideTimer);
    activeSlideTimer = null;
  }
}

function canonicalContentPath(path) {
  return fellowshipByPath.get(path)?.path || path;
}

function readContentOverrides() {
  try {
    return JSON.parse(localStorage.getItem(contentOverrideStorageKey) || '{}');
  } catch {
    return {};
  }
}

function writeContentOverrides(overrides) {
  localStorage.setItem(contentOverrideStorageKey, JSON.stringify(overrides));
}

function readAdminSession() {
  try {
    return JSON.parse(sessionStorage.getItem(adminSessionStorageKey) || 'null');
  } catch {
    return null;
  }
}

function getGroupImage(group) {
  return readContentOverrides()[canonicalContentPath(group.path)]?.image || group.image;
}

function getDynamicCmsPages() {
  if (!Array.isArray(cmsState.pages) || !cmsState.pages.length) return [];
  const reserved = new Set([
    '/',
    normalizePath(sitePages.sermonArchivePage),
    normalizePath(sitePages.contentManager),
    normalizePath(sitePages.contentManagerLogin),
  ]);
  const staticPaths = new Set();
  for (const p of sitePagesData) {
    if (p?.path) staticPaths.add(normalizePath(p.path));
  }
  for (const g of fellowshipGroups) {
    if (g?.path) staticPaths.add(normalizePath(g.path));
    if (g?.legacyPath) staticPaths.add(normalizePath(g.legacyPath));
  }

  const seen = new Set();
  const dynamicPages = [];
  for (const p of cmsState.pages) {
    if (!p?.path) continue;
    const norm = normalizePath(p.path);
    if (reserved.has(norm) || staticPaths.has(norm) || seen.has(norm)) continue;
    seen.add(norm);
    const fallbackTitle = norm.split('/').filter(Boolean).pop() || '教會資訊';
    dynamicPages.push({
      path: norm,
      title: p.title || fallbackTitle,
      category: p.category || '教會資訊 · Church',
      layout: p.layout || 'article',
      content: Array.isArray(p.content) ? p.content : [],
      images: Array.isArray(p.images) ? p.images : [],
      ctaLabel: p.ctaLabel || '',
      ctaUrl: p.ctaUrl || '',
      navSlot: p.navSlot || 'none',
      documents: Array.isArray(p.documents) ? p.documents : [],
      links: [],
      isDynamic: true,
      hasOverride: true,
    });
  }
  return dynamicPages;
}

function mergeLivePage(page) {
  if (!page || !cmsState.pagesByPath.size) return page;
  const canonical = canonicalContentPath(page.path);
  const live = cmsState.pagesByPath.get(canonical) || cmsState.pagesByPath.get(normalizePath(page.path));
  if (!live) return page;

  const origContent = (page.content || []).join('\n');
  const liveContent = (live.content || []).join('\n');
  const hasContentDiff = Boolean(live.content?.length && liveContent !== origContent);
  const hasTitleDiff = Boolean(live.title && live.title !== pageDisplayTitle(page) && live.title !== page.title);

  return {
    ...page,
    title: live.title || page.title,
    category: live.category || page.category,
    layout: live.layout || page.layout || '',
    content: live.content?.length ? live.content : page.content,
    images: live.images?.length ? live.images : (page.images || []),
    ctaLabel: live.ctaLabel || page.ctaLabel || '',
    ctaUrl: live.ctaUrl || page.ctaUrl || '',
    navSlot: live.navSlot && live.navSlot !== 'none' ? live.navSlot : (page.navSlot || 'none'),
    documents: live.documents?.length ? live.documents : page.documents,
    hasOverride: Boolean(
      page.hasOverride ||
        hasContentDiff ||
        hasTitleDiff ||
        live.layout ||
        live.images?.length ||
        (live.ctaLabel && live.ctaUrl),
    ),
  };
}

function applyStoredPageOverrides(page) {
  const withLive = mergeLivePage(page);
  const override = readContentOverrides()[canonicalContentPath(withLive.path)];
  if (!override) return withLive;
  return {
    ...withLive,
    title: override.title || withLive.title,
    content: override.content || withLive.content,
    hasOverride: true,
  };
}

function formatHeadlineLines(text = '') {
  const parts = String(text).split(/\r?\n/);
  if (parts.length <= 1) return escapeHtml(text);
  return `${escapeHtml(parts[0])}<br /><em>${parts.slice(1).map(escapeHtml).join('<br />')}</em>`;
}

function icon(name, size = 18) {
  const paths = {
    arrow: `<path d="M5 12h13M13 6l6 6-6 6"/>`,
    menu: `<path d="M4 7h16M4 12h16M4 17h16"/>`,
    close: `<path d="M6 6l12 12M18 6 6 18"/>`,
    sun: `<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"/>`,
    play: `<polygon points="6 4 20 12 6 20 6 4"/>`,
    external: `<path d="M14 5h5v5M10 14 19 5M19 14v5H5V5h5"/>`,
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.arrow}</svg>`;
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  }[char]));
}

function localHref(path) {
  return encodeURI(path || '/');
}

function normalizePath(pathname) {
  let path = pathname || '/';
  try {
    path = decodeURIComponent(path);
  } catch {
    // keep raw path if decoding fails
  }
  path = path.replace(/\/+$/, '') || '/';
  return path === '/home' ? '/' : path;
}

function pageDisplayTitle(page) {
  const canonical = canonicalContentPath(page.path);
  const live = cmsState.pagesByPath.get(canonical) || cmsState.pagesByPath.get(normalizePath(page.path));
  if (live?.title) return live.title;
  return routeTitles[page.path] || page.title || '傳恩浸信會';
}

function setDocumentTitle(pageTitle) {
  document.title =
    pageTitle && pageTitle !== '傳恩浸信會 · Grace to All Church'
      ? `${pageTitle} · 傳恩浸信會 Grace to All Church`
      : '傳恩浸信會 · Grace to All Church';
}

function renderSiteHeader(currentPath, isSubpage = false) {
  const isActive = (prefix) =>
    currentPath === prefix || currentPath.startsWith(`${prefix}/`) ? 'is-current' : '';
  const announcementText = getSetting(
    'announcement_text',
    '2026 年主日學第三期（9–12 月）現正接受報名',
  );
  const announcementHref = getSetting('announcement_href', sitePages.news);
  const announcementAction = getSetting('announcement_action', '查看資料');
  const isExternalAnn = /^https?:\/\//i.test(announcementHref);

  const builtInHeaderPaths = new Set([
    '/',
    normalizePath(sitePages.about),
    normalizePath(sitePages.schedule),
    normalizePath(sitePages.ministries),
    normalizePath(sitePages.groups),
    normalizePath(sitePages.news),
    normalizePath(sitePages.sermons),
    normalizePath(sitePages.sermonArchivePage),
    normalizePath(sitePages.contact),
    normalizePath(sitePages.contentManager),
    normalizePath(sitePages.contentManagerLogin),
  ]);
  const seenHeader = new Set();
  const customHeaderLinks = (Array.isArray(cmsState.pages) ? cmsState.pages : [])
    .filter((p) => {
      if (!p?.path || (p.navSlot !== 'header' && p.navSlot !== 'both')) return false;
      const norm = normalizePath(p.path);
      if (builtInHeaderPaths.has(norm) || seenHeader.has(norm)) return false;
      seenHeader.add(norm);
      return true;
    })
    .slice(0, 4)
    .map((p) => {
      const norm = normalizePath(p.path);
      const label = p.title || norm.split('/').filter(Boolean).pop() || '頁面';
      return `<a class="${isActive(norm)}" href="${localHref(norm)}">${escapeHtml(label)} <span>More</span></a>`;
    })
    .join('');

  return `
    <div class="announcement-bar">
      <div class="container announcement-inner">
        <span class="announcement-dot"></span>
        <span>最新消息 · News</span>
        <span class="announcement-text">${escapeHtml(announcementText)}</span>
        <a href="${isExternalAnn ? escapeHtml(announcementHref) : localHref(announcementHref)}" ${isExternalAnn ? 'target="_blank" rel="noreferrer"' : ''}>${escapeHtml(announcementAction)} ${icon('arrow', 14)}</a>
      </div>
    </div>
    <header class="site-header ${isSubpage ? 'subpage-header' : ''}">
      <div class="container nav-wrap">
        <a class="brand" href="/" aria-label="傳恩浸信會首頁">
          <span class="brand-mark" aria-hidden="true"><span></span><span></span><span></span></span>
          <span class="brand-copy"><strong>傳恩浸信會</strong><em>GRACE TO ALL CHURCH</em></span>
        </a>
        <button class="menu-toggle" id="nav-menu-toggle" type="button" aria-expanded="false" aria-controls="main-nav" aria-label="開啟選單">${icon('menu', 23)}</button>
        <nav id="main-nav" class="main-nav" aria-label="主要選單">
          <a class="${isActive(sitePages.about)}" href="${localHref(sitePages.about)}">關於我們 <span>About</span></a>
          <a class="${isActive(sitePages.schedule) || isActive(sitePages.ministries) || isActive(sitePages.groups) ? 'is-current' : ''}" href="${localHref(sitePages.ministries)}">聚會與事工 <span>Gather</span></a>
          <a class="${isActive(sitePages.news)}" href="${localHref(sitePages.news)}">最新消息 <span>News</span></a>
          <a class="${isActive(sitePages.sermons) || isActive(sitePages.sermonArchivePage) ? 'is-current' : ''}" href="${localHref(sitePages.sermons)}">講道錄音 <span>Sermons</span></a>
          <a href="${isSubpage ? '/#resources' : '#resources'}">資源下載 <span>Resources</span></a>
          ${customHeaderLinks}
          <a class="nav-cta ${isActive(sitePages.contact)}" href="${localHref(sitePages.contact)}">聯絡教會 ${icon('arrow', 15)}</a>
        </nav>
      </div>
    </header>
  `;
}

function renderSiteFooter(subtitle = getSetting('footer_tagline', '在恩典裡相遇，在生活中同行。')) {
  const builtInFooterPaths = new Set([
    '/',
    normalizePath(sitePages.schedule),
    normalizePath(sitePages.groups),
    normalizePath(sitePages.youth),
    normalizePath(sitePages.children),
    normalizePath(sitePages.library),
    normalizePath(sitePages.sermons),
    normalizePath(sitePages.sermonArchivePage),
    normalizePath(sitePages.login),
    normalizePath(sitePages.contentManager),
    normalizePath(sitePages.contentManagerLogin),
  ]);
  const seenFooter = new Set();
  const customFooterLinks = (Array.isArray(cmsState.pages) ? cmsState.pages : [])
    .filter((p) => {
      if (!p?.path || (p.navSlot !== 'footer' && p.navSlot !== 'both')) return false;
      const norm = normalizePath(p.path);
      if (builtInFooterPaths.has(norm) || seenFooter.has(norm)) return false;
      seenFooter.add(norm);
      return true;
    })
    .map((p) => {
      const norm = normalizePath(p.path);
      const label = p.title || norm.split('/').filter(Boolean).pop() || '頁面';
      return `<a href="${localHref(norm)}">${escapeHtml(label)}</a>`;
    })
    .join('');

  return `
    <footer class="site-footer">
      <div class="container footer-inner">
        <a class="footer-brand" href="/" aria-label="返回首頁">
          <span class="brand-mark" aria-hidden="true"><span></span><span></span><span></span></span>
          <div><strong>傳恩浸信會</strong><small>GRACE TO ALL CHURCH</small></div>
        </a>
        <p>${escapeHtml(subtitle)}</p>
        <nav class="footer-links" aria-label="網站頁面">
          <a href="${localHref(sitePages.schedule)}">聚會時間</a>
          <a href="${localHref(sitePages.groups)}">團契小組</a>
          <a href="${localHref(sitePages.youth)}">青少年</a>
          <a href="${localHref(sitePages.children)}">兒童部</a>
          <a href="${localHref(sitePages.library)}">圖書館</a>
          <a href="${localHref(sitePages.sermons)}">講道錄音</a>
          ${customFooterLinks}
          <a href="${localHref(sitePages.login)}">會員登入</a>
          <a href="${localHref(sitePages.contentManagerLogin)}">內容管理</a>
        </nav>
        <span class="footer-copy">© 2026 Grace to All Church</span>
      </div>
    </footer>
  `;
}

function renderMinistries() {
  return ministries
    .map(
      (item) => `
    <a class="ministry-card" href="${localHref(item.href)}" aria-label="查看${item.label}詳情">
      <div class="ministry-icon" aria-hidden="true">${item.icon}</div>
      <div>
        <p class="card-kicker">${item.en}</p>
        <h3>${item.label}</h3>
        <p class="ministry-time">${item.time}</p>
        <p class="card-copy">${item.text}</p>
        <p class="ministry-link">查看詳情 ${icon('arrow', 14)}</p>
      </div>
    </a>
  `,
    )
    .join('');
}

function renderResources() {
  return getResourcesList()
    .map(
      (item, index) => `
    <a class="resource-card" href="${item.internal ? localHref(item.href) : escapeHtml(item.href)}" ${item.internal ? '' : 'target="_blank" rel="noreferrer"'} aria-label="${escapeHtml(item.action)}：${escapeHtml(item.title)}">
      <div class="resource-index">0${index + 1}</div>
      <div class="resource-body">
        <p class="card-kicker">${escapeHtml(item.type)}</p>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.en)}</p>
      </div>
      <span class="resource-action">${escapeHtml(item.action)} ${icon('arrow', 16)}</span>
    </a>
  `,
    )
    .join('');
}

function renderNewsCards() {
  const items = getNewsItems();
  return items
    .map((item, idx) => {
      const tagParts = String(item.tag || '').split(/\r?\n|\\n/);
      const primaryTag = tagParts[0] || String(idx + 1).padStart(2, '0');
      const secondaryTag = tagParts[1] || '';
      const isFeatured = idx === 0 || item.featured;
      const isExternal = !item.internal && /^https?:\/\//i.test(item.href || '');
      return `
      <article class="news-card ${isFeatured ? 'news-card-featured' : ''}">
        <div class="news-date ${isFeatured ? '' : 'news-date-small'}">
          ${isFeatured ? `<strong>${escapeHtml(primaryTag)}</strong><span>${escapeHtml(secondaryTag)}</span>` : `<span>${escapeHtml(primaryTag)}</span><strong>${escapeHtml(secondaryTag || String(idx + 1).padStart(2, '0'))}</strong>`}
        </div>
        <div class="news-card-content">
          <p class="card-kicker">${escapeHtml(item.kicker)}</p>
          <h3>${escapeHtml(item.title).replace(/\\n|\r?\n/g, '<br />')}</h3>
          <p>${escapeHtml(item.summary)}</p>
          <a href="${isExternal ? escapeHtml(item.href) : localHref(item.href)}" ${isExternal ? 'target="_blank" rel="noreferrer"' : ''}>${escapeHtml(item.action || '查看資料')} ${icon('arrow', 15)}</a>
        </div>
      </article>
    `;
    })
    .join('');
}

function renderHome() {
  clearActiveTimers();
  setDocumentTitle();
  const slides = getHeroSlides();
  const aboutEyebrow = getSetting('about_eyebrow', '我們相信，教會是可以回來的地方');
  const aboutHeading = getSetting('about_heading', '一群願意彼此\n留在一起的人。');
  const aboutLead = getSetting(
    'about_lead',
    '傳恩浸信會創立於 2004 年，扎根香港梨木樹邨。我們是一個一起敬拜、學習與生活的信仰群體，歡迎不同年齡、背景與人生階段的朋友，在恩典裡找到同行者。',
  );
  const aboutQuote = getSetting(
    'about_quote',
    '我們不追求把每個人變成一樣，而是一起學習如何在愛裡成為更真實的自己。',
  );
  const worshipSummary = getSetting('about_worship_summary', '每週日上午 10:00');
  const worshipDetail = getSetting('about_worship_detail', '成人・兒童・青少年（隔週）崇拜');
  const locationSummary = getSetting('about_location_summary', '梨木樹邨第一座地下');
  const locationDetail = getSetting('about_location_detail', '102–106 號單位 · 電話 2420 6636');
  const weatherTitle = getSetting('weather_title', '惡劣天氣下，\n請先照顧自己。');
  const weatherCopy = getSetting(
    'weather_copy',
    '當八號或以上颱風或黑色暴雨訊號在聚會前兩小時發出或預告將會發出，所有聚會將會取消。聚會期間若突然發出相關訊號，教會仍繼續開放，直至與會者安全離開。',
  );
  const contactAddress = getSetting('contact_address', '梨木樹邨第一座地下 102–106 號');
  const contactPhone = getSetting('contact_phone', '2420 6636（教會）／ 2420 6102（教牧）');
  const contactEmail = getSetting('contact_email', 'grace@gracetoallchurch.org');

  document.querySelector('#root').innerHTML = `
    <div class="site-shell">
      ${renderSiteHeader('/', false)}

      <main id="top">
        <section class="hero" aria-label="教會歡迎區域">
          <div class="hero-slides">
            ${slides
              .map(
                (slide, index) =>
                  `<div class="hero-slide ${index === 0 ? 'is-active' : ''}" data-slide="${index}" style="background-image: linear-gradient(90deg, rgba(17,44,61,.92) 0%, rgba(17,44,61,.68) 42%, rgba(17,44,61,.16) 82%), url('${slide.image}')" aria-hidden="${index !== 0}"></div>`,
              )
              .join('')}
          </div>
          <div class="container hero-content">
            <div class="hero-copy">
              <p class="eyebrow"><span></span><span id="hero-eyebrow">${escapeHtml(slides[0].eyebrow)}</span></p>
              <h1 id="hero-title">${escapeHtml(slides[0].title).replace(/\\n|\r?\n/g, '<br />')}</h1>
              <p id="hero-copy">${escapeHtml(slides[0].copy)}</p>
              <div class="hero-actions">
                <a class="button button-primary" id="hero-cta-gather" href="${localHref(sitePages.schedule)}">查看聚會時間 ${icon('arrow', 17)}</a>
                <a class="button button-ghost" id="hero-cta-visit" href="${localHref(sitePages.contact)}">第一次來？</a>
              </div>
            </div>
            <div class="hero-footer">
              <div class="hero-scroll"><span class="scroll-line"></span><span>向下探索<br /><small>Scroll to explore</small></span></div>
              <div class="hero-controls" aria-label="切換首頁圖片">
                <button class="hero-control" id="prev-slide" type="button" aria-label="上一張圖片">←</button>
                <div class="slide-dots">${slides
                  .map(
                    (_, index) =>
                      `<button class="slide-dot ${index === 0 ? 'is-active' : ''}" type="button" aria-label="第 ${index + 1} 張圖片" data-go-to="${index}"></button>`,
                  )
                  .join('')}</div>
                <button class="hero-control" id="next-slide" type="button" aria-label="下一張圖片">→</button>
              </div>
            </div>
          </div>
        </section>

        <section class="intro-section section-pad" id="about">
          <div class="container intro-grid">
            <div class="section-label"><span>01</span><span>About us</span></div>
            <div class="intro-main">
              <p class="eyebrow eyebrow-dark"><span></span>${escapeHtml(aboutEyebrow)}</p>
              <h2>${formatHeadlineLines(aboutHeading)}</h2>
              <p class="intro-lead">${escapeHtml(aboutLead)}</p>
              <div class="intro-meta">
                <div><strong>${escapeHtml(worshipSummary)}</strong>${escapeHtml(worshipDetail)}</div>
                <div><strong>${escapeHtml(locationSummary)}</strong>${escapeHtml(locationDetail)}</div>
              </div>
              <a class="text-link" href="${localHref(sitePages.about)}">多了解傳恩家 <span>${icon('arrow', 17)}</span></a>
            </div>
            <div class="intro-aside">
              <div class="quote-mark">“</div>
              <p>${escapeHtml(aboutQuote)}</p>
              <div class="aside-rule"></div>
              <span>Grace to All · 傳恩</span>
            </div>
          </div>
        </section>

        <section class="ministries-section section-pad" id="ministries">
          <div class="container">
            <div class="section-heading-row">
              <div>
                <p class="eyebrow eyebrow-dark"><span></span>Find your place · 找到你的位置</p>
                <h2>一起聚集，<em>一起成長。</em></h2>
              </div>
              <p class="section-intro">無論你想安靜敬拜、認識信仰，還是找一群可以同行的人，都可以從這裡開始。</p>
            </div>
            <div class="ministry-grid">${renderMinistries()}</div>
          </div>
        </section>

        <section class="news-section section-pad" id="news">
          <div class="container news-grid">
            <div class="news-heading">
              <div class="section-label section-label-light"><span>02</span><span>Latest news</span></div>
              <p class="eyebrow"><span></span>Stay connected · 保持聯繫</p>
              <h2>此刻，<br /><em>教會正在發生。</em></h2>
              <p>這裡整理最新聚會、課程與天氣安排，讓你不錯過重要消息。</p>
              <a class="button button-light" href="${localHref(sitePages.news)}">瀏覽最新消息 ${icon('arrow', 17)}</a>
            </div>
            <div class="news-list">${renderNewsCards()}</div>
          </div>
        </section>

        <section class="resources-section section-pad" id="resources">
          <div class="container">
            <div class="section-heading-row resources-heading-row">
              <div>
                <p class="eyebrow eyebrow-dark"><span></span>Resources · 資源下載</p>
                <h2>把需要的資料，<br /><em>帶回家。</em></h2>
              </div>
              <p class="section-intro">最新海報、報名表、課程資料與講道錄音集中在這裡。點擊卡片即可開啟或下載。</p>
            </div>
            <div class="resource-grid">${renderResources()}</div>
          </div>
        </section>

        <section class="weather-section" id="weather-note">
          <div class="container weather-inner">
            <div class="weather-icon">${icon('sun', 32)}</div>
            <div><p class="card-kicker">Safety first · 安全為先</p><h2>${formatHeadlineLines(weatherTitle).replace('<br />', '')}</h2></div>
            <p class="weather-copy">${escapeHtml(weatherCopy)}</p>
          </div>
        </section>

        <section class="contact-section section-pad" id="contact">
          <div class="container contact-grid">
            <div>
              <p class="eyebrow eyebrow-dark"><span></span>Come as you are · 歡迎你</p>
              <h2>想了解更多？<br /><em>我們很樂意聽見你的聲音。</em></h2>
            </div>
            <div class="contact-card">
              <div class="contact-card-top"><span class="contact-mark"><span></span><span></span><span></span></span><span>Grace to All Church</span></div>
              <p>如果你想知道聚會時間、交通路線或任何教會資訊，歡迎直接與我們聯絡。</p>
              <div class="contact-quick-list">
                <div><span>Address</span>${escapeHtml(contactAddress)}</div>
                <div><span>Phone</span>${escapeHtml(contactPhone)}</div>
                <div><span>Email</span>${escapeHtml(contactEmail)}</div>
              </div>
              <a class="contact-link" href="${localHref(sitePages.contact)}">查看交通路線與聯絡方式 ${icon('arrow', 16)}</a>
              <p class="contact-note">請以教會最新公告為準 · Please check the latest announcements for updates.</p>
            </div>
          </div>
        </section>
      </main>

      ${renderSiteFooter()}
    </div>
  `;

  initHero(slides);
  initNav();
}

function initHero(heroSlides = getHeroSlides()) {
  const slides = [...document.querySelectorAll('.hero-slide')];
  const dots = [...document.querySelectorAll('.slide-dot')];
  const eyebrow = document.querySelector('#hero-eyebrow');
  const title = document.querySelector('#hero-title');
  const copy = document.querySelector('#hero-copy');
  if (!slides.length) return;
  let current = 0;

  function showSlide(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === current;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
    });
    dots.forEach((dot, i) => dot.classList.toggle('is-active', i === current));
    if (eyebrow) eyebrow.textContent = heroSlides[current].eyebrow;
    if (title) title.innerHTML = escapeHtml(heroSlides[current].title).replace(/\\n|\r?\n/g, '<br />');
    if (copy) copy.textContent = heroSlides[current].copy;
  }

  function startAutoPlay() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    clearActiveTimers();
    activeSlideTimer = window.setInterval(() => showSlide(current + 1), 7000);
  }

  document.querySelector('#prev-slide')?.addEventListener('click', () => {
    showSlide(current - 1);
    startAutoPlay();
  });
  document.querySelector('#next-slide')?.addEventListener('click', () => {
    showSlide(current + 1);
    startAutoPlay();
  });
  dots.forEach((dot) =>
    dot.addEventListener('click', () => {
      showSlide(Number(dot.dataset.goTo));
      startAutoPlay();
    }),
  );
  startAutoPlay();
}

function initNav() {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#main-nav');
  if (!toggle || !nav) return;
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    toggle.setAttribute('aria-label', open ? '開啟選單' : '關閉選單');
    toggle.innerHTML = icon(open ? 'menu' : 'close', 23);
    nav.classList.toggle('is-open', !open);
  });
  nav.querySelectorAll('a').forEach((link) =>
    link.addEventListener('click', () => {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', '開啟選單');
      toggle.innerHTML = icon('menu', 23);
      nav.classList.remove('is-open');
    }),
  );
}

/* ---------- Rich Specialized Subpage Sections ---------- */

function renderAboutOverview() {
  const cards = [
    { path: '/關於傳恩家/本會歷史', en: 'History', title: '本會歷史', desc: '從 1972 年葵盛起步，至 2004 年分植創立傳恩浸信會的恩典足跡。' },
    { path: '/關於傳恩家/本會教義', en: 'Statement of faith', title: '本會教義', desc: '本會總綱及十二條基本信條，扎根新舊約聖經的信仰根基。' },
    { path: '/關於傳恩家/本會教牧同工', en: 'Pastoral team', title: '本會教牧同工', desc: '認識教會堂主任、傳道同工及幹事團隊與聯絡方式。' },
    { path: '/關於傳恩家/今年行事曆', en: 'Church calendar', title: '今年行事曆', desc: '下載本年度教會重點聚會與行事曆資料。' },
    { path: '/關於傳恩家/今年事工計劃', en: 'Ministry plan', title: '今年事工計劃', desc: '了解本年度教會發展方向與各部門配合安排。' },
  ];
  return `
    <p class="page-lead">認識傳恩浸信會的歷史根源、信仰宣言與牧養團隊，一起走進這個扎根梨木樹邨的信仰之家。</p>
    <div class="church-emblem-card">
      <img src="/images/church-emblem.jpg" alt="傳恩浸信會教會標誌" width="84" height="92" />
      <div>
        <p class="card-kicker" style="margin-bottom:6px">Church emblem · 本會標誌</p>
        <h3>GRACE-TO-ALL BAPTIST CHURCH LIMITED 傳恩浸信會</h3>
        <p>以傳揚福音，領人歸主，使萬民作主耶穌的門徒，完成耶穌基督託付之使命為宗旨。</p>
      </div>
    </div>
    <div class="directory-grid">
      ${cards
        .map(
          (item, i) => `
        <a class="directory-card" href="${localHref(item.path)}">
          <div class="directory-card-top">
            <span class="card-kicker" style="margin:0">${item.en}</span>
            <span class="directory-card-num">${String(i + 1).padStart(2, '0')}</span>
          </div>
          <h3>${item.title}</h3>
          <p>${item.desc}</p>
          <strong>進入頁面 ${icon('arrow', 14)}</strong>
        </a>
      `,
        )
        .join('')}
    </div>
  `;
}

function renderHistoryTimeline() {
  const milestones = [
    {
      year: '1972',
      title: '葵盛青少年中心福音起步',
      text: '懷著廣傳耶穌基督福音的大使命，萬國宣道浸信會差會西教士嘉威廉牧師於 1972 年在葵盛村開辦青少年中心發展福音事工。',
    },
    {
      year: '1975',
      title: '創立葵盛浸信會',
      text: '於 1975 年創立葵盛浸信會，與楊步雲牧師並肩發展福音事工，建立穩固的堂會基礎。',
    },
    {
      year: '1978–1996',
      title: '分植葵興、梨木樹與眾安堂會',
      text: '神恩浩瀚，葵盛浸信會於 1978 年分植葵興浸信會；1987 年遷往梨木樹改名為梨木樹浸信會；1996 年遷往荃灣改名為眾安浸信會。',
    },
    {
      year: '2004',
      title: '分植創立傳恩浸信會',
      text: '2004 年分植創立傳恩浸信會，重回到梨木樹邨服侍社區。經歷風雨起落，不變的是神豐盛的恩典與弟兄姊妹敬神愛人、關懷佈道的心志。',
    },
  ];
  return `
    <div class="timeline-list">
      ${milestones
        .map(
          (m) => `
        <div class="timeline-item">
          <div class="timeline-year">${m.year}</div>
          <div class="timeline-body">
            <h3>${m.title}</h3>
            <p>${m.text}</p>
          </div>
        </div>
      `,
        )
        .join('')}
    </div>
  `;
}

function renderStaffDirectory() {
  const staff = [
    { role: 'Senior Pastor · 堂主任', name: '梁國強傳道', phone: '2420 6102', email: 'sleungkk@gracetoallchurch.org' },
    { role: 'Pastor · 傳道', name: '孫桂蓮傳道', phone: '2420 6102', email: 'stella@gracetoallchurch.org' },
    { role: 'Honorary Pastor · 義務傳道', name: '陳維忠傳道', phone: '2420 6102', email: '' },
    { role: 'Church Officer · 幹事（部份時間）', name: '葉惠珍姊妹', phone: '2420 6636', email: 'polly@gracetoallchurch.org' },
    { role: 'Church Officer · 幹事（部份時間）', name: '余韻雯姊妹', phone: '2420 6636', email: '' },
  ];
  return `
    <p class="page-lead">教牧同工與幹事團隊樂意與你同行、禱告及解答聚會查詢。</p>
    <div class="staff-grid">
      ${staff
        .map(
          (person) => `
        <div class="staff-card">
          <span class="staff-role">${person.role}</span>
          <h3>${person.name}</h3>
          <p class="staff-meta">聯絡電話：<a href="tel:${person.phone.replace(/\s+/g, '')}">${person.phone}</a></p>
          ${person.email ? `<p class="staff-meta">電郵：<a href="mailto:${person.email}">${person.email}</a></p>` : ''}
        </div>
      `,
        )
        .join('')}
    </div>
  `;
}

function renderScheduleView() {
  const worshipRows = [
    { name: '成人崇拜', time: '每週日 · 上午 10:00', audience: '任何人士' },
    { name: '兒童崇拜', time: '每週日 · 上午 10:00', audience: '幼兒至小六', href: '/事工部門/兒童部' },
    { name: '青少年崇拜（隔週）', time: '隔週日 · 上午 10:00', audience: '小六至大專', href: '/事工部門/青少年崇拜部' },
  ];
  const groupRows = [
    { name: '婦女天地', time: '每週二 · 上午 10:00–11:30', audience: '婦女', href: '/團契小組/婦女天地' },
    { name: '長者天地', time: '每週四 · 上午 10:00–11:30', audience: '長者', href: '/團契小組/長者天地' },
    { name: '約書亞團（職青）', time: '每週六 · 晚上 6:30–8:30', audience: '任何人士', href: '/團契小組/約書亞團' },
    { name: '夫婦小組', time: '逢週六晚上（每月 1 次）', audience: '夫婦', href: '/團契小組/夫婦小組' },
    { name: 'SUN 天地小組（成人）', time: '週日 上午 11:45–1:15（每月 1 次）', audience: '任何人士', href: '/團契小組/SUN天地小組' },
    { name: '弟兄小組', time: '每月 1 次 · 日期請向牧者查詢', audience: '男士', href: '/團契小組/弟兄小組' },
  ];

  const renderRows = (rows) =>
    rows
      .map(
        (r) => `
      <div class="schedule-row">
        <div class="schedule-name">${r.href ? `<a href="${localHref(r.href)}">${r.name} ${icon('arrow', 13)}</a>` : r.name}</div>
        <div class="schedule-time">${r.time}</div>
        <div class="schedule-audience">${r.audience}</div>
      </div>
    `,
      )
      .join('');

  return `
    <div class="schedule-banner">
      <div><span>Location · 聚會地址</span><strong>梨木樹邨第一座地下 102–106 號單位</strong></div>
      <div><span>Contact · 查詢電話</span><strong>2420 6636（教會）／ 2420 6102（教牧）</strong></div>
    </div>
    <div class="schedule-group">
      <div class="schedule-group-title">
        <h3>主日崇拜</h3>
        <span>Sunday worship</span>
      </div>
      ${renderRows(worshipRows)}
    </div>
    <div class="schedule-group">
      <div class="schedule-group-title">
        <h3>團契及小組聚會</h3>
        <span>Fellowships & groups</span>
      </div>
      ${renderRows(groupRows)}
    </div>
  `;
}

function renderMinistriesOverview() {
  const depts = [
    { path: '/事工部門/執事會', en: 'Deacons board', title: '執事會', desc: '與教牧同工同行配搭，守望教會治理與方向。' },
    { path: '/事工部門/培訓部', en: 'Training & discipleship', title: '培訓部', desc: '統籌主日學、全年讀經靈修計劃與門徒栽培。' },
    { path: '/事工部門/傳道部', en: 'Evangelism & mission', title: '傳道部', desc: '「為所信的福音齊心努力」，推動佈道與差傳關懷。' },
    { path: '/事工部門/會堂部', en: 'Worship & sanctuary', title: '會堂部', desc: '預備崇拜與會堂事奉，讓會眾專心敬拜。' },
    { path: '/事工部門/青少年崇拜部', en: 'Youth worship', title: '青少年崇拜部', desc: '牧養小六至大專青少年，在同行中建立信仰。' },
    { path: '/事工部門/兒童部', en: 'Children ministry', title: '兒童部', desc: '陪伴幼兒至小六孩子認識聖經與彼此相愛。' },
    { path: '/事工部門/中心管理委員會cmc', en: 'Community center · CMC', title: '中心管理委員會（CMC）', desc: '管理梨木樹浸信會閱覽室、專題講座及暑期班等社區服侍。' },
    { path: '/圖書館', en: 'Church library', title: '教會圖書館', desc: '提供各類屬靈與生活書籍借閱，鼓勵深入閱讀。' },
  ];
  return `
    <p class="page-lead">教會各事工部門由教牧與弟兄姊妹按恩賜彼此配搭，一起建立教會並服侍梨木樹社區。</p>
    <div class="directory-grid">
      ${depts
        .map(
          (d, i) => `
        <a class="directory-card" href="${localHref(d.path)}">
          <div class="directory-card-top">
            <span class="card-kicker" style="margin:0">${d.en}</span>
            <span class="directory-card-num">${String(i + 1).padStart(2, '0')}</span>
          </div>
          <h3>${d.title}</h3>
          <p>${d.desc}</p>
          <strong>查看部門資料 ${icon('arrow', 14)}</strong>
        </a>
      `,
        )
        .join('')}
    </div>
  `;
}

function renderContactView() {
  const phoneDisplay = getSetting('contact_phone', '2420 6636（教會）／ 2420 6102（梁傳道／孫姑娘）');
  const emailDisplay = getSetting('contact_email', 'grace@gracetoallchurch.org');
  const addressDisplay = getSetting('contact_address', '香港新界荃灣梨木樹邨第一座地下 102–106 號單位');

  return `
    <p class="page-lead">無論是查詢聚會、首次到訪，還是需要代禱與關懷，都歡迎隨時聯絡傳恩浸信會。</p>
    <div class="contact-info-grid">
      <div class="contact-info-box">
        <span>Phone · 聯絡電話</span>
        <strong><a href="tel:24206636">2420 6636</a>（教會）</strong>
        <small>${escapeHtml(phoneDisplay)}</small>
      </div>
      <div class="contact-info-box">
        <span>Email & Fax · 電郵及傳真</span>
        <strong><a href="mailto:${escapeHtml(emailDisplay)}">${escapeHtml(emailDisplay)}</a></strong>
        <small>傳真號碼：2485 0086</small>
      </div>
      <div class="contact-info-box" style="grid-column: 1 / -1;">
        <span>Address · 教會地址</span>
        <strong>${escapeHtml(addressDisplay)}</strong>
        <small>Ground Floor, Units 102–106, Block 1, Lei Muk Shue Estate, Tsuen Wan</small>
      </div>
    </div>
    <div class="transit-panel">
      <h3>前往本會交通方法</h3>
      <div class="transit-list">
        <div class="transit-item"><span class="transit-badge">港鐵轉乘</span><p>乘港鐵到<strong>葵芳站 A 出口</strong>，於巴士總站轉乘 <strong>36M</strong> 巴士。</p></div>
        <div class="transit-item"><span class="transit-badge">港鐵轉乘</span><p>乘港鐵到<strong>荃灣西站</strong>，於上蓋巴士總站轉乘 <strong>36</strong> 巴士（循環線）。</p></div>
        <div class="transit-item"><span class="transit-badge is-bus">總站巴士</span><p>乘以梨木樹為總站的專營巴士：<strong>36A、36B、36M、36、936</strong>。</p></div>
        <div class="transit-item"><span class="transit-badge is-bus">途經巴士</span><p>乘途徑梨木樹邨的專營巴士：<strong>32、36X、40X、46X、46P、47A、47X、48X、73X、278X</strong> 等。</p></div>
        <div class="transit-item"><span class="transit-badge is-minibus">專綫小巴</span><p>乘以梨木樹為總站的專綫小巴路線：<strong>94、94A、312</strong>。</p></div>
      </div>
    </div>
  `;
}

function renderLibraryView(page) {
  const categories = (page.content || []).filter(
    (line) => !/^\d+\s/.test(line) && !line.startsWith('1.') && !line.startsWith('2.') && !line.startsWith('3.') && line !== '圖書類別',
  );
  const topics = (page.content || []).filter((line) => /^\d+\s/.test(line));
  const steps = (page.content || []).filter((line) => /^[123]\.\s/.test(line));
  return `
    ${
      steps.length
        ? `<div class="schedule-banner" style="display:block"><span>How to search · 搜索書籍步驟</span>${steps
            .map((s) => `<p style="margin:6px 0 0">${escapeHtml(s)}</p>`)
            .join('')}</div>`
        : '<p class="page-lead">教會圖書館備有多類屬靈、家庭、聖經研讀與見證書籍，歡迎弟兄姊妹借閱。</p>'
    }
    ${
      categories.length
        ? `<div class="page-section-heading"><span>Categories</span><h3>圖書類別</h3></div>
           <div class="library-grid">${categories
             .map((c, i) => `<div class="library-chip">${escapeHtml(c)}<span>${String(i + 1).padStart(2, '0')}</span></div>`)
             .join('')}</div>`
        : ''
    }
    ${
      topics.length
        ? `<div class="page-section-heading" style="margin-top:34px"><span>Faith exploration</span><h3>信仰探索班書目主題</h3></div>
           <div class="library-grid">${topics
             .map((t) => `<div class="library-chip">${escapeHtml(t.replace(/^\d+\s*/, ''))}<span>${escapeHtml(t.match(/^\d+/)?.[0].padStart(2, '0') || '')}</span></div>`)
             .join('')}</div>`
        : ''
    }
  `;
}

function splitStructuredColumns(line = '') {
  return String(line || '')
    .split(/[|｜]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function renderCmsImageTag(img, altFallback = '傳恩浸信會圖片', className = '') {
  const safeSrc = normalizeSafeUrl(img?.src || '');
  if (!safeSrc) return '';
  const safeFallback = normalizeSafeUrl(img?.fallbackSrc || '');
  const alt = escapeHtml(img?.caption || altFallback);
  return `<img src="${escapeHtml(safeSrc)}" alt="${alt}"${className ? ` class="${escapeHtml(className)}"` : ''} referrerpolicy="no-referrer" loading="lazy"${safeFallback ? ` data-fallback-src="${escapeHtml(safeFallback)}" onerror="if(!this.dataset.fb&&this.dataset.fallbackSrc){this.dataset.fb='1';this.src=this.dataset.fallbackSrc;}"` : ''} />`;
}

function renderCmsGalleryGrid(images = [], altFallback = '傳恩浸信會圖片') {
  const validImages = (images || []).filter((img) => normalizeSafeUrl(img?.src || ''));
  if (!validImages.length) return '';
  return `<div class="cms-gallery-grid">${validImages
    .map((img) => {
      const openHref = normalizeSafeUrl(img.openUrl || img.src);
      return `<figure class="cms-gallery-item"><a href="${escapeHtml(openHref)}" target="_blank" rel="noreferrer">${renderCmsImageTag(img, altFallback, 'cms-gallery-thumb')}</a>${img.caption ? `<figcaption class="cms-gallery-caption">${escapeHtml(img.caption)}</figcaption>` : ''}</figure>`;
    })
    .join('')}</div>`;
}

function renderCmsCta(page) {
  const label = String(page?.ctaLabel || '').trim();
  const safeUrl = normalizeSafeUrl(page?.ctaUrl || '');
  if (!label || !safeUrl) return '';
  const isExternal = /^https?:\/\//i.test(safeUrl);
  const href = isExternal ? escapeHtml(safeUrl) : localHref(safeUrl);
  return `<div class="cms-cta-bar"><a class="button button-primary" href="${href}"${isExternal ? ' target="_blank" rel="noreferrer"' : ''}>${escapeHtml(label)} ${icon(isExternal ? 'external' : 'arrow', 15)}</a></div>`;
}

function renderProseBlocks(source = [], showEmptyFallback = true) {
  if (!source.length) {
    return showEmptyFallback
      ? '<div class="page-prose"><div class="page-content-empty"><span>Grace to All</span><p>本頁內容會隨教會最新公告更新，歡迎查看下方相關文件或直接與我們聯絡。</p></div></div>'
      : '';
  }
  const lead = source[0];
  const blocks = source.slice(1);
  const blockMarkup = blocks.length
    ? blocks
        .map((text, index) => {
          const safe = escapeHtml(text).replace(/\n/g, '<br />');
          const isHeading =
            text.length < 44 &&
            (text.endsWith('：') ||
              text.endsWith(':') ||
              /^(總綱|基本信條|第[一二三四五六七八九十]+條|本屆執事|部員|導師|職員|負責|關顧牧者|團訓|圖書類別|借閱章則|搜索書籍步驟)/.test(text));
          return `<div class="page-content-block ${isHeading ? 'is-heading' : ''}">${isHeading ? `<h3>${safe}</h3>` : `<p>${safe}</p>`}<span class="content-index">${String(index + 1).padStart(2, '0')}</span></div>`;
        })
        .join('')
    : showEmptyFallback
      ? '<div class="page-content-empty"><span>Grace to All</span><p>本頁內容會隨教會最新公告更新，歡迎查看下方相關文件或直接與我們聯絡。</p></div>'
      : '';
  return `<div class="page-prose"><p class="page-lead">${escapeHtml(lead).replace(/\n/g, '<br />')}</p>${blockMarkup}</div>`;
}

function renderPosterLayout(page) {
  const images = (page.images || []).filter((img) => normalizeSafeUrl(img?.src || ''));
  const firstImg = images[0];
  const extraImages = images.slice(1);
  const posterMarkup = firstImg
    ? `<figure class="cms-poster-figure"><a class="cms-poster-link" href="${escapeHtml(normalizeSafeUrl(firstImg.openUrl || firstImg.src))}" target="_blank" rel="noreferrer">${renderCmsImageTag(firstImg, page.title || '活動海報', 'cms-poster-img')}</a>${firstImg.caption ? `<figcaption class="cms-poster-caption">${escapeHtml(firstImg.caption)}</figcaption>` : ''}</figure>`
    : '';

  const metaItems = [];
  const bodyLines = [];
  for (const line of page.content || []) {
    const trimmed = String(line || '').trim();
    if (!trimmed) continue;
    const isMeta = !/^https?:/i.test(trimmed) && /^[^：:]{1,18}[：:]\s*.+$/.test(trimmed);
    if (isMeta) {
      const match = trimmed.match(/^([^：:]+)[：:]\s*(.+)$/);
      if (match) {
        metaItems.push({ key: match[1].trim(), value: match[2].trim() });
        continue;
      }
    }
    bodyLines.push(trimmed);
  }

  const metaMarkup = metaItems.length
    ? `<div class="cms-event-meta">${metaItems
        .map(
          (item) =>
            `<div class="cms-event-meta-row"><strong>${escapeHtml(item.key)}</strong><span>${escapeHtml(item.value)}</span></div>`,
        )
        .join('')}</div>`
    : '';

  return `<div class="cms-poster-wrap">${posterMarkup}${metaMarkup}${renderProseBlocks(bodyLines, !posterMarkup && !metaMarkup)}${renderCmsGalleryGrid(extraImages, page.title || '活動圖片')}${renderCmsCta(page)}</div>`;
}

function renderCardsLayout(page) {
  const lines = (page.content || []).map((l) => String(l || '').trim()).filter(Boolean);
  const hasLead =
    lines.length > 1 &&
    !/[|｜]/.test(lines[0]) &&
    lines.slice(1).some((line) => /[|｜]/.test(line));
  const leadMarkup = hasLead ? `<p class="page-lead">${escapeHtml(lines[0]).replace(/\n/g, '<br />')}</p>` : '';
  const cardLines = hasLead ? lines.slice(1) : lines;

  const cardsMarkup = cardLines.length
    ? `<div class="cms-card-grid">${cardLines
        .map((line) => {
          const parts = splitStructuredColumns(line);
          if (parts.length === 1) {
            return `<article class="cms-info-card"><p>${escapeHtml(parts[0])}</p></article>`;
          }
          if (parts.length === 2) {
            return `<article class="cms-info-card"><h3>${escapeHtml(parts[0])}</h3><p>${escapeHtml(parts[1])}</p></article>`;
          }
          const kicker = parts[0];
          const heading = parts[1];
          const body = parts[2];
          const rawLink = parts[3] ? normalizeSafeUrl(parts[3]) : '';
          const isExternal = /^https?:\/\//i.test(rawLink);
          const linkMarkup = rawLink
            ? `<a class="cms-info-card-link" href="${isExternal ? escapeHtml(rawLink) : localHref(rawLink)}"${isExternal ? ' target="_blank" rel="noreferrer"' : ''}>查看詳情 ${icon(isExternal ? 'external' : 'arrow', 14)}</a>`
            : '';
          return `<article class="cms-info-card"><p class="cms-info-card-kicker">${escapeHtml(kicker)}</p><h3>${escapeHtml(heading)}</h3><p>${escapeHtml(body)}</p>${linkMarkup}</article>`;
        })
        .join('')}</div>`
    : '<div class="page-content-empty"><span>Cards</span><p>可在 Google Sheet 內容段落中以「分類 | 標題 | 說明 | 連結」格式每行新增一張卡片。</p></div>';

  return `${renderCmsGalleryGrid(page.images, page.title || '頁面圖片')}${leadMarkup}${cardsMarkup}${renderCmsCta(page)}`;
}

function renderScheduleLayout(page) {
  const lines = (page.content || []).map((l) => String(l || '').trim()).filter(Boolean);
  const hasLead =
    lines.length > 1 &&
    !/[|｜]/.test(lines[0]) &&
    lines.slice(1).some((line) => /[|｜]/.test(line));
  const leadMarkup = hasLead ? `<p class="page-lead">${escapeHtml(lines[0]).replace(/\n/g, '<br />')}</p>` : '';
  const rowLines = hasLead ? lines.slice(1) : lines;

  const listMarkup = rowLines.length
    ? `<div class="cms-schedule-list">${rowLines
        .map((line) => {
          const parts = splitStructuredColumns(line);
          if (parts.length === 1) {
            return `<div class="cms-schedule-row"><div class="cms-schedule-time">—</div><div class="cms-schedule-main"><strong>${escapeHtml(parts[0])}</strong></div></div>`;
          }
          const time = parts[0];
          const heading = parts[1];
          const note = parts.slice(2).join(' · ');
          return `<div class="cms-schedule-row"><div class="cms-schedule-time">${escapeHtml(time)}</div><div class="cms-schedule-main"><strong>${escapeHtml(heading)}</strong>${note ? `<p class="cms-schedule-note">${escapeHtml(note)}</p>` : ''}</div></div>`;
        })
        .join('')}</div>`
    : '<div class="page-content-empty"><span>Schedule</span><p>可在 Google Sheet 內容段落中以「時間 | 項目 | 備註」格式每行新增一項行程。</p></div>';

  return `${renderCmsGalleryGrid(page.images, page.title || '頁面圖片')}${leadMarkup}${listMarkup}${renderCmsCta(page)}`;
}

function renderGalleryLayout(page) {
  const lines = (page.content || []).map((l) => String(l || '').trim()).filter(Boolean);
  const galleryMarkup =
    (page.images || []).some((img) => normalizeSafeUrl(img?.src || ''))
      ? renderCmsGalleryGrid(page.images, page.title || '活動相片')
      : '<div class="page-content-empty"><span>Gallery</span><p>尚未加入相片連結，可在 Google Sheet「圖片連結」欄位每行貼上 Google Drive 圖片分享連結。</p></div>';

  return `${renderProseBlocks(lines, false)}${galleryMarkup}${renderCmsCta(page)}`;
}

function renderPageContent(page) {
  if (page.isLoading) {
    return `<div class="page-prose is-cms-loading"><div class="page-content-empty"><span>Loading</span><p>${escapeHtml(page.content?.[0] || '正在載入教會頁面內容，請稍候…')}</p></div></div>`;
  }
  if (page.isNotFound) {
    return `<div class="page-prose"><div class="page-content-empty"><span>404 · Not Found</span><p>${escapeHtml(page.content?.[0] || '找不到此網址對應的頁面。')}</p></div>${renderCmsCta(page)}</div>`;
  }

  // If user applied a Google Sheets or local CMS override, render the chosen CMS template so edits are immediately reflected
  if (!page.hasOverride) {
    if (page.path === '/關於傳恩家') return renderAboutOverview();
    if (page.path === '/關於傳恩家/本會歷史') return renderHistoryTimeline();
    if (page.path === '/關於傳恩家/本會教牧同工') return renderStaffDirectory();
    if (page.path === '/聚會時間') return renderScheduleView();
    if (page.path === '/事工部門') return renderMinistriesOverview();
    if (page.path === '/聯絡本會') return renderContactView();
    if (page.path === '/圖書館' || page.path === '/圖書館/書目表') return renderLibraryView(page);
  }

  if (page.layout === 'poster') return renderPosterLayout(page);
  if (page.layout === 'cards') return renderCardsLayout(page);
  if (page.layout === 'schedule') return renderScheduleLayout(page);
  if (page.layout === 'gallery') return renderGalleryLayout(page);

  const source = page.content?.length ? page.content : [page.title];
  return `${renderCmsGalleryGrid(page.images, page.title || '頁面圖片')}${renderProseBlocks(source, true)}${renderCmsCta(page)}`;
}

function renderPageLinks(page, pages) {
  const allowArchiveLink = memberAuthState === true;
  const isBlockedLink = (path) => !allowArchiveLink && normalizePath(path) === sitePages.sermonArchivePage;

  const validLinks = (page.links || []).filter(
    (link) =>
      link.path !== '/' &&
      link.path !== page.path &&
      !isBlockedLink(link.path) &&
      link.label !== '首頁' &&
      link.label !== '傳恩浸信會' &&
      pages.some((candidate) => candidate.path === link.path),
  );
  const sameCategory = pages
    .filter(
      (candidate) =>
        candidate.path !== '/' &&
        candidate.category === page.category &&
        candidate.path !== page.path &&
        !isBlockedLink(candidate.path),
    )
    .map((candidate) => ({ label: pageDisplayTitle(candidate), path: candidate.path }));

  const sidebarDynamic = pages
    .filter(
      (candidate) =>
        candidate.isDynamic &&
        candidate.navSlot === 'sidebar' &&
        candidate.path !== page.path &&
        !isBlockedLink(candidate.path),
    )
    .map((candidate) => ({ label: pageDisplayTitle(candidate), path: candidate.path }));

  const baseItems = sameCategory.length ? sameCategory : validLinks;
  const seen = new Set();
  const items = [];
  for (const link of [...baseItems, ...sidebarDynamic]) {
    const norm = normalizePath(link.path);
    if (seen.has(norm)) continue;
    seen.add(norm);
    items.push(link);
    if (items.length >= 8) break;
  }

  return items.length
    ? items
        .map(
          (link) =>
            `<a href="${localHref(link.path)}"><span>${escapeHtml(link.label || pageDisplayTitle(pages.find((c) => c.path === link.path) || {}))}</span>${icon('arrow', 14)}</a>`,
        )
        .join('')
    : '<p class="side-note">探索教會其他頁面，找到適合你的下一步。</p>';
}

function renderLoginPanel(formId = 'login-form', heading = '登入傳恩浸信會') {
  const passwordId = `${formId}-password`;
  const statusId = `${formId}-status`;
  return `
    <section class="login-panel" aria-labelledby="${formId}-title">
      <div class="login-panel-heading">
        <span class="card-kicker">Member access · 會員專區</span>
        <h3 id="${formId}-title">${escapeHtml(heading)}</h3>
        <p>請輸入教會提供之會員密碼（可向幹事查詢）。密碼經伺服器驗證，通過後即可瀏覽並收聽講道錄音。</p>
      </div>
      <form id="${formId}" data-login-form class="login-form">
        <label for="${passwordId}">教會會員密碼<span>Shared church password</span></label>
        <input id="${passwordId}" name="password" type="password" autocomplete="current-password" placeholder="輸入教會會員密碼" required />
        <div class="login-form-row">
          <span class="side-note">登入狀態有效期為 7 日</span>
          <a href="${localHref(sitePages.contact)}">忘記或查詢密碼？</a>
        </div>
        <button class="button button-primary" type="submit">驗證並進入 ${icon('arrow', 16)}</button>
        <p id="${statusId}" class="login-status" role="status" aria-live="polite"></p>
      </form>
    </section>
  `;
}

function renderSermonAccessPanel() {
  const signedIn = memberAuthState === true;
  return `
    <div class="sermon-access-intro">
      <p class="card-kicker">Member access · 會員登入</p>
      <h3>登入後收聽講道錄音</h3>
      <p>講道錄音只供本會會友及弟兄姊妹收聽，並透過伺服器驗證保護錄音連結。請向幹事查詢最新共用密碼。</p>
      <div class="sermon-access-links" id="sermon-access-links">
        ${signedIn ? `<a class="button button-primary" href="${localHref(sitePages.sermonArchivePage)}">已登入 · 進入講道錄音檔案 ${icon('arrow', 15)}</a>` : ''}
        <a class="sermon-login-link" href="${localHref(sitePages.login)}">前往完整會員登入頁 ${icon('arrow', 15)}</a>
        <a class="sermon-source-link" href="${sitePages.sermonArchive}" target="_blank" rel="noreferrer">原始檔案索引 ${icon('external', 13)}</a>
      </div>
    </div>
    ${signedIn ? '' : renderLoginPanel('sermon-login-form', '講道錄音登入')}
  `;
}

function renderArchiveContent(recordings, source = 'fallback') {
  const speakers = [...new Set(recordings.map((r) => r.speaker).filter(Boolean))].sort();
  const sourceLabel = source === 'google-sheets' ? '資料來源：Google Sheets 即時同步' : '資料來源：內建預設資料';
  return `
    <section class="archive-intro">
      <div>
        <p class="card-kicker">Member archive · 會員檔案</p>
        <h3>2025–2026 主日講道錄音</h3>
        <p>共收錄 ${recordings.length} 篇主日講道，按最新日期排序。可按講題、講員或經文搜尋，並直接展開播放器收聽。</p>
        <span class="archive-source-note">${sourceLabel}</span>
      </div>
      <button class="button archive-logout" id="archive-logout" type="button">登出會員</button>
    </section>
    <div class="sermon-toolbar">
      <input id="sermon-search" class="sermon-search-input" type="search" placeholder="搜尋講題、講員或經文（例如：腓立比書、梁國強、信心）…" aria-label="搜尋講道錄音" />
      <select id="sermon-speaker-filter" class="sermon-speaker-select" aria-label="篩選講員">
        <option value="">全部講員（${speakers.length} 位）</option>
        ${speakers.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')}
      </select>
    </div>
    <p id="sermon-count" class="sermon-count">顯示 ${recordings.length} / ${recordings.length} 篇錄音</p>
    <div id="recording-list" class="recording-list"></div>
  `;
}

function initSermonArchive(recordings) {
  const listEl = document.querySelector('#recording-list');
  const searchEl = document.querySelector('#sermon-search');
  const speakerEl = document.querySelector('#sermon-speaker-filter');
  const countEl = document.querySelector('#sermon-count');
  if (!listEl) return;

  const renderList = () => {
    const q = (searchEl?.value || '').trim().toLowerCase();
    const speaker = speakerEl?.value || '';
    const filtered = recordings.filter((r) => {
      if (speaker && r.speaker !== speaker) return false;
      if (!q) return true;
      return `${r.title} ${r.speaker} ${r.scripture} ${r.file} ${r.date}`.toLowerCase().includes(q);
    });

    if (countEl) countEl.textContent = `顯示 ${filtered.length} / ${recordings.length} 篇錄音`;

    if (!filtered.length) {
      listEl.innerHTML = `<div class="page-content-empty"><span>No matches</span><p>找不到符合「${escapeHtml(searchEl?.value || speaker)}」的講道錄音，請嘗試其他關鍵字。</p></div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map(
        (recording, index) => `
      <article class="recording-item">
        <div class="recording-date">
          <strong>${escapeHtml(recording.date.slice(5).replace('-', ' / '))}</strong>
          <span>${escapeHtml(recording.date.slice(0, 4))}</span>
        </div>
        <div class="recording-copy">
          <h3>${escapeHtml(recording.title)}</h3>
          <p>${escapeHtml(recording.speaker)} · ${escapeHtml(recording.scripture)}</p>
          <span class="recording-file">${escapeHtml(recording.file)}</span>
          <div class="recording-actions">
            ${
              recording.previewUrl
                ? `<button class="recording-play-btn" type="button" data-preview-url="${escapeHtml(recording.previewUrl)}" aria-expanded="false">${icon('play', 12)} 線上收聽</button>
                   <a class="recording-drive-link" href="${escapeHtml(recording.previewUrl)}" target="_blank" rel="noreferrer">在新視窗開啟 ${icon('external', 12)}</a>`
                : ''
            }
          </div>
          <div class="recording-embed" hidden></div>
        </div>
        <span class="recording-index">${String(index + 1).padStart(2, '0')}</span>
      </article>
    `,
      )
      .join('');

    listEl.querySelectorAll('.recording-play-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.recording-copy');
        const embed = item?.querySelector('.recording-embed');
        if (!embed) return;
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        if (expanded) {
          btn.setAttribute('aria-expanded', 'false');
          btn.innerHTML = `${icon('play', 12)} 線上收聽`;
          embed.hidden = true;
          embed.innerHTML = '';
        } else {
          btn.setAttribute('aria-expanded', 'true');
          btn.innerHTML = `${icon('close', 12)} 收起播放器`;
          embed.hidden = false;
          embed.innerHTML = `<iframe src="${escapeHtml(btn.dataset.previewUrl)}" allow="autoplay" title="講道錄音播放器" loading="lazy"></iframe>`;
        }
      });
    });
  };

  searchEl?.addEventListener('input', renderList);
  speakerEl?.addEventListener('change', renderList);
  renderList();
}

function renderFellowshipOverview() {
  return `
    <section class="fellowship-overview" aria-labelledby="fellowship-groups-title">
      <div class="fellowship-overview-heading">
        <p class="card-kicker">Find your people · 找到同行者</p>
        <h3 id="fellowship-groups-title">六個小組，六種同行方式。</h3>
        <p>地址：梨木樹邨第一座地下 102–106 號單位<br />聯絡電話：2420 6636（教會）／ 2420 6102（教牧）<br /><br />按你的年齡、生活階段或需要，了解各小組的聚會時間，再進入子頁查看完整資料。</p>
      </div>
      <div class="fellowship-grid">
        ${fellowshipGroups
          .map(
            (group, index) => `
          <a class="fellowship-card" href="${localHref(group.path)}">
            <div class="fellowship-card-image">
              <img src="${getGroupImage(group)}" alt="${escapeHtml(group.title)} ${escapeHtml(group.imageNote)}" width="960" height="716" decoding="async" />
              <span>${String(index + 1).padStart(2, '0')}</span>
            </div>
            <div class="fellowship-card-body">
              <p class="card-kicker">${escapeHtml(group.en)}</p>
              <h3>${escapeHtml(group.title)}</h3>
              <p>${escapeHtml(group.audience)} · ${escapeHtml(group.schedule)}</p>
              <strong>查看小組詳情 ${icon('arrow', 14)}</strong>
            </div>
          </a>
        `,
          )
          .join('')}
      </div>
    </section>
  `;
}

function renderFellowshipVisual(group) {
  if (!group) return '';
  return `
    <figure class="fellowship-feature">
      <img src="${getGroupImage(group)}" alt="${escapeHtml(group.title)}：${escapeHtml(group.imageNote)}" />
      <figcaption>
        <strong>${escapeHtml(group.imageNote)}</strong>
        <span>圖片用作頁面主題視覺，實際聚會詳情請以教會最新公告為準。</span>
      </figcaption>
    </figure>
  `;
}

/* ---------- Content Manager ---------- */

function parseContentCommand(rawCommand, fallbackPath = '', fallbackImage = '') {
  const fields = {};
  rawCommand
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line) => {
      const match = line.match(/^(頁面|操作|原文|新文|文字|圖片|替代文字)[：:]\s*(.*)$/);
      if (match) fields[match[1]] = match[2].trim();
    });
  const pagePath = canonicalContentPath(fields['頁面'] || fallbackPath);
  const operation = fields['操作'] || '';
  const oldText = fields['原文'] || fields['文字'] || '';
  const newText = fields['新文'] || '';
  const image = fields['圖片'] || fallbackImage;
  if (!pagePath || !pagePath.startsWith('/')) {
    throw new Error('請提供有效的頁面路徑，例如：/團契小組/婦女天地');
  }
  if (/替換|更改文字|更新文字/.test(operation) && (!oldText || !newText)) {
    throw new Error('替換文字需要同時提供「原文」及「新文」。');
  }
  if (/新增/.test(operation) && !oldText) throw new Error('新增文字需要提供「文字」。');
  if (/刪除/.test(operation) && !oldText) throw new Error('刪除文字需要提供「文字」。');
  if (/圖片/.test(operation) && !image) throw new Error('更改圖片需要提供「圖片」URL 或先選擇圖片檔案。');
  let type = 'replace_text';
  if (/新增/.test(operation)) type = 'add_text';
  if (/刪除/.test(operation)) type = 'delete_text';
  if (/圖片/.test(operation)) type = 'change_image';
  return { pagePath, type, oldText, newText, image, altText: fields['替代文字'] || '', rawCommand };
}

function renderAdminLogin() {
  clearActiveTimers();
  setDocumentTitle('管理員登入');
  document.querySelector('#root').innerHTML = `
    <div class="site-shell subpage-shell">
      <div class="announcement-bar">
        <div class="container announcement-inner">
          <span class="announcement-dot"></span>
          <span>Admin access · 管理員登入</span>
          <span class="announcement-text">網站內容管理需要管理員身份。</span>
          <a href="/">返回首頁 ${icon('arrow', 14)}</a>
        </div>
      </div>
      <header class="site-header subpage-header">
        <div class="container nav-wrap">
          <a class="brand" href="/" aria-label="傳恩浸信會首頁">
            <span class="brand-mark" aria-hidden="true"><span></span><span></span><span></span></span>
            <span class="brand-copy"><strong>傳恩浸信會</strong><em>GRACE TO ALL CHURCH</em></span>
          </a>
        </div>
      </header>
      <main>
        <section class="page-hero admin-login-hero">
          <div class="container page-hero-content">
            <p class="eyebrow"><span></span>Administrator access · 管理員專區</p>
            <h1>先確認身份，<br /><em>再管理內容。</em></h1>
            <p class="page-hero-source">登入後可進入網站內容管理版面及本機預覽工具。</p>
          </div>
        </section>
        <section class="admin-login-section section-pad">
          <div class="container admin-login-grid">
            <section class="admin-login-card">
              <div class="manager-panel-heading">
                <p class="card-kicker">Secure entry · 登入</p>
                <h2>管理員登入</h2>
                <p>請輸入管理員帳戶資料。現時為前端示範驗證，正式版本必須接上後端 Authentication。</p>
              </div>
              <form id="admin-login-form" class="admin-login-form">
                <label>管理員帳戶<span>Account</span><input id="admin-account" type="text" autocomplete="username" placeholder="輸入管理員帳戶" required /></label>
                <label>密碼<span>Password</span><input id="admin-password" type="password" autocomplete="current-password" placeholder="輸入密碼" required /></label>
                <label>登入角色<span>Role</span>
                  <select id="admin-role">
                    <option value="content_admin">內容管理員</option>
                    <option value="content_editor">內容編輯員（預覽）</option>
                  </select>
                </label>
                <button class="button button-primary" type="submit">登入管理版面 ${icon('arrow', 16)}</button>
                <p id="admin-login-status" class="admin-login-status" role="status" aria-live="polite"></p>
              </form>
            </section>
            <aside class="admin-permission-card">
              <p class="card-kicker">Permission model · 權限模型</p>
              <h3>目前角色權限</h3>
              <div class="permission-row"><strong>內容管理員</strong><span>可預覽、套用及管理本機內容變更</span></div>
              <div class="permission-row"><strong>內容編輯員</strong><span>可分析子令及預覽，不可套用變更</span></div>
              <div class="permission-note"><strong>安全提示</strong><p>現時登入狀態只儲存在本瀏覽器的 sessionStorage，並非真正的後端身份驗證。不要在此版本輸入真實密碼。</p></div>
            </aside>
          </div>
        </section>
      </main>
      ${renderSiteFooter('管理員登入示範')}
    </div>
  `;
  document.querySelector('#admin-login-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const account = document.querySelector('#admin-account').value.trim();
    const password = document.querySelector('#admin-password').value;
    const role = document.querySelector('#admin-role').value;
    const status = document.querySelector('#admin-login-status');
    if (!account || !password) {
      status.textContent = '請輸入帳戶及密碼。';
      status.classList.add('is-visible');
      return;
    }
    sessionStorage.setItem(adminSessionStorageKey, JSON.stringify({ account, role, signedInAt: Date.now() }));
    const next = new URLSearchParams(window.location.search).get('redirect') || sitePages.contentManager;
    navigate(next.startsWith('/') ? next : sitePages.contentManager);
  });
}

function renderContentManager(pages) {
  clearActiveTimers();
  setDocumentTitle('網站內容管理');
  const adminSession = readAdminSession() || { account: '管理員', role: 'content_admin' };
  const managerPages = pages.filter((page) => page.path !== '/' && page.path !== sitePages.contentManager);
  document.querySelector('#root').innerHTML = `
    <div class="site-shell subpage-shell">
      <div class="announcement-bar">
        <div class="container announcement-inner">
          <span class="announcement-dot"></span>
          <span>Admin console · 內容管理</span>
          <span class="announcement-text">目前為前端本機暫存模式，尚未連接後端資料庫。</span>
          <a href="/">返回首頁 ${icon('arrow', 14)}</a>
        </div>
      </div>
      <header class="site-header subpage-header">
        <div class="container nav-wrap">
          <a class="brand" href="/" aria-label="傳恩浸信會首頁">
            <span class="brand-mark" aria-hidden="true"><span></span><span></span><span></span></span>
            <span class="brand-copy"><strong>傳恩浸信會</strong><em>GRACE TO ALL CHURCH</em></span>
          </a>
          <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="main-nav" aria-label="開啟選單">${icon('menu', 23)}</button>
          <nav id="main-nav" class="main-nav" aria-label="主要選單">
            <a href="${localHref(sitePages.about)}">關於我們 <span>About</span></a>
            <a href="${localHref(sitePages.groups)}">團契小組 <span>Groups</span></a>
            <a href="${localHref(sitePages.news)}">最新消息 <span>News</span></a>
            <a href="${localHref(sitePages.contact)}">聯絡教會 <span>Contact</span></a>
          </nav>
        </div>
      </header>
      <main>
        <section class="page-hero content-manager-hero">
          <div class="container page-hero-content">
            <p class="eyebrow"><span></span>Content management · 網站內容管理</p>
            <h1>用一句子令，<br /><em>更新一個頁面。</em></h1>
            <p class="page-hero-source">先預覽，再套用；目前變更只會儲存在本瀏覽器。</p>
          </div>
        </section>
        <section class="content-manager-section section-pad">
          <div class="container">
            <div class="manager-warning">
              <strong>目前是前端暫存模式</strong>
              <span>套用後會即時影響本瀏覽器中的網站預覽及重新載入後的頁面；要讓所有訪客看到相同更新，仍需接上後端 API 與資料庫。</span>
            </div>
            <div class="manager-session">
              <div>
                <p class="card-kicker">Signed in · 已登入</p>
                <strong>${escapeHtml(adminSession.account)}</strong>
                <span>角色：${adminSession.role === 'content_editor' ? '內容編輯員（預覽）' : '內容管理員'}</span>
              </div>
              <div class="manager-session-permissions">
                <span>目前權限</span>
                <b>${adminSession.role === 'content_editor' ? '分析／預覽' : '分析／預覽／套用'}</b>
              </div>
              <button class="button button-quiet" id="admin-logout" type="button">登出</button>
            </div>
            <section class="cms-helper-panel" aria-labelledby="cms-helper-title">
              <div class="cms-helper-top">
                <div>
                  <p class="card-kicker">Option A · Google Sheets CMS</p>
                  <h2 id="cms-helper-title">Google Sheets 網站維護與講道錄音工具</h2>
                  <span class="cms-status-badge ${cmsState.source === 'google-sheets' ? 'is-live' : ''}" id="cms-live-badge">${cmsState.source === 'google-sheets' ? 'Google Sheets 已連線' : '預設資料模式（尚未設定 GOOGLE_SHEET_ID）'}</span>
                </div>
                <div class="cms-helper-controls">
                  <button class="button button-quiet" id="cms-refresh-btn" type="button">重新整理網站資料</button>
                  <span id="cms-refresh-status" class="cms-refresh-status" role="status" aria-live="polite"></span>
                </div>
              </div>
              <h3 class="cms-helper-sub">新增講道錄音 — Google Drive 連結轉換與一鍵複製</h3>
              <div class="cms-form-grid">
                <label class="manager-field"><span>日期 · Date</span><input id="cms-sermon-date" type="date" value="${new Date().toISOString().slice(0, 10)}" /></label>
                <label class="manager-field"><span>講員 · Speaker</span><input id="cms-sermon-speaker" type="text" placeholder="例如：梁國強傳道" /></label>
                <label class="manager-field"><span>講題 · Title</span><input id="cms-sermon-title" type="text" placeholder="例如：在恩典中剛強" /></label>
                <label class="manager-field"><span>經文 · Scripture</span><input id="cms-sermon-scripture" type="text" placeholder="例如：提後 2:1-7" /></label>
                <label class="manager-field cms-span-2"><span>Google Drive 分享連結 · Drive URL</span><input id="cms-sermon-drive" type="url" placeholder="貼上 Google Drive 連結（如 https://drive.google.com/file/d/.../view）" /></label>
              </div>
              <div id="cms-drive-preview" class="cms-drive-preview"></div>
              <div class="cms-copy-row">
                <button class="button button-primary" id="cms-copy-row-btn" type="button">複製 Google Sheets 一行資料 ${icon('arrow', 15)}</button>
                <p id="cms-copy-status" class="cms-copy-status" role="status" aria-live="polite"></p>
              </div>
              <hr class="cms-helper-divider" />
              <h3 class="cms-helper-sub">新增或更新子頁 — 版面範本與一鍵複製</h3>
              <p class="side-note" style="margin:0 0 14px">填妥後點擊複製，直接貼到 Google Sheet「頁面內容」分頁的新一行，即可新增子頁並套用版面樣式（無需修改程式碼）。</p>
              <div class="cms-form-grid">
                <label class="manager-field"><span>頁面路徑 · Path</span><input id="cms-page-path" type="text" placeholder="例如：/活動/聖誕佈道會" /></label>
                <label class="manager-field"><span>頁面標題 · Title</span><input id="cms-page-title" type="text" placeholder="例如：2026 聖誕佈道會" /></label>
                <label class="manager-field"><span>分類 · Category</span><input id="cms-page-category" type="text" placeholder="例如：教會活動 · Events" /></label>
                <label class="manager-field"><span>版面樣式 · Layout</span>
                  <select id="cms-page-layout">
                    <option value="標準文章">標準文章（article）</option>
                    <option value="活動海報" selected>活動海報（poster）</option>
                    <option value="卡片列表">卡片列表（cards）</option>
                    <option value="時間表">時間表（schedule）</option>
                    <option value="相片集">相片集（gallery）</option>
                  </select>
                </label>
                <label class="manager-field"><span>顯示位置 · Nav Slot</span>
                  <select id="cms-page-nav">
                    <option value="僅限連結">僅限連結（不加入選單）</option>
                    <option value="主選單">主選單（頂部導覽）</option>
                    <option value="頁尾">頁尾連結</option>
                    <option value="側欄">側欄「繼續探索」</option>
                    <option value="主選單與頁尾">主選單與頁尾</option>
                  </select>
                </label>
                <label class="manager-field"><span>附帶文件名稱（選填）</span><input id="cms-page-doc-label" type="text" placeholder="例如：活動報名表 PDF" /></label>
                <label class="manager-field cms-span-2"><span>附帶文件連結（選填）</span><input id="cms-page-doc-url" type="url" placeholder="https://drive.google.com/file/d/.../view" /></label>
                <label class="manager-field cms-span-2"><span>圖片連結（選填，每行一張，支援「圖片說明 | Google Drive 連結」）</span><textarea id="cms-page-images" class="cms-page-textarea" rows="2" placeholder="活動海報 | https://drive.google.com/file/d/.../view"></textarea></label>
                <label class="manager-field cms-span-2"><span>內容段落（每行一段）</span><textarea id="cms-page-content" class="cms-page-textarea" rows="4" placeholder="日期：2026 年 12 月 24 日（四）&#10;時間：晚上 7:30 – 9:30&#10;地點：傳恩浸信會禮堂&#10;歡迎邀請親友一同參加，費用全免。"></textarea></label>
                <label class="manager-field"><span>行動按鈕文字（選填）</span><input id="cms-page-cta-label" type="text" placeholder="例如：立即報名" /></label>
                <label class="manager-field"><span>行動按鈕連結（選填）</span><input id="cms-page-cta-url" type="url" placeholder="https://forms.gle/... 或 /聯絡本會" /></label>
              </div>
              <div id="cms-page-preview" class="cms-drive-preview"></div>
              <div class="cms-copy-row">
                <button class="button button-primary" id="cms-copy-page-row-btn" type="button">複製「頁面內容」一行資料 ${icon('arrow', 15)}</button>
                <p id="cms-page-copy-status" class="cms-copy-status" role="status" aria-live="polite"></p>
              </div>
            </section>
            <div class="manager-layout">
              <section class="manager-panel manager-command-panel">
                <div class="manager-panel-heading">
                  <p class="card-kicker">01 · Command</p>
                  <h2>輸入子令</h2>
                  <p>可使用結構化格式，系統會先分析內容，並在右側顯示預覽。</p>
                </div>
                <label class="manager-field">
                  <span>指定頁面</span>
                  <select id="manager-page">${managerPages
                    .map((page) => `<option value="${escapeHtml(page.path)}">${escapeHtml(pageDisplayTitle(page))} · ${escapeHtml(page.path)}</option>`)
                    .join('')}</select>
                </label>
                <label class="manager-field">
                  <span>子令</span>
                  <textarea id="manager-command" rows="8" placeholder="頁面：/團契小組/婦女天地\n操作：替換文字\n原文：週二 ｜ 上午十時正至十一時半\n新文：週二 ｜ 上午十時正至十二時正"></textarea>
                </label>
                <div class="manager-image-row">
                  <label class="manager-field"><span>圖片 URL（可選）</span><input id="manager-image-url" type="url" placeholder="https://... 或 /images/..." /></label>
                  <label class="manager-upload"><span>或選擇圖片</span><input id="manager-image-file" type="file" accept="image/png,image/jpeg,image/webp" /></label>
                </div>
                <div class="manager-actions">
                  <button class="button button-primary" id="manager-preview" type="button">分析及預覽 ${icon('arrow', 16)}</button>
                  <button class="button button-quiet" id="manager-reset" type="button">清除表單</button>
                </div>
                <p class="manager-status" id="manager-status" role="status" aria-live="polite"></p>
              </section>
              <section class="manager-panel manager-preview-panel">
                <div class="manager-panel-heading">
                  <p class="card-kicker">02 · Preview</p>
                  <h2>變更預覽</h2>
                  <p>確認內容無誤後才套用到本機暫存內容。</p>
                </div>
                <div id="manager-preview-output" class="manager-preview-output"><span class="manager-empty">尚未分析子令。</span></div>
                <button class="button button-primary manager-apply" id="manager-apply" type="button" disabled>套用變更</button>
              </section>
            </div>
            <section class="manager-history-panel">
              <div class="manager-panel-heading">
                <p class="card-kicker">03 · Local changes</p>
                <h2>本機已套用變更</h2>
              </div>
              <div id="manager-history" class="manager-history"></div>
            </section>
          </div>
        </section>
      </main>
      ${renderSiteFooter('內容管理預覽工具')}
    </div>
  `;
  initContentManager(pages);
  initNav();
}

function initContentManager(pages) {
  const adminSession = readAdminSession() || { role: 'content_admin' };
  const pageSelect = document.querySelector('#manager-page');
  const command = document.querySelector('#manager-command');
  const imageUrl = document.querySelector('#manager-image-url');
  const imageFile = document.querySelector('#manager-image-file');
  const status = document.querySelector('#manager-status');
  const output = document.querySelector('#manager-preview-output');
  const applyButton = document.querySelector('#manager-apply');
  const history = document.querySelector('#manager-history');
  let pendingChange = null;
  const pageMap = new Map(pages.map((page) => [canonicalContentPath(page.path), page]));

  // Google Sheets CMS Helper interactions
  const refreshBtn = document.querySelector('#cms-refresh-btn');
  const refreshStatus = document.querySelector('#cms-refresh-status');
  const liveBadge = document.querySelector('#cms-live-badge');
  const sermonDateInput = document.querySelector('#cms-sermon-date');
  const sermonTitleInput = document.querySelector('#cms-sermon-title');
  const sermonSpeakerInput = document.querySelector('#cms-sermon-speaker');
  const sermonScriptureInput = document.querySelector('#cms-sermon-scripture');
  const sermonDriveInput = document.querySelector('#cms-sermon-drive');
  const drivePreviewEl = document.querySelector('#cms-drive-preview');
  const copyRowBtn = document.querySelector('#cms-copy-row-btn');
  const copyStatusEl = document.querySelector('#cms-copy-status');

  const buildSermonRowData = () => {
    const dateVal = (sermonDateInput?.value || '').trim();
    const titleVal = (sermonTitleInput?.value || '').trim();
    const speakerVal = (sermonSpeakerInput?.value || '').trim();
    const scriptureVal = (sermonScriptureInput?.value || '').trim();
    const driveRaw = (sermonDriveInput?.value || '').trim();
    const parsedDrive = extractGoogleDriveId(driveRaw);
    const compactDate = dateVal ? dateVal.replace(/-/g, '') : '';
    const fileName = titleVal ? `${compactDate ? `${compactDate} ` : ''}${titleVal}.MP3` : '';
    const tsv = [dateVal, titleVal, speakerVal, scriptureVal, fileName, parsedDrive.previewUrl || driveRaw].join('\t');
    return { parsedDrive, fileName, tsv };
  };

  const updateDrivePreview = () => {
    if (!drivePreviewEl) return;
    const { parsedDrive, fileName, tsv } = buildSermonRowData();
    const idLabel = parsedDrive.driveId
      ? `檔案 ID：<code>${escapeHtml(parsedDrive.driveId)}</code>`
      : '尚未偵測到 Google Drive 檔案 ID';
    const fileLabel = fileName ? `建議檔名：<code>${escapeHtml(fileName)}</code>` : '';
    const testLink = parsedDrive.driveId
      ? `<a href="${escapeHtml(parsedDrive.previewUrl)}" target="_blank" rel="noreferrer">測試預覽播放器 ${icon('external', 12)}</a>`
      : '';
    drivePreviewEl.innerHTML = `
      <div class="cms-drive-meta">
        <span>${idLabel}${fileLabel ? ` · ${fileLabel}` : ''}</span>
        ${testLink}
      </div>
      <pre class="cms-tsv-preview">${escapeHtml(tsv)}</pre>
    `;
  };

  [sermonDateInput, sermonTitleInput, sermonSpeakerInput, sermonScriptureInput, sermonDriveInput].forEach((input) => {
    input?.addEventListener('input', updateDrivePreview);
  });
  updateDrivePreview();

  copyRowBtn?.addEventListener('click', async () => {
    const { tsv } = buildSermonRowData();
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(tsv);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      const ta = document.createElement('textarea');
      ta.value = tsv;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
      document.body.removeChild(ta);
    }
    if (copyStatusEl) {
      copyStatusEl.textContent = copied
        ? '已複製！請直接貼到 Google Sheet「講道錄音」分頁的新一行。'
        : '請全選上方預覽文字手動複製。';
    }
  });

  // Google Sheets Page Row Builder (Option 1: New Subpages & Layout Templates)
  const pagePathInput = document.querySelector('#cms-page-path');
  const pageTitleInput = document.querySelector('#cms-page-title');
  const pageCategoryInput = document.querySelector('#cms-page-category');
  const pageLayoutSelect = document.querySelector('#cms-page-layout');
  const pageNavSelect = document.querySelector('#cms-page-nav');
  const pageDocLabelInput = document.querySelector('#cms-page-doc-label');
  const pageDocUrlInput = document.querySelector('#cms-page-doc-url');
  const pageImagesInput = document.querySelector('#cms-page-images');
  const pageContentInput = document.querySelector('#cms-page-content');
  const pageCtaLabelInput = document.querySelector('#cms-page-cta-label');
  const pageCtaUrlInput = document.querySelector('#cms-page-cta-url');
  const pagePreviewEl = document.querySelector('#cms-page-preview');
  const copyPageRowBtn = document.querySelector('#cms-copy-page-row-btn');
  const pageCopyStatusEl = document.querySelector('#cms-page-copy-status');

  const formatTsvCell = (value = '') => {
    const str = String(value ?? '');
    if (/[\n\r\t"]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const layoutPlaceholders = {
    標準文章: '第一行將顯示為引言大字。\n第二行起每行成為一個內文段落。\n以冒號結尾的短句會自動成為小標題：',
    活動海報: '日期：2026 年 12 月 24 日（四）\n時間：晚上 7:30 – 9:30\n地點：傳恩浸信會禮堂\n歡迎邀請親友一同參加，費用全免。',
    卡片列表: '這裡可放一段簡短總覽引言。\n信仰初探 | 認識基督信仰 | 逢主日上午 11:30，歡迎新朋友參加。 | /聯絡本會\n聖經導讀 | 馬可福音查經 | 一起讀經討論，建立信仰根基。',
    時間表: '營會第一天流程（每行格式：時間 | 項目 | 備註）\n09:30 – 10:00 | 集合報到 | 教會地下入口\n10:00 – 11:30 | 開營敬拜與信息 | 禮堂\n12:00 – 13:30 | 午膳與自由交流 | 飯堂',
    相片集: '2026 堂慶感恩崇拜精彩回顧。\n（相片請貼在上方「圖片連結」欄位，每行一張）',
  };

  const buildPageRowData = () => {
    let normPath = (pagePathInput?.value || '').trim();
    if (normPath) {
      if (!normPath.startsWith('/')) normPath = `/${normPath}`;
      normPath = normPath.replace(/\/+$/, '') || '/';
    }
    const titleVal = (pageTitleInput?.value || '').trim();
    const contentVal = (pageContentInput?.value || '').replace(/\r\n/g, '\n').trim();
    const docLabelVal = (pageDocLabelInput?.value || '').trim();
    const docUrlVal = (pageDocUrlInput?.value || '').trim();
    const categoryVal = (pageCategoryInput?.value || '').trim();
    const layoutVal = (pageLayoutSelect?.value || '標準文章').trim();
    const imagesVal = (pageImagesInput?.value || '').replace(/\r\n/g, '\n').trim();
    const ctaLabelVal = (pageCtaLabelInput?.value || '').trim();
    const ctaUrlVal = (pageCtaUrlInput?.value || '').trim();
    const navVal = (pageNavSelect?.value || '僅限連結').trim();
    const enabledVal = 'TRUE';

    const imageLines = imagesVal
      ? imagesVal
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
      : [];
    const driveImgCount = imageLines.filter((line) => {
      const right = line.includes('|') || line.includes('｜') ? line.split(/[|｜]/).slice(1).join('|').trim() : line;
      return Boolean(normalizeImageUrl(right).driveId);
    }).length;

    const cells = [
      normPath,
      titleVal,
      contentVal,
      docLabelVal,
      docUrlVal,
      categoryVal,
      layoutVal,
      imagesVal,
      ctaLabelVal,
      ctaUrlVal,
      navVal === '僅限連結' ? '' : navVal,
      enabledVal,
    ];
    const tsv = cells.map(formatTsvCell).join('\t');
    return { normPath, layoutVal, imageCount: imageLines.length, driveImgCount, tsv };
  };

  const updatePageBuilderPreview = () => {
    if (!pagePreviewEl) return;
    if (pageContentInput && pageLayoutSelect) {
      const hint = layoutPlaceholders[pageLayoutSelect.value];
      if (hint) pageContentInput.placeholder = hint;
    }
    const { normPath, layoutVal, imageCount, driveImgCount, tsv } = buildPageRowData();
    const pathLabel = normPath
      ? `正規化網址：<code>${escapeHtml(normPath)}</code>`
      : '尚未填寫頁面路徑（例如：/活動/聖誕佈道會）';
    const layoutKey = normalizePageLayout(layoutVal) || 'article';
    const imgLabel = imageCount
      ? ` · 圖片：${imageCount} 張（含 ${driveImgCount} 張 Google Drive 圖片）`
      : '';
    pagePreviewEl.innerHTML = `
      <div class="cms-drive-meta">
        <span>${pathLabel} · 版面：<code>${escapeHtml(layoutVal)}</code>（${escapeHtml(layoutKey)}）${imgLabel}</span>
      </div>
      <pre class="cms-tsv-preview">${escapeHtml(tsv)}</pre>
    `;
  };

  [
    pagePathInput,
    pageTitleInput,
    pageCategoryInput,
    pageLayoutSelect,
    pageNavSelect,
    pageDocLabelInput,
    pageDocUrlInput,
    pageImagesInput,
    pageContentInput,
    pageCtaLabelInput,
    pageCtaUrlInput,
  ].forEach((input) => {
    input?.addEventListener('input', updatePageBuilderPreview);
    input?.addEventListener('change', updatePageBuilderPreview);
  });
  updatePageBuilderPreview();

  copyPageRowBtn?.addEventListener('click', async () => {
    const { tsv } = buildPageRowData();
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(tsv);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      const ta = document.createElement('textarea');
      ta.value = tsv;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
      document.body.removeChild(ta);
    }
    if (pageCopyStatusEl) {
      pageCopyStatusEl.textContent = copied
        ? '已複製！請直接貼到 Google Sheet「頁面內容」分頁的新一行（第 1–12 欄）。'
        : '請全選上方預覽文字手動複製。';
    }
  });

  refreshBtn?.addEventListener('click', async () => {
    if (refreshStatus) refreshStatus.textContent = '正在同步…';
    await loadLiveCmsContent(true);
    if (liveBadge) {
      const isLive = cmsState.source === 'google-sheets';
      liveBadge.classList.toggle('is-live', isLive);
      liveBadge.textContent = isLive
        ? 'Google Sheets 已連線'
        : '預設資料模式（尚未設定 GOOGLE_SHEET_ID）';
    }
    if (refreshStatus) {
      refreshStatus.textContent =
        cmsState.source === 'google-sheets'
          ? '已從 Google Sheets 重新載入最新內容。'
          : '已檢查連線：目前使用內建預設資料。';
    }
  });

  document.querySelector('#admin-logout')?.addEventListener('click', () => {
    sessionStorage.removeItem(adminSessionStorageKey);
    navigate(`${sitePages.contentManagerLogin}?redirect=${encodeURIComponent(sitePages.contentManager)}`);
  });

  const renderHistory = () => {
    const overrides = readContentOverrides();
    const entries = Object.entries(overrides);
    history.innerHTML = entries.length
      ? entries
          .map(
            ([path]) => `
          <article class="manager-history-item">
            <div>
              <strong>${escapeHtml(pageDisplayTitle(pageMap.get(path) || { path }))}</strong>
              <span>${escapeHtml(path)}</span>
            </div>
            <div class="manager-history-actions">
              <a href="${localHref(path)}">查看頁面 ${icon('arrow', 13)}</a>
              <button class="manager-revert-btn" type="button" data-revert-path="${escapeHtml(path)}">還原預設</button>
            </div>
          </article>
        `,
          )
          .join('')
      : '<p class="manager-empty">尚未有本機變更。</p>';

    history.querySelectorAll('[data-revert-path]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextOverrides = readContentOverrides();
        delete nextOverrides[btn.dataset.revertPath];
        writeContentOverrides(nextOverrides);
        status.textContent = `已還原 ${btn.dataset.revertPath} 的預設內容。`;
        renderHistory();
      });
    });
  };

  imageFile?.addEventListener('change', () => {
    const file = imageFile.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      imageUrl.value = reader.result;
      status.textContent = `已載入圖片：${file.name}（只會暫存於本瀏覽器）`;
    });
    reader.readAsDataURL(file);
  });

  pageSelect?.addEventListener('change', () => {
    const path = pageSelect.value;
    command.value = `頁面：${path}\n操作：替換文字\n原文：\n新文：`;
  });

  document.querySelector('#manager-preview')?.addEventListener('click', () => {
    try {
      pendingChange = parseContentCommand(command.value, pageSelect.value, imageUrl.value.trim());
      const page =
        pageMap.get(pendingChange.pagePath) ||
        pages.find((candidate) => canonicalContentPath(candidate.path) === pendingChange.pagePath);
      if (!page) throw new Error('找不到指定頁面。');
      const currentOverride = readContentOverrides()[pendingChange.pagePath];
      const content = currentOverride?.content || page.content || [];
      if (
        pendingChange.type === 'replace_text' &&
        !content.some((line) => line.includes(pendingChange.oldText))
      ) {
        throw new Error('找不到「原文」；請先確認文字完全一致。');
      }
      const before =
        pendingChange.type === 'change_image'
          ? fellowshipByPath.get(page.path)?.image || '目前圖片'
          : content.join('\n');
      let after = before;
      if (pendingChange.type === 'replace_text') after = before.replaceAll(pendingChange.oldText, pendingChange.newText);
      if (pendingChange.type === 'add_text') after = `${before}\n${pendingChange.oldText}`;
      if (pendingChange.type === 'delete_text') after = before.split('\n').filter((line) => line !== pendingChange.oldText).join('\n');
      if (pendingChange.type === 'change_image') after = pendingChange.image;

      output.innerHTML = `
        <div class="manager-diff">
          <div><span>原本內容</span><pre>${escapeHtml(before)}</pre></div>
          <div><span>更新後</span><pre>${escapeHtml(after)}</pre></div>
        </div>
        ${pendingChange.type === 'change_image' ? `<img class="manager-image-preview" src="${escapeHtml(pendingChange.image)}" alt="圖片預覽" />` : ''}
        <p class="manager-target">目標頁面：${escapeHtml(page.path)}</p>
      `;
      applyButton.disabled = adminSession.role === 'content_editor';
      status.textContent =
        adminSession.role === 'content_editor'
          ? '分析完成；目前角色只有預覽權限，不能套用變更。'
          : '分析完成，請檢查右側預覽。';
    } catch (error) {
      pendingChange = null;
      applyButton.disabled = true;
      status.textContent = error.message;
      output.innerHTML = `<span class="manager-error">${escapeHtml(error.message)}</span>`;
    }
  });

  applyButton?.addEventListener('click', () => {
    if (!pendingChange) return;
    if (adminSession.role === 'content_editor') {
      status.textContent = '目前角色沒有套用變更權限。';
      return;
    }
    const page =
      pageMap.get(pendingChange.pagePath) ||
      pages.find((candidate) => canonicalContentPath(candidate.path) === pendingChange.pagePath);
    const overrides = readContentOverrides();
    const current = overrides[pendingChange.pagePath] || {};
    const originalContent = current.content || page.content || [];
    let nextContent = [...originalContent];
    if (pendingChange.type === 'replace_text') {
      nextContent = nextContent.map((line) => line.replaceAll(pendingChange.oldText, pendingChange.newText));
    }
    if (pendingChange.type === 'add_text') nextContent.push(pendingChange.oldText);
    if (pendingChange.type === 'delete_text') nextContent = nextContent.filter((line) => line !== pendingChange.oldText);
    const next = { ...current, updatedAt: new Date().toISOString() };
    if (pendingChange.type !== 'change_image') next.content = nextContent;
    if (pendingChange.type === 'change_image') {
      next.image = pendingChange.image;
      next.altText = pendingChange.altText;
    }
    overrides[pendingChange.pagePath] = next;
    writeContentOverrides(overrides);
    status.textContent = '變更已套用到本機暫存內容；開啟目標頁面即可查看。';
    applyButton.disabled = true;
    renderHistory();
  });

  document.querySelector('#manager-reset')?.addEventListener('click', () => {
    command.value = '';
    imageUrl.value = '';
    imageFile.value = '';
    output.innerHTML = '<span class="manager-empty">尚未分析子令。</span>';
    status.textContent = '';
    pendingChange = null;
    applyButton.disabled = true;
  });

  renderHistory();
}

/* ---------- Subpage Renderer ---------- */

function renderSubpage(page, pages, recordings = [], sermonSource = 'fallback') {
  clearActiveTimers();
  const title = pageDisplayTitle(page);
  setDocumentTitle(title);
  const slides = getHeroSlides();
  const fellowship = fellowshipByPath.get(page.path);
  const isFellowshipLanding = page.path === '/團契小組';
  const contentTitle = escapeHtml(title);
  const docs = (page.documents || [])
    .filter((doc) => doc.href)
    .map(
      (doc, index) => `
    <a class="page-document" href="${escapeHtml(doc.href)}" target="_blank" rel="noreferrer">
      <span class="document-number">${String(index + 1).padStart(2, '0')}</span>
      <span><strong>${escapeHtml(doc.label || '下載教會文件')}</strong><small>開啟文件或下載資源（Google Drive）</small></span>
      ${icon('arrow', 16)}
    </a>
  `,
    )
    .join('');

  const category = escapeHtml(page.category || '傳恩浸信會');
  document.querySelector('#root').innerHTML = `
    <div class="site-shell subpage-shell">
      ${renderSiteHeader(page.path, true)}
      <main>
        <section class="page-hero" aria-label="${contentTitle}">
          <div class="page-hero-slides">
            ${slides
              .map(
                (slide, index) =>
                  `<div class="page-hero-slide ${index === 0 ? 'is-active' : ''}" data-page-slide="${index}" style="background-image: linear-gradient(90deg, rgba(17,44,61,.94) 0%, rgba(17,44,61,.68) 50%, rgba(17,44,61,.2) 100%), url('${slide.image}')" aria-hidden="${index !== 0}"></div>`,
              )
              .join('')}
          </div>
          <div class="container page-hero-content">
            <p class="eyebrow"><span></span>${category}</p>
            <h1>${contentTitle}</h1>
            <p class="page-hero-source">在恩典裡相遇，在生活中同行 · Grace to All Church</p>
            <div class="page-hero-dots">${slides
              .map(
                (_, index) =>
                  `<button class="page-hero-dot ${index === 0 ? 'is-active' : ''}" type="button" data-page-go-to="${index}" aria-label="切換第 ${index + 1} 張圖片"></button>`,
              )
              .join('')}</div>
          </div>
        </section>

        <div class="container breadcrumb">
          <a href="/">首頁</a>
          <span>/</span>
          <span>${category}</span>
          <span>/</span>
          <strong>${contentTitle}</strong>
        </div>

        <section class="subpage-section section-pad">
          <div class="container subpage-grid">
            <article class="page-article">
              <p class="eyebrow eyebrow-dark"><span></span>${category}</p>
              <h2>${contentTitle}</h2>
              ${fellowship ? renderFellowshipVisual(fellowship) : ''}
              ${isFellowshipLanding ? renderFellowshipOverview() : ''}
              ${page.path === '/登入' ? renderLoginPanel() : ''}
              ${page.path === '/講道錄音' ? renderSermonAccessPanel() : ''}
              ${
                page.path === '/講道錄音檔案'
                  ? renderArchiveContent(recordings, sermonSource)
                  : isFellowshipLanding || page.path === '/講道錄音' || page.path === '/登入'
                    ? ''
                    : renderPageContent(page)
              }
              ${
                docs
                  ? `<section class="page-documents"><div class="page-section-heading"><span>Resources</span><h3>相關文件與下載</h3></div>${docs}</section>`
                  : ''
              }
              ${
                page.path === sitePages.sermonArchivePage || page.isLoading || page.isNotFound
                  ? ''
                  : page.isDynamic
                    ? '<div class="page-source-note">內容由教會 Google Sheets 內容管理發佈 · Grace to All Church</div>'
                    : `<div class="page-source-note">內容整理自教會原有頁面 · <a href="${escapeHtml(page.sourceUrl || fellowship?.sourceUrl || 'https://www.gracetoallchurch.org/')}" target="_blank" rel="noreferrer">查看原始頁面 ${icon('external', 12)}</a></div>`
              }
            </article>

            <aside class="page-sidebar">
              <div class="sidebar-card">
                <p class="card-kicker">Explore this section</p>
                <h3>繼續探索</h3>
                <nav class="related-links" aria-label="相關頁面">${renderPageLinks(page, pages)}</nav>
              </div>
              <div class="sidebar-cta">
                <span class="sidebar-cta-mark">✦</span>
                <p>想知道更多？</p>
                <strong>歡迎直接聯絡我們。</strong>
                <a href="${localHref(sitePages.contact)}">聯絡教會 ${icon('arrow', 14)}</a>
              </div>
            </aside>
          </div>
        </section>
      </main>
      ${renderSiteFooter()}
    </div>
  `;

  initSubpageHero();
  initNav();
  initLoginForm();
  initArchiveLogout();
  if (page.path === '/講道錄音檔案') {
    initSermonArchive(recordings);
  } else if ((page.path === '/講道錄音' || page.path === '/登入') && memberAuthState === null) {
    checkMemberAuthStatus(page.path);
  }
}

async function checkMemberAuthStatus(currentPath) {
  try {
    const res = await fetch('/api/auth', { credentials: 'same-origin', cache: 'no-store' });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) return;
    const data = await res.json();
    memberAuthState = Boolean(data?.authenticated);
    if (memberAuthState && normalizePath(window.location.pathname) === currentPath) {
      const linksEl = document.querySelector('#sermon-access-links');
      if (linksEl && !linksEl.querySelector(`a[href="${localHref(sitePages.sermonArchivePage)}"]`)) {
        const entryLink = document.createElement('a');
        entryLink.className = 'button button-primary';
        entryLink.href = localHref(sitePages.sermonArchivePage);
        entryLink.innerHTML = `已登入 · 進入講道錄音檔案 ${icon('arrow', 15)}`;
        linksEl.prepend(entryLink);
      }
    }
  } catch {
    // ignore offline check
  }
}

function initLoginForm() {
  document.querySelectorAll('[data-login-form]').forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const passwordInput = form.querySelector('input[name="password"]');
      const submitBtn = form.querySelector('button[type="submit"]');
      const status = form.querySelector('.login-status');
      const password = passwordInput ? passwordInput.value : '';
      const redirectTarget = new URLSearchParams(window.location.search).get('redirect');
      const nextPath = redirectTarget && redirectTarget.startsWith('/') ? redirectTarget : sitePages.sermonArchivePage;

      if (submitBtn) submitBtn.disabled = true;
      if (status) {
        status.textContent = '正在驗證密碼…';
        status.classList.remove('is-error');
        status.classList.add('is-visible');
      }

      try {
        const response = await fetch('/api/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ password }),
        });
        const contentType = response.headers.get('content-type') || '';
        const isJson = contentType.includes('application/json');
        const data = isJson ? await response.json().catch(() => null) : null;

        if (!isJson || !data || response.status === 404 || response.status === 405) {
          memberAuthState = false;
          if (submitBtn) submitBtn.disabled = false;
          if (status) {
            status.textContent =
              '伺服器驗證功能（/api/auth）尚未啟用。請確認 GitHub 根目錄包含 wrangler.jsonc 與 src/worker.js（Cloudflare Workers）或 functions/ 資料夾（Cloudflare Pages）。';
            status.classList.add('is-visible', 'is-error');
          }
          return;
        }

        if (!response.ok || data.authenticated !== true) {
          memberAuthState = false;
          if (submitBtn) submitBtn.disabled = false;
          if (status) {
            status.textContent = data?.error || '密碼不正確，請再試或向幹事查詢。';
            status.classList.add('is-visible', 'is-error');
          }
          if (passwordInput) {
            passwordInput.focus();
            passwordInput.select();
          }
          return;
        }

        memberAuthState = true;
        if (status) {
          status.textContent = '驗證成功，正在前往講道錄音檔案…';
          status.classList.remove('is-error');
          status.classList.add('is-visible');
        }
        navigate(nextPath);
      } catch {
        if (submitBtn) submitBtn.disabled = false;
        if (status) {
          status.textContent = '無法連線至驗證伺服器，請稍後再試。';
          status.classList.add('is-visible', 'is-error');
        }
      }
    });
  });
}

function initArchiveLogout() {
  const logout = document.querySelector('#archive-logout');
  if (!logout) return;
  logout.addEventListener('click', async () => {
    logout.disabled = true;
    try {
      await fetch('/api/auth', { method: 'DELETE', credentials: 'same-origin' });
    } catch {
      // ignore network error on logout
    }
    memberAuthState = false;
    navigate(sitePages.sermons);
  });
}

function initSubpageHero() {
  const slides = [...document.querySelectorAll('.page-hero-slide')];
  const dots = [...document.querySelectorAll('.page-hero-dot')];
  if (!slides.length) return;
  let current = 0;
  const show = (index) => {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === current);
      slide.setAttribute('aria-hidden', String(i !== current));
    });
    dots.forEach((dot, i) => dot.classList.toggle('is-active', i === current));
  };
  dots.forEach((dot) => dot.addEventListener('click', () => show(Number(dot.dataset.pageGoTo))));
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    activeSlideTimer = window.setInterval(() => show(current + 1), 7000);
  }
}

/* ---------- Data Loading, Live CMS Hydration & Client-Side Router ---------- */

function scrollToHashOrTop(hash) {
  if (hash && hash.length > 1) {
    const target = document.querySelector(hash);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
      return;
    }
  }
  window.scrollTo({ top: 0, behavior: 'auto' });
}

async function renderRoute(
  fullUrl = window.location.pathname + window.location.search + window.location.hash,
  options = {},
) {
  const currentRenderId = ++routeRenderId;
  const preserveScroll = Boolean(options.preserveScroll);
  const parsed = new URL(fullUrl, window.location.origin);
  const path = normalizePath(parsed.pathname);

  if (path === '/') {
    renderHome();
    if (!preserveScroll) scrollToHashOrTop(parsed.hash);
    return;
  }

  try {
    const pages = sitePagesData;
    const dynamicPages = getDynamicCmsPages();
    const archivePage = {
      path: sitePages.sermonArchivePage,
      title: '講道錄音檔案',
      category: '講道錄音 · Sermons',
      content: [],
      links: [{ label: '講道錄音', path: sitePages.sermons }],
      sourceUrl: sitePages.sermonArchive,
    };
    const allPages = [...pages, ...dynamicPages, archivePage];

    if (path === sitePages.contentManagerLogin) {
      renderAdminLogin();
      if (!preserveScroll) scrollToHashOrTop(parsed.hash);
      return;
    }

    if (path === sitePages.contentManager) {
      if (!readAdminSession()) {
        navigate(`${sitePages.contentManagerLogin}?redirect=${encodeURIComponent(sitePages.contentManager)}`, true);
        return;
      }
      renderContentManager(allPages);
      if (!preserveScroll) scrollToHashOrTop(parsed.hash);
      return;
    }

    if (path === sitePages.sermonArchivePage) {
      let response;
      try {
        response = await fetch('/api/sermons', { credentials: 'same-origin', cache: 'no-store' });
      } catch {
        response = null;
      }
      if (currentRenderId !== routeRenderId) return;

      const contentType = response?.headers?.get('content-type') || '';
      const isJson = Boolean(response && contentType.includes('application/json'));
      const data = response && response.ok && isJson ? await response.json().catch(() => null) : null;

      if (!response || !response.ok || !isJson || !data || data.authenticated !== true || !Array.isArray(data.recordings)) {
        memberAuthState = false;
        navigate(`${sitePages.sermons}?redirect=${encodeURIComponent(sitePages.sermonArchivePage)}`, true);
        return;
      }
      if (currentRenderId !== routeRenderId) return;

      memberAuthState = true;
      renderSubpage(archivePage, allPages, data.recordings, data.source || 'fallback');
      if (!preserveScroll) scrollToHashOrTop(parsed.hash);
      return;
    }

    const fellowshipAlias = fellowshipByPath.get(path);
    const lookupPath = fellowshipAlias?.legacyPath || path;
    const matched = allPages.find((candidate) => normalizePath(candidate.path) === normalizePath(lookupPath));

    if (!matched) {
      const placeholderPage = !cmsState.loaded
        ? {
            path,
            title: '載入中…',
            category: '傳恩浸信會',
            content: ['正在從教會內容管理系統載入此頁面，請稍候…'],
            links: [],
            isLoading: true,
            hasOverride: true,
          }
        : {
            path,
            title: '找不到頁面',
            category: '頁面提示 · Notice',
            content: ['找不到此網址對應的頁面，可能已被移動、隱藏，或尚未在 Google Sheets 的「頁面內容」分頁中發佈。'],
            ctaLabel: '返回教會首頁',
            ctaUrl: '/',
            links: [],
            isNotFound: true,
            hasOverride: true,
          };
      renderSubpage(placeholderPage, allPages);
      if (!preserveScroll) scrollToHashOrTop(parsed.hash);
      return;
    }

    // Preserve canonical path for aliases like /團契小組/約書亞團
    const pageToRender = fellowshipAlias ? { ...matched, path: fellowshipAlias.path } : matched;
    renderSubpage(pageToRender.isDynamic ? pageToRender : applyStoredPageOverrides(pageToRender), allPages);
    if (!preserveScroll) scrollToHashOrTop(parsed.hash);
  } catch (error) {
    console.error('Unable to render church page', error);
    renderHome();
  }
}

async function loadLiveCmsContent(force = false) {
  try {
    const response = await fetch('/api/content', { cache: force ? 'no-store' : 'default' });
    const contentType = response.headers.get('content-type') || '';
    if (!response.ok || !contentType.includes('application/json')) {
      cmsState.loaded = true;
      if (document.querySelector('.is-cms-loading')) {
        renderRoute(window.location.pathname + window.location.search + window.location.hash, {
          preserveScroll: true,
        });
      }
      return;
    }
    const data = await response.json();

    cmsState.loaded = true;
    cmsState.configured = Boolean(data?.configured);
    cmsState.source = data?.source || 'defaults';
    cmsState.updatedAt = data?.updatedAt || null;
    cmsState.settings = data?.settings && typeof data.settings === 'object' ? data.settings : {};
    cmsState.news = Array.isArray(data?.news) ? data.news : [];
    cmsState.resources = Array.isArray(data?.resources) ? data.resources : [];
    cmsState.pages = Array.isArray(data?.pages) ? data.pages : [];

    const nextPagesMap = new Map();
    for (const page of cmsState.pages) {
      if (!page?.path) continue;
      nextPagesMap.set(canonicalContentPath(page.path), page);
      nextPagesMap.set(normalizePath(page.path), page);
    }
    cmsState.pagesByPath = nextPagesMap;

    const currentPath = normalizePath(window.location.pathname);
    const liveBadge = document.querySelector('#cms-live-badge');
    if (liveBadge) {
      const isLive = cmsState.source === 'google-sheets';
      liveBadge.classList.toggle('is-live', isLive);
      liveBadge.textContent = isLive
        ? 'Google Sheets 已連線'
        : '預設資料模式（尚未設定 GOOGLE_SHEET_ID）';
    }

    const activeTag = document.activeElement?.tagName;
    const isEditingForm = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';
    const isShowingLoading = Boolean(document.querySelector('.is-cms-loading'));
    if (
      !isEditingForm &&
      !force &&
      currentPath !== sitePages.contentManager &&
      (cmsState.source === 'google-sheets' || isShowingLoading)
    ) {
      renderRoute(window.location.pathname + window.location.search + window.location.hash, {
        preserveScroll: true,
      });
    }
  } catch {
    cmsState.loaded = true;
    if (document.querySelector('.is-cms-loading')) {
      renderRoute(window.location.pathname + window.location.search + window.location.hash, {
        preserveScroll: true,
      });
    }
  }
}

function navigate(href, replace = false) {
  const target = new URL(href, window.location.origin);
  const nextUrl = target.pathname + target.search + target.hash;
  if (replace) {
    window.history.replaceState({}, '', nextUrl);
  } else {
    window.history.pushState({}, '', nextUrl);
  }
  renderRoute(nextUrl);
}

// Intercept internal links for smooth instant SPA navigation
document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }
  const anchor = event.target.closest('a[href]');
  if (!anchor) return;
  if (anchor.target && anchor.target !== '_self') return;
  const rawHref = anchor.getAttribute('href');
  if (!rawHref || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:') || rawHref.startsWith('javascript:')) {
    return;
  }
  const url = new URL(anchor.href, window.location.origin);
  if (url.origin !== window.location.origin) return;

  // Same-page hash link
  if (normalizePath(url.pathname) === normalizePath(window.location.pathname) && url.hash) {
    event.preventDefault();
    window.history.pushState({}, '', url.pathname + url.search + url.hash);
    scrollToHashOrTop(url.hash);
    return;
  }

  event.preventDefault();
  navigate(url.pathname + url.search + url.hash);
});

window.addEventListener('popstate', () => {
  renderRoute();
});

renderRoute();
loadLiveCmsContent();
