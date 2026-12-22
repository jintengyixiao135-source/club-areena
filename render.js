/* render.js — settings.js の値を index.html / pc.html に描画する(両ページ共通)
   読み込み順: settings.js → render.js → ページ内のスクリプト → motion.js
   HTML 側の目印:
     data-s="KEY[,KEY2]"   … 値を文字として入れる。配列は1要素1行。data-join で区切り(既定は改行)。
                              data-pre / data-suf で前後に文字を足す。値が空なら [data-row] ごと消す
     data-count-key="KEY"  … 数値を入れてカウントアップ対象にする(空なら [data-row] ごと消す)
     data-pairs="KEY"      … [項目, 値] の配列を <div><span/><span/></div> の行で並べる
     data-tel / data-dm / data-line / data-ig / data-map … 電話・DM・Instagram・地図のリンク
     data-cast="on|off"    … キャスト写真の表示可否で出し分け
     img[data-cast-src]    … キャスト写真。不可のときは data-alt-src(店内写真)に差し替え、無ければ消す */
(function () {
  'use strict';
  /* build_dist.py が dist では false に書き換える(?cast=1 プレビューを公開物で無効にする) */
  var ALLOW_CAST_PREVIEW = false;

  function get(k) {
    if (!/^[A-Z][A-Z0-9_]*$/.test(k)) return undefined;
    try { return (new Function('return typeof ' + k + '!=="undefined"?' + k + ':undefined'))(); }
    catch (e) { return undefined; }
  }
  function empty(v) {
    return v == null || v === '' || (typeof v === 'number' && isNaN(v)) || (Array.isArray(v) && v.length === 0);
  }
  function lines(v) {
    if (empty(v)) return [];
    return (Array.isArray(v) ? v : [v]).filter(function (x) { return !empty(x); }).map(String);
  }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function drop(el) { var r = el.closest('[data-row]') || el; if (r.parentNode) r.parentNode.removeChild(r); }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }
  function put(el, parts, join) {
    el.textContent = '';
    parts.forEach(function (p, i) {
      if (i) { if (join === 'br') el.appendChild(document.createElement('br')); else el.appendChild(document.createTextNode(join)); }
      el.appendChild(document.createTextNode(p));
    });
  }
  function mk(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  var TEL = get('TEL'), IG_ID = get('IG_ID'), SHOP = get('SHOP_NAME') || '';

  /* 文字 */
  $$('[data-s]').forEach(function (el) {
    var parts = [];
    el.getAttribute('data-s').split(',').forEach(function (k) { parts = parts.concat(lines(get(k.trim()))); });
    if (!parts.length) return drop(el);
    var join = el.hasAttribute('data-join') ? el.getAttribute('data-join') : 'br';
    if (el.hasAttribute('data-pre')) parts[0] = el.getAttribute('data-pre') + parts[0];
    if (el.hasAttribute('data-suf')) parts[parts.length - 1] += el.getAttribute('data-suf');
    put(el, parts, join);
  });

  /* カウントアップする数字 */
  $$('[data-count-key]').forEach(function (el) {
    var v = get(el.getAttribute('data-count-key'));
    if (empty(v) || isNaN(+v)) return drop(el);
    el.setAttribute('data-count', +v);
    el.textContent = fmt(v);
  });

  /* [項目, 値] の行 */
  $$('[data-pairs]').forEach(function (box) {
    var rows = (get(box.getAttribute('data-pairs')) || []).filter(function (r) { return r && !empty(r[0]) && !empty(r[1]); });
    if (!rows.length) return drop(box);
    box.textContent = '';
    rows.forEach(function (r) {
      var d = document.createElement('div');
      d.appendChild(mk('span', '', r[0])); d.appendChild(mk('span', '', r[1]));
      box.appendChild(d);
    });
  });

  /* 数字の帯 */
  $$('[data-facts]').forEach(function (box) {
    var facts = (get('FACTS') || []).filter(function (f) { return f && !empty(f.num); });
    if (!facts.length) return drop(box);
    box.textContent = '';
    facts.forEach(function (f, i) {
      var d = mk('div', 'rv'); if (i) d.style.setProperty('--i', i);
      var b = document.createElement('b');
      if (f.count && !isNaN(+f.num)) { var s = mk('span', '', fmt(f.num)); s.setAttribute('data-count', +f.num); b.appendChild(s); }
      else b.appendChild(document.createTextNode(String(f.num)));
      if (!empty(f.unit)) b.appendChild(mk('small', '', f.unit));
      d.appendChild(b);
      if (!empty(f.label)) d.appendChild(mk('span', 't', f.label));
      box.appendChild(d);
    });
  });

  /* Q&A */
  $$('[data-qa]').forEach(function (box) {
    var qa = (get('QA') || []).filter(function (x) { return x && !empty(x.q) && !empty(x.a); });
    var ans = document.getElementById('ans');
    if (!qa.length) { $$('[data-qa-row]').forEach(function (e) { e.parentNode && e.parentNode.removeChild(e); }); return; }
    box.textContent = '';
    qa.forEach(function (x, i) {
      var b = mk('button', '', x.q); b.type = 'button';
      b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      b.setAttribute('data-a', x.a);
      box.appendChild(b);
    });
    if (ans) ans.textContent = qa[0].a;
  });

  /* グループの店舗 */
  $$('[data-group-stores]').forEach(function (ul) {
    var st = (get('GROUP_STORES') || []).filter(function (s) { return s && !empty(s.name); });
    if (empty(get('GROUP_NAME')) || !st.length) return drop(ul);
    ul.textContent = '';
    st.forEach(function (s) {
      var li = document.createElement('li');
      li.appendChild(mk('span', 'nm', s.name));
      if (!empty(s.area)) li.appendChild(mk('span', 'ar', s.area));
      if (s.name === SHOP) li.appendChild(mk('span', 'here', 'このお店'));
      if (!empty(s.url) && /^https?:\/\//.test(s.url)) {
        var a = mk('a', 'go', '店舗サイト →'); a.href = s.url; a.target = '_blank'; a.rel = 'noopener';
        li.appendChild(a);
      }
      ul.appendChild(li);
    });
  });
  if (empty(get('GROUP_NAME'))) $$('[data-group]').forEach(drop);

  /* 連絡先リンク */
  $$('[data-tel]').forEach(function (a) {
    if (empty(TEL)) return drop(a);
    a.href = 'tel:' + TEL;
    if (a.hasAttribute('data-tel-text')) a.textContent = get('TEL_DISPLAY') || TEL;
  });
  $$('[data-dm]').forEach(function (a) { if (empty(IG_ID)) return drop(a); a.href = 'https://ig.me/m/' + IG_ID; });
  /* LINE: LINE_URL が空、または https でなければボタンごと出さない(2026-12-11) */
  var LINE_URL = get('LINE_URL');
  $$('[data-line]').forEach(function (a) { if (empty(LINE_URL) || !/^https:\/\//.test(LINE_URL)) return drop(a); a.href = LINE_URL; });
  $$('[data-ig]').forEach(function (a) {
    if (empty(IG_ID)) return drop(a);
    a.href = 'https://www.instagram.com/' + IG_ID + '/';
    if (a.hasAttribute('data-ig-text')) a.textContent = '@' + IG_ID + ' を見る →';
  });
  $$('[data-map]').forEach(function (a) {
    var ad = get('ADDRESS'); if (empty(ad)) return drop(a);
    a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ad);
  });
  var PERMIT = get('PERMIT'), pm = document.getElementById('permit');
  if (pm && !empty(PERMIT)) { pm.textContent = '風俗営業許可：' + PERMIT; pm.hidden = false; }
  if (SHOP) $$('img.logo[alt]:not([alt=""]), a.lg[aria-label]').forEach(function (e) {
    e.hasAttribute('aria-label') ? e.setAttribute('aria-label', SHOP) : e.setAttribute('alt', SHOP);
  });

  /* キャスト写真の安全スイッチ */
  var castOk = get('CAST_PHOTO_OK') === true ||
    (ALLOW_CAST_PREVIEW && /(?:^|[?&])cast=1(?:&|$)/.test(location.search.slice(1)));
  document.documentElement.classList.toggle('nocast', !castOk);
  $$('[data-cast]').forEach(function (el) {
    if ((el.getAttribute('data-cast') === 'on') !== castOk) el.parentNode && el.parentNode.removeChild(el);
  });
  $$('img[data-cast-src]').forEach(function (img) {
    if (castOk) { img.src = img.getAttribute('data-cast-src'); return; }
    var alt = img.getAttribute('data-alt-src');
    if (alt) { img.src = alt; if (img.alt) img.alt = img.getAttribute('data-alt-alt') || '店内'; }
    else { var w = img.closest('[data-cast-only]') || img; w.parentNode && w.parentNode.removeChild(w); }
  });
  $$('[data-rail]').forEach(function (rail) {
    var list = (get(castOk ? 'CAST_PHOTOS' : 'STORE_PHOTOS') || []).filter(function (p) { return p && p.src; });
    rail.textContent = '';
    list.forEach(function (p) {
      var f = document.createElement('figure'); if (p.wide) f.className = 'wide';
      var im = document.createElement('img');
      im.src = p.src; im.alt = p.alt || (castOk ? 'キャスト' : '店内'); im.loading = 'lazy';
      f.appendChild(im); rail.appendChild(f);
    });
  });
  /* 中身が全部消えた入れ物は枠ごと消す */
  $$('[data-hide-empty]').forEach(function (el) { if (!el.children.length) drop(el); });

  if (castOk && get('CAST_PHOTO_OK') !== true) {
    var tag = mk('div', '', 'プレビュー: キャスト写真を表示中(?cast=1)');
    tag.style.cssText = 'position:fixed;left:8px;top:8px;z-index:400;background:#e25cc9;color:#fff;font:700 11px/1.6 sans-serif;padding:3px 10px;border-radius:4px;pointer-events:none';
    document.body.appendChild(tag);
  }
})();
