/* ============================================================
   全站脚本（跨页面通用）
   1. 手机端菜单展开/收起
   2. Show More / Show Less 折叠
   3. 页面载入淡入动画
   ============================================================ */

// ---- 1. 手机端菜单 ----
const navToggle = document.getElementById('navToggle');
const navMenu   = document.getElementById('navMenu');

if (navToggle && navMenu) {
  navToggle.addEventListener('click', () => navMenu.classList.toggle('show'));
  navMenu.querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => navMenu.classList.remove('show'))
  );
}

// ---- 2. Show More / Show Less ----
document.querySelectorAll('.btn-expand').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.target);
    if (!target) return;
    const shown = target.classList.toggle('show');
    btn.textContent = shown ? 'Show Less' : 'Show More';
  });
});

// ---- 3. 页面载入淡入 ----
window.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.page, .hero').forEach(el => {
    el.style.opacity = '0';
    el.style.transition = 'opacity .4s ease';
    requestAnimationFrame(() => { el.style.opacity = '1'; });
  });
});

// ---- 4. Publications 排序切换（Sort by Type / Sort by Author） ----
(function initPublicationSorter() {
  const byTypeEl   = document.getElementById('pubByType');
  const byAuthorEl = document.getElementById('pubByAuthor');
  const sortBtns   = document.querySelectorAll('[data-pub-sort]');
  if (!byTypeEl || !byAuthorEl || !sortBtns.length) return;

  const TYPE_META = {
    journals:    { label: 'Journal',      badgeClass: 'blue',   priority: 1 },
    conferences: { label: 'Conference',   badgeClass: 'pink',   priority: 2 },
    chapters:    { label: 'Book Chapter', badgeClass: 'green',  priority: 3 },
    chinese:     { label: '中文发表',       badgeClass: 'yellow', priority: 4 },
  };

  function detectRole(item) {
    if (item.dataset.role) return item.dataset.role;
    const textEl = item.querySelector('.pub-text');
    if (textEl) {
      for (const node of textEl.childNodes) {
        if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) continue;
        if (node.nodeType === Node.ELEMENT_NODE && node.classList.contains('me')) {
          return 'first';
        }
        break;
      }
    }
    const badgesEl = item.querySelector('.pub-badges');
    if (badgesEl && /共同一作|co-first/i.test(badgesEl.textContent)) {
      return 'co-first';
    }
    return 'coauthor';
  }

  function detectYear(item) {
    if (item.dataset.year) return parseInt(item.dataset.year, 10) || 0;
    const text = item.querySelector('.pub-text')?.textContent || '';
    // Prefer parenthesized publication year like (2027) or (2025, December)
    const paren = text.match(/\((\d{4})[^)]*\)/);
    if (paren) return parseInt(paren[1], 10);
    // For Chinese citations (GB/T 7714), publication year appears at the end after journal title
    const years = text.match(/(?:19|20)\d{2}/g);
    return years && years.length ? parseInt(years[years.length - 1], 10) : 0;
  }

  function buildAuthorView() {
    if (byAuthorEl.dataset.built === '1') return;

    const firstGroup = [];
    const coauthorGroup = [];

    byTypeEl.querySelectorAll('section.section').forEach(section => {
      const meta = TYPE_META[section.id] || { label: 'Other', badgeClass: '', priority: 9 };
      section.querySelectorAll('.pub-item').forEach((item, idx) => {
        const role = detectRole(item);
        const year = detectYear(item);
        const entry = { item, role, year, meta, idx };
        if (role === 'first' || role === 'co-first') {
          firstGroup.push(entry);
        } else {
          coauthorGroup.push(entry);
        }
      });
    });

    const sortEntries = (a, b) => {
      if (b.year !== a.year) return b.year - a.year;
      if (a.meta.priority !== b.meta.priority) return a.meta.priority - b.meta.priority;
      return a.idx - b.idx;
    };
    firstGroup.sort(sortEntries);
    coauthorGroup.sort(sortEntries);

    const makeSection = (id, icon, titleEn, titleCn, entries) => {
      const sec = document.createElement('section');
      sec.className = 'section';
      sec.id = id;

      const h2 = document.createElement('h2');
      h2.className = 'section-title';
      h2.innerHTML = `<img src="${icon}" alt="">${titleEn} <span class="cn">${titleCn} · ${entries.length} 篇</span>`;
      sec.appendChild(h2);

      const ol = document.createElement('ol');
      ol.className = 'pub-list';

      entries.forEach(({ item, meta }) => {
        const clone = item.cloneNode(true);
        let badges = clone.querySelector('.pub-badges');
        if (!badges) {
          badges = document.createElement('div');
          badges.className = 'pub-badges';
          clone.appendChild(badges);
        }
        const typeBadge = document.createElement('span');
        typeBadge.className = `badge ${meta.badgeClass}`.trim();
        typeBadge.textContent = meta.label;
        badges.insertBefore(typeBadge, badges.firstChild);
        ol.appendChild(clone);
      });

      sec.appendChild(ol);
      return sec;
    };

    byAuthorEl.innerHTML = '';
    byAuthorEl.appendChild(
      makeSection(
        'author-first',
        'images/doodles/sparkle.svg',
        'First &amp; Co-First Author',
        '第一作者 / 共同一作',
        firstGroup
      )
    );
    byAuthorEl.appendChild(
      makeSection(
        'author-coauthor',
        'images/doodles/book.svg',
        'Co-authored Publications',
        '合作发表',
        coauthorGroup
      )
    );
    byAuthorEl.dataset.built = '1';
  }

  function setSortMode(mode) {
    const isAuthor = mode === 'author';
    if (isAuthor) buildAuthorView();

    byTypeEl.classList.toggle('pub-view-hidden', isAuthor);
    byAuthorEl.classList.toggle('pub-view-hidden', !isAuthor);

    sortBtns.forEach(btn => {
      const active = btn.dataset.pubSort === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  sortBtns.forEach(btn => {
    btn.addEventListener('click', () => setSortMode(btn.dataset.pubSort));
  });

  // If user clicks a top category jump chip while in Author view, switch back to Type view smoothly
  document.querySelectorAll('[data-jump-type]').forEach(link => {
    link.addEventListener('click', () => {
      if (!byAuthorEl.classList.contains('pub-view-hidden')) {
        setSortMode('type');
      }
    });
  });
})();
