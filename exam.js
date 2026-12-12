/* FMTY — اعمل امتحان / Make an exam: interactive front end, no dependencies.
   DEMO ONLY by default: questions come from a fixed example bank, files are read in the
   browser and never leave it, nothing is stored.
   INTEGRATION: set window.FMTY_EXAM_CONFIG = { generate(req) -> Promise<questions> } before this
   script loads; when `generate` is given the demo notices are removed.
   req = { source:{title,meta,kind}, types:{mcq,tf,fill}, count, level:'easy'|'medium'|'hard' }
   question = {id, type:'mcq'|'tf'|'fill', text, options?:[4], answer:number|boolean|string}
   LANGUAGE: follows the site's switch. Preference key `fmty-lang` ('ar'|'en'), <html lang/dir>
   updated, and an `fmty:lang` event fired on document. The exam paper's own text (the lesson and
   the questions) is content, not interface: it keeps its own direction. */
(function () {
  'use strict';
  var cfg = window.FMTY_EXAM_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var view = $('#view'), root = document.documentElement;

  /* ---------- language ---------- */
  var LANG_KEY = 'fmty-lang';
  function readLang() {
    try { var v = localStorage.getItem(LANG_KEY); if (v === 'ar' || v === 'en') return v; } catch (e) {}
    return root.lang === 'en' ? 'en' : 'ar';
  }
  var LANG = readLang();
  var STR = {
    ar: {
      back: 'الأدوات', langLabel: 'تغيير اللغة', themeLabel: 'تبديل الوضع',
      demoTitle: 'نسخة تجريبية.', demoBody: ' الأسئلة اللي بتظهر جاية من مثال جاهز، مش من ملفك. النسخة دي مش بتقرا الملف اللي تختاريه ولا بترفعه، ومفيش حاجة بتتحفظ بعد ما تقفل الصفحة.',
      entryH1: 'اعمل امتحان.', entrySub: 'امتحان من درس شرحته، على قد مستوى العيال اللي عندك.',
      fromSavedT: 'من ملخص جاهز', fromSavedD: 'اختاري ملخص من «ملخصاتي» وأنا أطلع منه الأسئلة',
      uploadNewT: 'ارفع درس جديد', uploadNewD: 'صوّر صفحة أو ارفع PDF، زي «لخصلي»',
      demoHint: 'أسئلة تجريبية من مثال جاهز، مش من درسك', demoHintShort: 'أمثلة تجريبية بمحتوى مش حقيقي',
      pickH1: 'اختاري الدرس.', pickSub: 'الملخصات اللي حفظتيها في «لخصلي».',
      upH1: 'ارفع الدرس.', upSub: 'صوّر الصفحة أو ارفع صور أو PDF، وأنا أطلع منه الأسئلة.',
      camT: 'صوّر صفحة', camD: 'افتح الكاميرا وصوّر من الكتاب',
      imgT: 'ارفع صور', imgD: 'من الاستوديو، كام صفحة مع بعض',
      pdfT: 'ارفع PDF', pdfD: 'وتختار الصفحات اللي عايزها',
      paste: 'أو الصق النص بتاعك', txtLabel: 'نص الدرس', txtPh: 'الصق نص الدرس هنا',
      cont: 'كمّل', remove: 'شيل الملف',
      upNote: 'النسخة دي مش بتقرا الملف: الأسئلة بتطلع من مثال جاهز، والملف بيفضل على جهازك.',
      fileFromDevice: 'ملف من جهازك', filePDF: 'PDF', fileImgOne: 'صورة', fileImgs: function (n) { return n + ' صور'; }, fileCam: 'صورة من الكاميرا', pastedTitle: 'نص ملصوق', pastedMeta: 'نص من عندك',
      setH1: 'ظبط الامتحان.', setSub: 'اختاري نوع الأسئلة وعددها ومستواها.',
      typesLabel: 'نوع الأسئلة', typesCount: function (n) { return n + ' مختارة'; },
      mcq: 'اختيار من متعدد', tf: 'صح أو غلط', fill: 'أكمل الفراغ',
      mcqLow: 'اختيار من متعدد', tfLow: 'صح أو غلط', fillLow: 'أكمل الفراغ',
      mcqD: '٤ اختيارات، وإجابة واحدة صح', tfD: 'جملة والطالب يحدد', fillD: 'جملة ناقصة كلمة',
      countLabel: 'عدد الأسئلة',
      alloc: function (s) { return 'هنوزّعهم: ' + s + '.'; }, pickOne: 'اختاري نوع واحد على الأقل.',
      joinAnd: ' و',
      lvlLabel: 'مستوى الامتحان', easy: 'سهل', medium: 'متوسط', hard: 'صعب',
      easyD: 'سؤال مباشر على اللي اتشرح.', mediumD: 'مسألة على نفس الفكرة اللي اتشرحت، مش سؤال مباشر.', hardD: 'سؤال بيربط خطوتين من اللي اتعلموه.',
      makeExam: 'اعمل الامتحان',
      genH1: 'بجهّز الأسئلة…', genSub: 'ثواني.', genLine: function (n, lvl) { return 'بكتب ' + n + ' أسئلة على مستوى ' + lvl; },
      revH1: 'راجع الأسئلة.', revSub: 'الأسئلة زي ما هتطلع للعيال، من غير إجابات. عدّلي أي سؤال مش عاجبك.',
      edit: 'عدّل', add: '+ زوّد سؤال بنفسك', approve: 'اعتمد الامتحان',
      revNote: 'الإجابات مش ظاهرة هنا. بعد الاعتماد تطلعلك ورقة الأسئلة PDF، ونموذج الإجابة في ملف لوحده تختاري تنزّليه.',
      fText: 'نص السؤال', fOpts: 'الاختيارات، وعلّمي الإجابة الصح', fAns: 'الإجابة الصح', fMissing: 'الكلمة الناقصة',
      save: 'حفظ', cancel: 'إلغاء', del: 'امسح السؤال', delConfirm: 'تمسح السؤال ده؟',
      errText: 'اكتب نص السؤال الأول.', errOpts: 'كل الاختيارات لازم تكون مكتوبة.', errAns: 'اكتب الكلمة الناقصة.', savedMsg: 'اتحفظ',
      approvedBadge: 'معتمد', doneH1: 'الامتحان جاهز للطبع.', doneSub: function (n, lvl) { return n + ' أسئلة · ' + lvl; },
      dlExam: 'نزّل الامتحان PDF', dlExamD: 'ورقة الأسئلة بس، من غير إجابات',
      dlKey: 'نزّل نموذج الإجابة PDF', dlKeyD: 'الإجابات في ملف لوحده، اختياري',
      doneNote: 'ورقة الأسئلة بتنزل من غير إجابات، ونموذج الإجابة ملف تاني. تقدري تبعتي الأول للعيال وتسيبي التاني ليكي.',
      editQs: 'عدّل الأسئلة', again: 'امتحان تاني',
      toastExam: 'ورقة الأسئلة بتنزل', toastKey: 'نموذج الإجابة بينزل', toastErr: 'مقدرناش نجهّز الملف، جرّبي تاني',
      errH1: 'حصلت مشكلة.', errSub: 'جرّبي تاني بعد شوية.', backBtn: 'رجوع', noQs: 'مفيش أسئلة، جرّبي تاني',
      pdfExamLabel: 'ورقة الأسئلة', pdfKeyLabel: 'نموذج الإجابة', pdfAnswers: 'الإجابات الصحيحة',
      pdfPage: function (p, t) { return 'صفحة ' + p + ' من ' + t; }, pdfDemo: 'نسخة تجريبية · FMTY',
      fileBase: 'امتحان', fileKey: 'نموذج-الإجابة-',
      letters: ['أ', 'ب', 'ج', 'د'], tfTrue: 'صح', tfFalse: 'غلط', tfBoxes: '( صح / غلط )'
    },
    en: {
      back: 'Tools', langLabel: 'Change language', themeLabel: 'Toggle theme',
      demoTitle: 'Demo version.', demoBody: ' The questions come from a ready example, not your file. This version does not read or upload the file you pick, and nothing is kept after you close the page.',
      entryH1: 'Make an exam.', entrySub: 'An exam from a lesson you taught, at the level your students are at.',
      fromSavedT: 'From a saved summary', fromSavedD: 'Pick one from My summaries and I will write the questions',
      uploadNewT: 'Upload a new lesson', uploadNewD: 'Photo or PDF, same as لخصلي',
      demoHint: 'Example questions from a ready sample, not your lesson', demoHintShort: 'Demo examples, not real content',
      pickH1: 'Pick the lesson.', pickSub: 'The summaries you saved in لخصلي.',
      upH1: 'Upload the lesson.', upSub: 'Photograph the page or upload images or a PDF, and I will write the questions from it.',
      camT: 'Take a photo', camD: 'Open the camera and photograph the book',
      imgT: 'Upload images', imgD: 'From your library, several pages at once',
      pdfT: 'Upload a PDF', pdfD: 'And pick the pages you want',
      paste: 'Or paste your text', txtLabel: 'Lesson text', txtPh: 'Paste the lesson text here',
      cont: 'Continue', remove: 'Remove the file',
      upNote: 'This version does not read the file: the questions come from a ready sample, and the file stays on your device.',
      fileFromDevice: 'A file from your device', filePDF: 'PDF', fileImgOne: 'Image', fileImgs: function (n) { return n + ' images'; }, fileCam: 'Photo from the camera', pastedTitle: 'Pasted text', pastedMeta: 'Text from you',
      setH1: 'Set up the exam.', setSub: 'Choose the question types, how many, and the level.',
      typesLabel: 'Question types', typesCount: function (n) { return n + ' selected'; },
      mcq: 'Multiple choice', tf: 'True or false', fill: 'Fill in the blank',
      mcqLow: 'multiple choice', tfLow: 'true or false', fillLow: 'fill in the blank',
      mcqD: '4 options, one correct', tfD: 'A statement the student judges', fillD: 'A sentence missing one word',
      countLabel: 'Number of questions',
      alloc: function (s) { return 'Split: ' + s + '.'; }, pickOne: 'Choose at least one type.',
      joinAnd: ' and ',
      lvlLabel: 'Exam level', easy: 'Easy', medium: 'Medium', hard: 'Hard',
      easyD: 'A direct question about what was taught.', mediumD: 'A problem on the same idea, not a direct question.', hardD: 'A question that joins two steps.',
      makeExam: 'Make the exam',
      genH1: 'Writing the questions…', genSub: 'One moment.', genLine: function (n, lvl) { return 'Writing ' + n + ' questions at ' + lvl + ' level'; },
      revH1: 'Review the questions.', revSub: 'The questions as your students will see them, without answers. Edit anything you do not like.',
      edit: 'Edit', add: '+ Add a question yourself', approve: 'Approve the exam',
      revNote: 'Answers are not shown here. After you approve, you get the question paper as a PDF, and the answer key in a separate file you choose to download.',
      fText: 'Question text', fOpts: 'The options, mark the correct one', fAns: 'Correct answer', fMissing: 'The missing word',
      save: 'Save', cancel: 'Cancel', del: 'Delete this question', delConfirm: 'Delete this question?',
      errText: 'Write the question first.', errOpts: 'Every option needs text.', errAns: 'Write the missing word.', savedMsg: 'Saved',
      approvedBadge: 'Approved', doneH1: 'Ready to print.', doneSub: function (n, lvl) { return n + ' questions · ' + lvl; },
      dlExam: 'Download the exam PDF', dlExamD: 'The question paper only, no answers',
      dlKey: 'Download the answer key PDF', dlKeyD: 'Answers in a separate file, optional',
      doneNote: 'The question paper downloads without answers, and the key is a separate file. Send the first to your students and keep the second.',
      editQs: 'Edit the questions', again: 'New exam',
      toastExam: 'Downloading the question paper', toastKey: 'Downloading the answer key', toastErr: 'Could not build the file, try again',
      errH1: 'Something went wrong.', errSub: 'Try again in a moment.', backBtn: 'Back', noQs: 'No questions came back, try again',
      pdfExamLabel: 'Question paper', pdfKeyLabel: 'Answer key', pdfAnswers: 'Answers',
      pdfPage: function (p, t) { return 'Page ' + p + ' of ' + t; }, pdfDemo: 'Demo · FMTY',
      fileBase: 'exam-', fileKey: 'answer-key-',
      letters: ['A', 'B', 'C', 'D'], tfTrue: 'True', tfFalse: 'False', tfBoxes: '( True / False )'
    }
  };
  function t(k) { var d = STR[LANG] || STR.ar; return d[k] != null ? d[k] : STR.ar[k]; }
  function num(n) { return LANG === 'ar' ? String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }) : String(n); }

  function applyLang() {
    root.lang = LANG; root.dir = LANG === 'en' ? 'ltr' : 'rtl';
    document.title = 'FMTY — ' + (LANG === 'en' ? 'Make an exam' : 'اعمل امتحان');
    $$('[data-i18n]').forEach(function (el) { var v = t(el.getAttribute('data-i18n')); if (typeof v === 'string') el.textContent = v; });
    var lt = $('#lang-toggle'); if (lt) lt.setAttribute('aria-label', t('langLabel'));
    var tt = $('#theme-toggle'); if (tt) tt.setAttribute('aria-label', t('themeLabel'));
    var dn = $('#demo-note');
    if (dn && !isDemo) { dn.remove(); }
    else if (dn) { dn.innerHTML = '<b>' + t('demoTitle') + '</b>' + t('demoBody'); }
  }
  function setLang(l) {
    LANG = (l === 'en') ? 'en' : 'ar';
    try { localStorage.setItem(LANG_KEY, LANG); } catch (e) {}
    applyLang();
    document.dispatchEvent(new CustomEvent('fmty:lang', { detail: { lang: LANG } }));
    route();
  }

  /* ---------- theme ---------- */
  function setTheme(th, persist) { root.dataset.theme = th; var m = $('#theme-color'); if (m) m.setAttribute('content', th === 'light' ? '#f4f5f7' : '#0b0c10'); if (persist) { try { localStorage.setItem('fmty-theme', th); } catch (e) {} } }
  setTheme(root.dataset.theme, false);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(msg) { var el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = msg; document.body.appendChild(el); setTimeout(function () { el.remove(); }, 2600); }
  var ICON = {
    pen: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4l10-10a2.5 2.5 0 0 0-3.5-3.5L4.5 16.5Z"/></svg>',
    down: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m-4-4 4 4 4-4M5 20h14"/></svg>',
    key: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="12" r="3.5"/><path d="M11.5 12H20m-3 0v3"/></svg>',
    lft: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
    arr: '<svg class="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg>',
    mark: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z"/></svg>',
    pdf: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Zm0 0v5h5M9 13h6m-6 4h4"/></svg>',
    cam: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.5-2h7L17 8h3v11H4Z"/><circle cx="12" cy="13" r="3.6"/></svg>',
    img: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/></svg>',
    chk: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 13 4 4L19 7"/></svg>',
    x: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };
  var TYPE_ORDER = ['mcq', 'tf', 'fill'];

  /* ---------- demo bank (fictional example content; lesson text keeps its own language) ---------- */
  var BANK = {
    mcq: [
      { lv: 1, text: 'إيه الغاز اللي النبات بياخده من الهوا عشان يعمل الغذاء؟', options: ['الأكسجين', 'ثاني أكسيد الكربون', 'النيتروجين', 'بخار الماء'], answer: 1 },
      { lv: 1, text: 'إيه اللون اللي بيديه الكلوروفيل للورقة؟', options: ['أخضر', 'أصفر', 'أحمر', 'بنفسجي'], answer: 0 },
      { lv: 2, text: 'فين بيحصل البناء الضوئي جوه ورقة النبات؟', options: ['البلاستيدات الخضراء', 'النواة', 'الجذور', 'الساق'], answer: 0 },
      { lv: 2, text: 'إيه اللي بينقل الماء من الجذور لباقي أجزاء النبات؟', options: ['الخشب', 'اللحاء', 'الكلوروفيل', 'الثغور'], answer: 0 },
      { lv: 2, text: 'الجلوكوز اللي النبات بيعمله بيتخزن في صورة إيه؟', options: ['نشا', 'بروتين', 'دهون', 'ماء'], answer: 0 },
      { lv: 3, text: 'لو نبات سقيناه ماء وحطيناه في الضلمة، إيه اللي هيحصل للبناء الضوئي؟', options: ['هيقف لغياب الضوء', 'هيزيد', 'هيفضل زي ما هو', 'هيبقى أسرع'], answer: 0 },
      { lv: 3, text: 'ليه الورقة بتطلع أكسجين في النهار بس تقريبًا؟', options: ['لأن ضوء الشمس لازم لعملية البناء الضوئي', 'لأن الورقة بتقفل بالليل', 'لأن الأكسجين بيتبخر', 'لأن الجذور بترتاح بالليل'], answer: 0 }
    ],
    tf: [
      { lv: 1, text: 'النبات بياخد الأكسجين من الهوا في البناء الضوئي.', answer: false },
      { lv: 1, text: 'البناء الضوئي محتاج ضوء.', answer: true },
      { lv: 1, text: 'الكلوروفيل بيمتص ضوء الشمس.', answer: true },
      { lv: 2, text: 'الماء بيوصل للورقة عن طريق الجذور والساق.', answer: true },
      { lv: 2, text: 'البناء الضوئي بيحصل في النواة.', answer: false },
      { lv: 3, text: 'النبات بيطلع أكسجين في النهار وفي الضلمة بنفس الكمية.', answer: false },
      { lv: 3, text: 'لو الضوء قل، كمية السكر اللي بتتعمل بتقل.', answer: true }
    ],
    fill: [
      { lv: 1, text: 'الغاز اللي النبات بياخده من الهوا اسمه …', answer: 'ثاني أكسيد الكربون' },
      { lv: 1, text: 'المكان اللي فيه الكلوروفيل جوه الخلية اسمه …', answer: 'البلاستيدات الخضراء' },
      { lv: 2, text: 'النبات بيصنع … في البناء الضوئي وبيستخدمه كغذاء.', answer: 'الجلوكوز' },
      { lv: 2, text: '… بتنقل الماء من الجذور للساق.', answer: 'الخشب' },
      { lv: 3, text: 'لو الضوء اتشال عن النبات، أول حاجة بتتأثر هي …', answer: 'عملية البناء الضوئي' }
    ]
  };
  var DEMO_SAVED = [
    { title: 'مثال: البناء الضوئي', meta: '٤ صفحات · متوسط · النهارده' },
    { title: 'مثال: الدورة الدموية', meta: '٥ صفحات · قصير · امبارح' },
    { title: 'مثال: قوانين نيوتن', meta: '٨ صفحات · مفصّل · من يومين' }
  ];

  /* ---------- state ---------- */
  var S = { src: null, types: { mcq: true, tf: true, fill: false }, count: 10, level: 'medium', qs: [], approved: false, edit: null, draft: null, err: '', busy: false, picked: null, pasted: '' };
  function openEdit(q) { S.draft = { text: q.text, options: q.options ? q.options.slice() : null, answer: q.answer }; S.edit = q.id; S.err = ''; }
  function closeEdit() { S.edit = null; S.draft = null; S.err = ''; }
  function selectedTypes() { return TYPE_ORDER.filter(function (k) { return S.types[k]; }); }
  function allocate(total, types) {
    var out = {}, base = Math.floor(total / types.length), rem = total % types.length;
    types.forEach(function (k, i) { out[k] = base + (i < rem ? 1 : 0); });
    return out;
  }
  function minCount() { return Math.max(1, selectedTypes().length); }
  function allocLine() {
    var types = selectedTypes();
    if (!types.length) return t('pickOne');
    var a = allocate(S.count, types);
    return t('alloc')(types.map(function (k) { return num(a[k]) + ' ' + t(k + 'Low'); }).join(t('joinAnd')));
  }
  /* letters and true/false words are printed on the paper, so they follow the question's
     own language, not the interface language. */
  function lettersFor(text) { return /[\u0600-\u06FF]/.test(String(text || '')) ? STR.ar.letters : STR.en.letters; }
  function tfWords(text) { return /[\u0600-\u06FF]/.test(String(text || '')) ? { t: 'صح', f: 'غلط', line: '( صح / غلط )' } : { t: 'True', f: 'False', line: '( True / False )' }; }
  function answerOf(q) {
    if (q.type === 'mcq') return lettersFor(q.text)[q.answer] + ') ' + q.options[q.answer];
    if (q.type === 'tf') { var w = tfWords(q.text); return q.answer ? w.t : w.f; }
    return q.answer;
  }

  /* ---------- generator ---------- */
  function demoGenerate(req) {
    return new Promise(function (res) {
      setTimeout(function () {
        var types = TYPE_ORDER.filter(function (k) { return req.types[k]; });
        var a = allocate(req.count, types), target = { easy: 1, medium: 2, hard: 3 }[req.level];
        var pools = {}, taken = {}, out = [], id = 0;
        types.forEach(function (k) {
          pools[k] = BANK[k].slice().sort(function (x, y) { return Math.abs(x.lv - target) - Math.abs(y.lv - target); });
          taken[k] = 0;
        });
        var left = req.count, guard = 0;
        while (left > 0 && guard++ < 500) {
          types.forEach(function (k) {
            if (left <= 0 || a[k] <= 0) return;
            var pool = pools[k], q = pool[taken[k] % pool.length];
            taken[k]++; a[k]--; left--; id++;
            out.push({ id: 'q' + id, type: k, text: q.text, options: q.options ? q.options.slice() : null, answer: q.answer });
          });
        }
        res(out);
      }, 850);
    });
  }
  var generate = cfg.generate || demoGenerate;
  var isDemo = !cfg.generate;

  /* ---------- view helpers ---------- */
  function setView(html) { view.innerHTML = '<div class="view">' + html + '</div>'; }
  function head(h, s) { return '<div class="tag">' + (LANG === 'en' ? 'Make an exam' : 'عمل امتحان') + '</div><h1>' + esc(h) + '</h1><p class="sub">' + esc(s) + '</p>'; }
  function hint(txt) { return '<p class="hint">' + esc(txt) + '</p>'; }
  function demoHint() { return isDemo ? hint(t('demoHint')) : ''; }

  function vEntry() {
    setView(head(t('entryH1'), t('entrySub')) +
      '<div class="card"><div class="opts">' +
      '<button class="opt main" type="button" data-go="pick"><span class="oi">' + ICON.mark + '</span><span><b>' + esc(t('fromSavedT')) + '</b><span class="d">' + esc(t('fromSavedD')) + '</span></span></button>' +
      '<button class="opt" type="button" data-go="upload"><span class="oi">' + ICON.pdf + '</span><span><b>' + esc(t('uploadNewT')) + '</b><span class="d">' + esc(t('uploadNewD')) + '</span></span></button>' +
      '</div></div>' + (isDemo ? hint(t('demoHintShort')) : ''));
  }

  function vPick() {
    setView(head(t('pickH1'), t('pickSub')) +
      '<div class="card list" style="padding:6px 16px">' +
      DEMO_SAVED.map(function (x, i) {
        return '<button class="item" type="button" data-pick="' + i + '"><span class="oi">' + ICON.mark + '</span><span style="flex:1;min-width:0"><b>' + esc(x.title) + '</b><small>' + esc(x.meta) + '</small></span><span class="chev">' + ICON.lft + '</span></button>';
      }).join('') + '</div>' + (isDemo ? hint(t('demoHintShort')) : ''));
  }

  function vUpload() {
    var chosen = S.picked;
    setView(head(t('upH1'), t('upSub')) +
      '<div class="card">' +
      (chosen
        ? '<div class="src" style="margin-bottom:12px"><span class="oi">' + ICON.pdf + '</span><span style="flex:1;min-width:0"><b>' + esc(chosen.name) + '</b><small>' + esc(chosen.meta) + '</small></span><button class="x" type="button" data-act="unpick" aria-label="' + esc(t('remove')) + '">' + ICON.x + '</button></div>'
        : '<div class="opts">' +
          '<label class="opt main"><span class="oi">' + ICON.cam + '</span><span><b>' + esc(t('camT')) + '</b><span class="d">' + esc(t('camD')) + '</span></span><input type="file" accept="image/*" capture="environment" data-file="cam" aria-label="' + esc(t('camT')) + '"></label>' +
          '<label class="opt"><span class="oi">' + ICON.img + '</span><span><b>' + esc(t('imgT')) + '</b><span class="d">' + esc(t('imgD')) + '</span></span><input type="file" accept="image/*" multiple data-file="img" aria-label="' + esc(t('imgT')) + '"></label>' +
          '<label class="opt"><span class="oi">' + ICON.pdf + '</span><span><b>' + esc(t('pdfT')) + '</b><span class="d">' + esc(t('pdfD')) + '</span></span><input type="file" accept="application/pdf,.pdf" data-file="pdf" aria-label="' + esc(t('pdfT')) + '"></label>' +
          '</div><button class="alt" type="button" data-act="paste">' + esc(t('paste')) + '</button>') +
      (S.pasted !== null && S.pasted !== '' ? '<label class="lbl" for="txt"><span>' + esc(t('txtLabel')) + '</span></label><textarea class="range" id="txt" placeholder="' + esc(t('txtPh')) + '">' + esc(S.pasted) + '</textarea>' : '') +
      '<button class="btn" type="button" data-act="usesrc"' + (chosen || (S.pasted || '').trim() ? '' : ' disabled') + '>' + esc(t('cont')) + ' ' + ICON.arr + '</button></div>' +
      (isDemo ? '<p class="note">' + esc(t('upNote')) + '</p>' : ''));
  }

  function vSetup() {
    var n = selectedTypes().length;
    setView(head(t('setH1'), t('setSub')) +
      '<div class="src" style="margin-bottom:16px"><span class="oi">' + ICON.mark + '</span><span><b>' + esc(S.src.title) + '</b><small>' + esc(S.src.meta) + '</small></span></div>' +
      '<div class="lbl"><span>' + esc(t('typesLabel')) + '</span><em>' + esc(t('typesCount')(num(n))) + '</em></div>' +
      TYPE_ORDER.map(function (k) {
        return '<button class="ck" type="button" role="checkbox" aria-checked="' + !!S.types[k] + '" data-type="' + k + '"><span class="bx">' + (S.types[k] ? '✓' : '') + '</span><span><b>' + esc(t(k)) + '</b><span class="d">' + esc(t(k + 'D')) + '</span></span></button>';
      }).join('') +
      '<div class="lbl"><span>' + esc(t('countLabel')) + '</span></div>' +
      '<div class="step"><button type="button" data-step="1"' + (S.count >= 30 ? ' disabled' : '') + ' aria-label="+">+</button><span id="cnt">' + num(S.count) + '</span><button type="button" data-step="-1"' + (S.count <= minCount() ? ' disabled' : '') + ' aria-label="−">−</button></div>' +
      '<p class="hint" style="text-align:start;margin-top:8px" id="alloc">' + esc(allocLine()) + '</p>' +
      '<div class="lbl"><span>' + esc(t('lvlLabel')) + '</span></div>' +
      '<div class="seg" role="group" aria-label="' + esc(t('lvlLabel')) + '">' +
      ['easy', 'medium', 'hard'].map(function (k) { return '<button type="button" data-level="' + k + '" aria-pressed="' + (S.level === k) + '">' + esc(t(k)) + '</button>'; }).join('') + '</div>' +
      '<p class="hint" style="text-align:start;margin-top:8px" id="lvld">' + esc(t(S.level) + ': ' + t(S.level + 'D')) + '</p>' +
      '<button class="btn" type="button" data-act="generate"' + (n ? '' : ' disabled') + '>' + esc(t('makeExam')) + ' ' + ICON.arr + '</button>' +
      (isDemo ? hint(t('demoHintShort')) : ''));
  }

  function vGen() {
    setView(head(t('genH1'), t('genSub')) +
      '<div class="card"><div class="src" style="margin-bottom:14px"><span class="oi">' + ICON.mark + '</span><span><b>' + esc(S.src.title) + '</b><small>' + esc(S.src.meta) + '</small></span></div>' +
      '<div class="load" role="status" style="padding:18px 0 10px"><span class="spin"></span>' +
      '<span style="font-size:14px">' + esc(t('genLine')(num(S.count), t(S.level))) + '</span>' +
      '<span style="font-size:12px;color:var(--faint)">' + esc(allocLine()) + '</span></div></div>');
  }

  function editForm(q) {
    var d = S.draft || q;
    var body = '<div class="edit" data-editing="' + esc(q.id) + '">' +
      '<label for="etext">' + esc(t('fText')) + '</label><textarea id="etext">' + esc(d.text) + '</textarea>';
    if (q.type === 'mcq') {
      body += '<label>' + esc(t('fOpts')) + '</label>' + d.options.map(function (o, i) {
        return '<div class="ropt"><button type="button" class="rd" data-ans="' + i + '" aria-pressed="' + (d.answer === i) + '" aria-label="' + esc(t('fAns') + ' ' + t('letters')[i]) + '">' + t('letters')[i] + '</button><input type="text" data-opt="' + i + '" value="' + esc(o) + '" aria-label="' + esc(t('letters')[i]) + '"></div>';
      }).join('');
    } else if (q.type === 'tf') {
      body += '<label>' + esc(t('fAns')) + '</label><div class="acts" style="grid-template-columns:1fr 1fr">' +
        '<button type="button" class="btn ghost" data-tf="1" aria-pressed="' + (d.answer === true) + '" style="' + (d.answer === true ? 'border-color:var(--selb);background:var(--sel);color:var(--lt)' : '') + '">' + esc(t('tfTrue')) + '</button>' +
        '<button type="button" class="btn ghost" data-tf="0" aria-pressed="' + (d.answer === false) + '" style="' + (d.answer === false ? 'border-color:var(--selb);background:var(--sel);color:var(--lt)' : '') + '">' + esc(t('tfFalse')) + '</button></div>';
    } else {
      body += '<label for="eans">' + esc(t('fMissing')) + '</label><input type="text" id="eans" value="' + esc(d.answer) + '">';
    }
    body += (S.err ? '<p class="err">' + esc(S.err) + '</p>' : '') +
      '<div class="acts"><button type="button" class="btn" data-act="saveq">' + esc(t('save')) + '</button><button type="button" class="btn ghost" data-act="cancelq">' + esc(t('cancel')) + '</button></div>' +
      '<button class="alt" type="button" data-act="delq" style="color:var(--err)">' + esc(t('del')) + '</button></div>';
    return body;
  }

  function vReview() {
    var rows = S.qs.map(function (q, i) {
      if (S.edit === q.id) return editForm(q);
      return '<div class="rq"><span class="t">' + num(i + 1) + '</span><span class="bd">' + esc(q.text) + '<em>' + esc(t(q.type)) + '</em></span>' +
        '<button class="edt" type="button" data-edit="' + esc(q.id) + '">' + ICON.pen + ' ' + esc(t('edit')) + '</button></div>';
    }).join('');
    setView(head(t('revH1'), t('revSub')) +
      '<div class="card list" style="padding:6px 16px">' + rows + '</div>' +
      '<button class="addq" type="button" data-act="addq">' + esc(t('add')) + '</button>' +
      '<button class="btn" type="button" data-act="approve">' + esc(t('approve')) + ' ' + ICON.arr + '</button>' +
      '<p class="note">' + esc(t('revNote')) + '</p>' + demoHint());
    if (S.edit) { var ta = $('#etext'); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }
  }

  function vDone() {
    setView('<div style="display:flex;gap:8px;align-items:center;margin-top:8px"><span class="badge g">' + ICON.chk + ' ' + esc(t('approvedBadge')) + '</span></div>' +
      '<h1 style="margin-top:8px">' + esc(t('doneH1')) + '</h1>' +
      '<p class="sub">' + esc(t('doneSub')(num(S.qs.length), t(S.level))) + '</p>' +
      '<button class="dl pri" type="button" data-dl="exam"><span class="fi2">' + ICON.down + '</span><span><b>' + esc(t('dlExam')) + '</b><span class="d">' + esc(t('dlExamD')) + '</span></span><span class="go">' + ICON.lft + '</span></button>' +
      '<button class="dl" type="button" data-dl="key"><span class="fi2">' + ICON.key + '</span><span><b>' + esc(t('dlKey')) + '</b><span class="d">' + esc(t('dlKeyD')) + '</span></span><span class="go">' + ICON.lft + '</span></button>' +
      '<p class="note">' + esc(t('doneNote')) + '</p>' +
      '<div class="acts" style="margin-top:14px"><button class="btn ghost" type="button" data-act="backreview">' + esc(t('editQs')) + '</button><button class="btn ghost" type="button" data-act="again">' + esc(t('again')) + '</button></div>' + demoHint());
  }

  /* ---------- router ---------- */
  function route() {
    var r = location.hash.replace(/^#\/?/, '');
    S.err = '';
    if (r === 'pick') return vPick();
    if (r === 'upload') return vUpload();
    if (r === 'setup' && S.src) return vSetup();
    if (r === 'review' && S.qs.length) return vReview();
    if (r === 'done' && S.approved) return vDone();
    if (r !== '') { location.hash = '#/'; return; }
    vEntry();
  }
  window.addEventListener('hashchange', route);
  $('#theme-toggle').addEventListener('click', function () { setTheme(root.dataset.theme === 'light' ? 'dark' : 'light', true); });
  $('#lang-toggle').addEventListener('click', function () { setLang(LANG === 'en' ? 'ar' : 'en'); });

  /* ---------- events ---------- */
  view.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var d = b.dataset;
    if (d.go) { location.hash = '#/' + d.go; return; }
    if (d.pick != null) { var it = DEMO_SAVED[+d.pick]; S.src = { kind: 'summary', title: it.title, meta: it.meta }; S.qs = []; S.approved = false; location.hash = '#/setup'; return; }
    if (d.type) {
      S.types[d.type] = !S.types[d.type];
      if (!selectedTypes().length) S.types[d.type] = true;
      if (S.count < minCount()) S.count = minCount();
      return vSetup();
    }
    if (d.step) { S.count = Math.min(30, Math.max(minCount(), S.count + (+d.step))); return vSetup(); }
    if (d.level) { S.level = d.level; return vSetup(); }
    if (d.edit) { var qe = S.qs.filter(function (q) { return q.id === d.edit; })[0]; openEdit(qe); return vReview(); }
    if (d.ans != null) {
      if (!S.draft) return;
      S.draft.answer = +d.ans;
      $$('[data-ans]').forEach(function (x) { x.setAttribute('aria-pressed', String(+x.dataset.ans === S.draft.answer)); });
      return;
    }
    if (d.tf != null) {
      if (!S.draft) return;
      S.draft.answer = d.tf === '1';
      $$('[data-tf]').forEach(function (x) {
        var on = (x.dataset.tf === '1') === S.draft.answer;
        x.setAttribute('aria-pressed', String(on));
        x.style.borderColor = on ? 'var(--selb)' : ''; x.style.background = on ? 'var(--sel)' : ''; x.style.color = on ? 'var(--lt)' : '';
      });
      return;
    }
    if (d.dl) { doDownload(d.dl); return; }
    switch (d.act) {
      case 'paste': S.pasted = S.pasted || ' '; return vUpload();
      case 'unpick': S.picked = null; S.pasted = ''; return vUpload();
      case 'usesrc':
        if (!S.picked && !(S.pasted || '').trim()) return;
        S.src = S.picked ? { kind: 'upload', title: S.picked.name, meta: S.picked.meta } : { kind: 'text', title: t('pastedTitle'), meta: t('pastedMeta') };
        S.qs = []; S.approved = false; location.hash = '#/setup'; return;
      case 'generate': return runGenerate();
      case 'addq': {
        var k = selectedTypes()[0] || 'mcq';
        var nq = { id: 'q' + Date.now(), type: k, text: '', options: k === 'mcq' ? ['', '', '', ''] : null, answer: k === 'mcq' ? 0 : (k === 'tf' ? true : '') };
        S.qs.push(nq); S.approved = false; openEdit(nq); return vReview();
      }
      case 'saveq': return saveEdit();
      case 'cancelq': closeEdit(); return vReview();
      case 'delq': {
        if (!confirm(t('delConfirm'))) return;
        S.qs = S.qs.filter(function (q) { return q.id !== S.edit; }); closeEdit(); S.approved = false;
        if (!S.qs.length) { location.hash = '#/setup'; return; }
        return vReview();
      }
      case 'approve': S.approved = true; closeEdit(); location.hash = '#/done'; return;
      case 'backreview': S.approved = false; location.hash = '#/review'; return;
      case 'again': S.qs = []; S.approved = false; closeEdit(); location.hash = '#/'; return;
    }
  });
  view.addEventListener('change', function (e) {
    var el = e.target, k = el.dataset && el.dataset.file; if (!k) return;
    var f = el.files && el.files[0]; if (!f) return;
    var meta = t('fileFromDevice');
    if (k === 'pdf') meta = t('filePDF');
    if (k === 'img') meta = el.files.length > 1 ? t('fileImgs')(num(el.files.length)) : t('fileImgOne');
    if (k === 'cam') meta = t('fileCam');
    S.picked = { name: f.name || t('fileCam'), meta: meta };
    S.pasted = '';
    vUpload();
  });
  view.addEventListener('input', function (e) {
    var el = e.target;
    if (el.id === 'txt') { S.pasted = el.value; return; }
    if (!S.draft) return;
    if (el.id === 'etext') { S.draft.text = el.value; return; }
    if (el.dataset && el.dataset.opt != null) { S.draft.options[+el.dataset.opt] = el.value; return; }
    if (el.id === 'eans') { S.draft.answer = el.value; return; }
  });

  function saveEdit() {
    var q = S.qs.filter(function (x) { return x.id === S.edit; })[0]; if (!q || !S.draft) return;
    var d = S.draft;
    var text = ($('#etext') || {}).value; text = (text == null ? d.text : text).trim();
    if (!text) { S.err = t('errText'); return vReview(); }
    if (q.type === 'mcq') {
      var opts = $$('[data-opt]').map(function (i) { return i.value.trim(); });
      if (opts.some(function (o) { return !o; })) { S.err = t('errOpts'); return vReview(); }
      d.options = opts;
      if (d.answer == null) d.answer = 0;
    }
    if (q.type === 'fill') {
      var ans = (($('#eans') || {}).value || '').trim();
      if (!ans) { S.err = t('errAns'); return vReview(); }
      d.answer = ans;
    }
    q.text = text; q.answer = d.answer; if (q.type === 'mcq') q.options = d.options;
    closeEdit(); S.approved = false;
    toast(t('savedMsg'));
    vReview();
  }

  function runGenerate() {
    if (S.busy) return; S.busy = true;
    var req = { source: S.src, types: { mcq: !!S.types.mcq, tf: !!S.types.tf, fill: !!S.types.fill }, count: S.count, level: S.level, lang: LANG };
    var token = Date.now(); S.token = token;
    vGen();
    Promise.resolve(generate(req)).then(function (qs) {
      if (S.token !== token) return;
      S.busy = false;
      S.qs = (qs || []).map(function (q, i) { return { id: q.id || 'q' + i, type: q.type, text: q.text, options: q.options ? q.options.slice() : null, answer: q.answer }; });
      S.approved = false;
      if (!S.qs.length) { location.hash = '#/setup'; toast(t('noQs')); return; }
      location.hash = '#/review';
    }).catch(function () {
      S.busy = false;
      setView(head(t('errH1'), t('errSub')) + '<div class="card"><button class="btn" type="button" data-act="again">' + esc(t('backBtn')) + '</button></div>');
    });
  }

  /* ---------- sheet layout: one source for both PDFs ---------- */
  var PW = 1190, PH = 1684, M = 92, CW = PW - 2 * M;
  var mctx = null;
  function measure() { if (!mctx) { var c = document.createElement('canvas'); c.width = c.height = 8; mctx = c.getContext('2d'); } return mctx; }
  function fontOf(size, weight) { return weight + ' ' + size + 'px "Noto Sans Arabic", "Segoe UI", sans-serif'; }
  function isRtl(s) { return /[\u0600-\u06FF]/.test(String(s || '')); }
  function wrapText(text, maxW, size, weight) {
    var ctx = measure(); ctx.font = fontOf(size, weight);
    var words = String(text == null ? '' : text).split(/\s+/), lines = [], line = '';
    words.forEach(function (w) {
      var s = line ? line + ' ' + w : w;
      if (!line || ctx.measureText(s).width <= maxW) line = s; else { lines.push(line); line = w; }
    });
    if (line) lines.push(line);
    return lines.length ? lines : [''];
  }
  function buildSheet(kind) {
    var pages = [], ops = [], y = 0;
    var chrome = LANG === 'en' ? 'left' : 'right';
    var brand = LANG === 'en' ? 'right' : 'left';
    var label = kind === 'key' ? t('pdfKeyLabel') : t('pdfExamLabel');
    function startPage() {
      if (ops.length) pages.push(ops);
      ops = []; y = M;
      ops.push({ t: 'text', s: 'FMTY', x: brand === 'left' ? M : PW - M, y: y + 26, size: 24, weight: 800, color: '#8a6a25', align: brand });
      ops.push({ t: 'text', s: label, x: chrome === 'left' ? M : PW - M, y: y + 26, size: 22, weight: 700, color: '#6b727d', align: chrome });
      y += 44;
      ops.push({ t: 'rule', x1: M, x2: PW - M, y: y, color: '#b8912f', w: 2 });
      y += 30;
    }
    function room(h) { if (y + h > PH - M - 56) startPage(); }
    function text(s, o) {
      o = o || {};
      var size = o.size || 27, weight = o.weight || 500, indent = o.indent || 0;
      var align = o.align || chrome;
      wrapText(s, CW - indent, size, weight).forEach(function (ln) {
        room(size * 1.8);
        ops.push({ t: 'text', s: ln, x: align === 'left' ? M + indent : PW - M - indent, y: y + size, size: size, weight: weight, color: o.color || '#14161a', align: align });
        y += size * 1.8;
      });
      y += o.gap || 0;
    }
    function content(s, o) { o = o || {}; o.align = isRtl(s) ? 'right' : 'left'; text(s, o); }
    startPage();
    content(S.src.title, { size: 40, weight: 800, gap: 2 });
    content(t('doneSub')(num(S.qs.length), t(S.level)), { size: 24, weight: 600, color: '#4b515c', gap: 14 });
    ops.push({ t: 'rule', x1: M, x2: PW - M, y: y, color: '#d8dbe0', w: 1 }); y += 26;
    if (kind === 'key') content(t('pdfAnswers'), { size: 24, weight: 700, color: '#8a6a25', gap: 6 });
    S.qs.forEach(function (q, i) {
      var n = num(i + 1) + ') ';
      if (kind === 'exam') {
        /* keep a question and its answer lines on one page */
        var extra = q.type === 'mcq' ? 4 : 1;
        room(28 * 1.8 * 2 + 26 * 1.8 * extra + 12);
        content(n + q.text, { size: 28, weight: 700, gap: 2 });
        if (q.type === 'mcq') { var L = lettersFor(q.text); q.options.forEach(function (o, j) { content(L[j] + ') ' + o, { size: 26, indent: 46 }); }); y += 10; }
        else if (q.type === 'tf') { content(tfWords(q.text).line, { size: 26, indent: 46 }); y += 10; }
        else { y += 16; }
      } else {
        room(24 * 1.8 * 2 + 27 * 1.8 + 16);
        content(n + q.text, { size: 24, weight: 600, color: '#4b515c' });
        content(answerOf(q), { size: 27, weight: 700, gap: 16 });
      }
    });
    pages.push(ops);
    pages.forEach(function (pg, idx) {
      pg.push({ t: 'text', s: t('pdfPage')(num(idx + 1), num(pages.length)), x: PW / 2, y: PH - M + 26, size: 20, weight: 600, color: '#6b727d', align: 'center' });
      if (isDemo) pg.push({ t: 'text', s: t('pdfDemo'), x: chrome === 'left' ? M : PW - M, y: PH - M + 26, size: 18, weight: 600, color: '#9aa0aa', align: chrome });
    });
    return pages;
  }
  function renderPage(ops) {
    var c = document.createElement('canvas'); c.width = PW; c.height = PH;
    var x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, PW, PH);
    ops.forEach(function (o) {
      if (o.t === 'rule') { x.strokeStyle = o.color; x.lineWidth = o.w || 1; x.beginPath(); x.moveTo(o.x1, o.y); x.lineTo(o.x2, o.y); x.stroke(); return; }
      x.font = fontOf(o.size, o.weight); x.fillStyle = o.color;
      x.textAlign = o.align === 'center' ? 'center' : (o.align === 'left' ? 'left' : 'right');
      x.direction = o.align === 'right' ? 'rtl' : 'ltr';
      x.fillText(o.s, o.x, o.y);
    });
    return c;
  }
  function jpegOf(c) {
    var d = c.toDataURL('image/jpeg', 0.92), b = atob(d.split(',')[1]), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return { w: c.width, h: c.height, b: u };
  }
  function buildPdf(imgs) {
    var out = [], len = 0, off = {};
    function w(s) { var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 0xff; out.push(u); len += u.length; }
    function wb(u) { out.push(u); len += u.length; }
    function begin(n) { off[n] = len; w(n + ' 0 obj\n'); }
    w('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
    var N = imgs.length, kids = [];
    for (var i = 0; i < N; i++) kids.push((3 + i * 3) + ' 0 R');
    begin(1); w('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    begin(2); w('<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + N + ' >>\nendobj\n');
    for (i = 0; i < N; i++) {
      var pn = 3 + i * 3, cn = pn + 1, im = pn + 2, img = imgs[i];
      begin(pn); w('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ' + im + ' 0 R >> >> /Contents ' + cn + ' 0 R >>\nendobj\n');
      var cs = 'q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
      begin(cn); w('<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream\nendobj\n');
      begin(im); w('<< /Type /XObject /Subtype /Image /Width ' + img.w + ' /Height ' + img.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + img.b.length + ' >>\nstream\n');
      wb(img.b); w('\nendstream\nendobj\n');
    }
    var maxN = 3 + N * 3 - 1, xref = len;
    w('xref\n0 ' + (maxN + 1) + '\n0000000000 65535 f \n');
    for (var n = 1; n <= maxN; n++) { var o = String(off[n]); while (o.length < 10) o = '0' + o; w(o + ' 00000 n \n'); }
    w('trailer\n<< /Size ' + (maxN + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    var buf = new Uint8Array(len), p = 0;
    out.forEach(function (u) { buf.set(u, p); p += u.length; });
    return buf;
  }
  function fileName(kind) {
    var base = (S.src && S.src.title ? S.src.title : '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, '-').replace(/^-+|-+$/g, '');
    return (kind === 'key' ? t('fileKey') : t('fileBase')) + (base ? base : 'exam') + '.pdf';
  }
  function buildPdfBytes(kind) {
    return document.fonts.ready.then(function () {
      return Promise.all([
        document.fonts.load('800 40px "Noto Sans Arabic"'),
        document.fonts.load('500 27px "Noto Sans Arabic"')
      ]);
    }).catch(function () { }).then(function () {
      var pages = buildSheet(kind);
      var imgs = pages.map(function (ops) { return jpegOf(renderPage(ops)); });
      return { bytes: buildPdf(imgs), pages: pages.length, name: fileName(kind) };
    });
  }
  function doDownload(kind) {
    buildPdfBytes(kind).then(function (res) {
      var blob = new Blob([res.bytes], { type: 'application/pdf' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a'); a.href = url; a.download = res.name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
      toast(kind === 'key' ? t('toastKey') : t('toastExam'));
    }).catch(function () { toast(t('toastErr')); });
  }

  /* ---------- public hooks (also used by the headless tests) ---------- */
  window.FMTY_EXAM = {
    state: S, route: route, sheet: buildSheet, pdf: buildPdfBytes,
    lang: function () { return LANG; }, setLang: setLang,
    lines: function (kind) { return buildSheet(kind).map(function (pg) { return pg.filter(function (o) { return o.t === 'text'; }).map(function (o) { return o.s; }); }); },
    answerOf: answerOf
  };
  applyLang();
  route();
})();
