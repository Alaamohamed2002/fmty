/* FMTY auth pages. Front end only: validation runs in the page, nothing is sent, stored or checked against accounts. */
(function () {
  'use strict';
  var root = document.documentElement, card = document.getElementById('card');
  var meta = document.getElementById('theme-color');
  function setTheme(t, persist) {
    root.dataset.theme = t;
    if (meta) meta.setAttribute('content', t === 'light' ? '#f4f5f7' : '#0b0c10');
    if (persist) { try { localStorage.setItem('fmty-theme', t); } catch (e) {} }
  }
  setTheme(root.dataset.theme, false);
  document.getElementById('theme-toggle').addEventListener('click', function () {
    setTheme(root.dataset.theme === 'light' ? 'dark' : 'light', true);
  });

  /* flip: both forms stay in the page, so whatever was typed is kept */
  var faces = { login: document.getElementById('face-login'), register: document.getElementById('face-register') };
  function show(mode, push) {
    card.dataset.mode = mode;
    Object.keys(faces).forEach(function (k) {
      var on = k === mode;
      faces[k].setAttribute('aria-hidden', on ? 'false' : 'true');
      if (on) faces[k].removeAttribute('inert'); else faces[k].setAttribute('inert', '');
    });
    document.title = 'FMTY — ' + (mode === 'login' ? 'دخول' : 'تسجيل');
    if (push && history.replaceState) history.replaceState(null, '', mode === 'login' ? 'login.html' : 'register.html');
    setTimeout(function () {
      var f = faces[mode].querySelector('input:not([type=radio])'); if (f) f.focus({ preventScroll: true });
    }, 320);
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-flip]'), function (b) {
    b.addEventListener('click', function () { show(b.dataset.flip, true); });
  });
  var pages = document.querySelector('.pages');
  function fit() { var f = faces[card.dataset.mode]; pages.style.height = f.offsetHeight + 'px'; }
  var _show = show;
  show = function (m, p) { _show(m, p); fit(); };
  show(card.dataset.mode, false);
  window.fitCard = fit;
  window.addEventListener('resize', fit);
  if (window.ResizeObserver) { var ro = new ResizeObserver(fit); ro.observe(faces.login); ro.observe(faces.register); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  /* show / hide password */
  Array.prototype.forEach.call(document.querySelectorAll('[data-eye]'), function (b) {
    b.addEventListener('click', function () {
      var i = b.parentNode.querySelector('input'), h = i.type === 'password';
      i.type = h ? 'text' : 'password';
      b.setAttribute('aria-label', h ? 'إخفاء الباسورد' : 'إظهار الباسورد');
    });
  });

  /* role */
  var sub = document.getElementById('role-sub');
  var subs = { student: 'طالب — عشان نجهّزلك أدوات المذاكرة والمراجعة.', teacher: 'مدرس — عشان نجهّزلك أدوات الشرح والتحضير.' };
  Array.prototype.forEach.call(document.querySelectorAll('input[name=role]'), function (r) {
    r.addEventListener('change', function () { sub.textContent = subs[r.value]; });
  });

  /* rules: each returns an error message, or '' when fine */
  var rules = {
    'l-email': function (v) { return !v ? 'اكتب إيميلك.' : (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'الإيميل ده مش مظبوط، راجع الكتابة.'); },
    'l-pw': function (v) { return v ? '' : 'اكتب الباسورد.'; },
    'r-name': function (v) { return v.trim().length >= 2 ? '' : 'اكتب اسمك، حرفين على الأقل.'; },
    'r-email': function (v) { return !v ? 'اكتب إيميلك.' : (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'الإيميل ده مش مظبوط، راجع الكتابة.'); },
    'r-pw': function (v) { return v.length >= 8 ? '' : 'الباسورد لازم يبقى ٨ حروف على الأقل.'; }
  };
  function check(input, force) {
    var field = input.closest('[data-field]'), msg = field.querySelector('.msg span:last-child');
    var e = rules[input.id](input.value);
    var touched = input.dataset.touched === '1' || force;
    field.classList.toggle('err', !!e && touched);
    field.classList.toggle('ok', !e && !!input.value);
    msg.textContent = (e && touched) ? e : '';
    input.setAttribute('aria-invalid', (e && touched) ? 'true' : 'false');
    if (window.fitCard) window.fitCard();
    return !e;
  }
  Object.keys(rules).forEach(function (id) {
    var i = document.getElementById(id);
    i.addEventListener('input', function () { if (i.dataset.touched === '1' || i.value.length > 2) i.dataset.touched = '1'; check(i); if (id === 'r-pw') strength(i.value); });
    i.addEventListener('blur', function () { if (i.value) i.dataset.touched = '1'; check(i); });
  });

  /* strength: length plus variety, shown as a thin gold line */
  var st = document.querySelector('[data-strength]');
  function strength(v) {
    var s = 0;
    if (v.length >= 8) s++; if (v.length >= 12) s++;
    if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++;
    if (/\d/.test(v)) s++; if (/[^A-Za-z0-9]/.test(v)) s++;
    if (!v) s = 0; else if (v.length < 8) s = Math.min(s, 1);
    var pct = [0, 20, 40, 62, 82, 100][s], w = !v ? '—' : s <= 1 ? 'ضعيف' : s <= 3 ? 'متوسط' : 'قوي';
    st.querySelector('.fill').style.width = pct + '%';
    st.querySelector('b').textContent = w;
  }

  /* submit: validate only, then say plainly that nothing is connected */
  function wire(formId) {
    var f = document.getElementById(formId), d = f.querySelector('.demo');
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var ok = true, first = null;
      Array.prototype.forEach.call(f.querySelectorAll('[data-field] input'), function (i) {
        i.dataset.touched = '1'; if (!check(i, true)) { ok = false; first = first || i; }
      });
      d.classList.toggle('show', ok); fit();
      if (first) first.focus();
    });
    f.addEventListener('input', function () { d.classList.remove('show'); fit(); });
  }
  wire('login-form'); wire('reg-form');
  Array.prototype.forEach.call(document.querySelectorAll('[data-soon]'), function (b) {
    b.addEventListener('click', function () { b.textContent = 'استرجاع الباسورد لسه مش متوصل.'; });
  });
})();
