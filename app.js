(function () {
  'use strict';

  /* ---------- Data ---------- */
  var QUESTIONS = [
    { q: 'Saat belajar konsep baru, kamu lebih gampang paham kalau…', o: [
      ['v', 'lihat diagram, gambar, atau mind map'],
      ['a', 'dengerin penjelasan guru atau podcast'],
      ['k', 'langsung coba atau praktik sendiri'] ] },
    { q: 'Pas mau menghafal materi, kamu biasanya…', o: [
      ['a', 'baca keras-keras atau ngomong sendiri'],
      ['k', 'sambil jalan atau gerak-gerak kecil'],
      ['v', 'bikin catatan berwarna dan pakai stabilo'] ] },
    { q: 'Kalau mau ke tempat baru, kamu lebih nyaman…', o: [
      ['v', 'lihat peta atau rute di HP'],
      ['a', 'dengerin petunjuk dari orang atau navigasi suara'],
      ['k', 'langsung jalan dan menyesuaikan di jalan'] ] },
    { q: 'Waktu guru atau dosen mengajar, kamu lebih betah kalau…', o: [
      ['k', 'ada praktik atau studi kasus'],
      ['v', 'pakai slide, gambar, atau video'],
      ['a', 'ada diskusi dan penjelasan lisan'] ] },
    { q: 'Saat merakit barang baru, kamu biasanya…', o: [
      ['v', 'ngikutin gambar panduan langkah demi langkah'],
      ['k', 'langsung bongkar pasang sambil dicoba'],
      ['a', 'minta dijelaskan orang atau dengerin tutorial'] ] },
    { q: 'Kalau lagi susah fokus, yang biasanya membantu…', o: [
      ['a', 'musik atau suara latar yang tenang'],
      ['v', 'meja rapi dan catatan yang enak dilihat'],
      ['k', 'istirahat sebentar sambil gerak atau jalan'] ] },
    { q: 'Waktu menjelaskan sesuatu ke teman, kamu biasanya…', o: [
      ['v', 'coret-coret atau menggambar'],
      ['k', 'memperagakan atau mempraktikkan langsung'],
      ['a', 'menjelaskan dengan cerita dan kata-kata'] ] },
    { q: 'Buat ngecek sudah paham atau belum, kamu lebih suka…', o: [
      ['k', 'ngerjain soal latihan atau proyek kecil'],
      ['a', 'jelasin ulang dengan suara sendiri'],
      ['v', 'bikin ringkasan bergambar atau peta konsep'] ] }
  ];
  var N = QUESTIONS.length;

  var TYPES = {
    v: { name: 'Visual', emoji: '👀', img: 'img/visual.jpg',
      desc: 'Kamu cenderung lebih mudah memahami sesuatu lewat gambar, warna, dan tampilan.',
      tips: ['Ubah catatan jadi mind map, diagram, atau tabel warna-warni.',
             'Pakai stabilo dengan kode warna: satu warna untuk satu jenis informasi.',
             'Lihat video atau contoh gambar dulu sebelum baca teks yang panjang.'] },
    a: { name: 'Auditori', emoji: '🎧', img: 'img/auditori.jpg',
      desc: 'Kamu cenderung lebih mudah memahami sesuatu lewat mendengar dan berbicara.',
      tips: ['Jelasin materi dengan suara keras, seolah lagi ngajarin teman.',
             'Rekam ringkasan pakai suaramu sendiri, lalu dengerin ulang.',
             'Belajar bareng teman dan diskusi, atau dengerin podcast dan penjelasan video.'] },
    k: { name: 'Kinestetik', emoji: '🛠️', img: 'img/kinestetik.jpg',
      desc: 'Kamu cenderung lebih mudah memahami sesuatu lewat praktik dan bergerak.',
      tips: ['Kerjakan soal latihan atau proyek kecil, jangan nunggu paham 100% dulu.',
             'Belajar dalam sesi pendek (25 menit), lalu beri jeda untuk bergerak.',
             'Pakai benda nyata, simulasi, atau praktik langsung untuk memahami konsep.'] }
  };

  /* ---------- Util ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- UTM + tracking ---------- */
  var utm = {};
  (function readUtm() {
    var p = new URLSearchParams(location.search);
    ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) { if (p.get(k)) utm[k] = p.get(k); });
    try {
      if (Object.keys(utm).length) sessionStorage.setItem('bp_utm', JSON.stringify(utm));
      else { var s = sessionStorage.getItem('bp_utm'); if (s) utm = JSON.parse(s); }
    } catch (e) { /* storage bisa diblokir, abaikan */ }
  })();

  // Event standar memakai fbq('track'), event kustom memakai fbq('trackCustom').
  // Email dan nama TIDAK dikirim ke Pixel.
  function track(name, params, custom) {
    var payload = Object.assign({ content_name: 'BelajarPas' }, utm, params || {});
    console.log('[track]', custom ? 'trackCustom' : 'track', name, payload);
    if (typeof window.fbq === 'function') window.fbq(custom ? 'trackCustom' : 'track', name, payload);
  }

  /* ---------- State ---------- */
  var state = { answers: new Array(N).fill(null), first: 0, name: '', result: null };
  var mq = window.matchMedia('(min-width: 900px)');
  var pageSize = function () { return mq.matches ? N : 2; };

  /* ---------- Tampilan (view) ---------- */
  function show(id, focusSel, noPush) {
    $$('.view').forEach(function (v) { v.hidden = v.id !== id; });
    // Catat tiap tampilan di riwayat browser, supaya tombol Back mundur satu langkah.
    if (!noPush) { try { history.pushState({ v: id, first: state.first }, ''); } catch (err) { /* abaikan */ } }
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    var f = focusSel && $(focusSel);
    if (f) f.focus({ preventScroll: true });
  }

  /* ---------- Kuis ---------- */
  function renderQuiz() {
    var size = pageSize();
    state.first = Math.floor(state.first / size) * size;
    var start = state.first, end = Math.min(start + size, N);
    var list = $('#qList');
    list.innerHTML = '';
    for (var i = start; i < end; i++) list.appendChild(buildQuestion(i));
    list.classList.remove('enter'); void list.offsetWidth; list.classList.add('enter');
    $('#prevBtn').disabled = start === 0;
    $('#stepLabel').textContent = size >= N
      ? 'Jawab semua pertanyaan, lalu tekan Lanjut'
      : 'Pertanyaan ' + (start + 1) + (end - start > 1 ? '–' + end : '') + ' dari ' + N;
    updateProgress();
  }

  function buildQuestion(i) {
    var q = QUESTIONS[i];
    var fs = document.createElement('div');
    fs.className = 'q'; fs.setAttribute('role', 'radiogroup'); fs.setAttribute('aria-labelledby', 'ql' + i);
    var lg = document.createElement('p'); lg.className = 'qt'; lg.id = 'ql' + i;
    var n = document.createElement('span'); n.className = 'qn'; n.textContent = i + 1;
    var t = document.createElement('span'); t.textContent = q.q;
    lg.appendChild(n); lg.appendChild(t); fs.appendChild(lg);
    q.o.forEach(function (opt) {
      var lb = document.createElement('label'); lb.className = 'opt';
      var inp = document.createElement('input');
      inp.type = 'radio'; inp.name = 'q' + i; inp.value = opt[0];
      inp.checked = state.answers[i] === opt[0];
      inp.addEventListener('change', function () { state.answers[i] = opt[0]; updateProgress(); });
      var sp = document.createElement('span'); sp.textContent = opt[1];
      lb.appendChild(inp); lb.appendChild(sp); fs.appendChild(lb);
    });
    return fs;
  }

  function updateProgress() {
    var done = state.answers.filter(Boolean).length;
    $('#bar').style.width = (done / N * 100) + '%';
    $('#progress').setAttribute('aria-valuenow', done);
    var size = pageSize(), end = Math.min(state.first + size, N), ok = true;
    for (var i = state.first; i < end; i++) if (!state.answers[i]) ok = false;
    $('#nextBtn').disabled = !ok;
  }

  function startQuiz() {
    track('ViewContent', { content_category: 'quiz_start' });
    state.first = 0;
    show('quiz', '#quizTitle');
    renderQuiz();
  }

  $('#nextBtn').addEventListener('click', function () {
    var size = pageSize();
    if (state.first + size < N) {
      state.first += size; renderQuiz();
      try { history.pushState({ v: 'quiz', first: state.first }, ''); } catch (err) { /* abaikan */ }
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    else show('gate', '#gateTitle');
  });
  // Tombol Kembali di aplikasi = tombol Back browser (satu langkah mundur).
  $('#prevBtn').addEventListener('click', function () { history.back(); });
  mq.addEventListener('change', function () { if (!$('#quiz').hidden) renderQuiz(); });
  $$('[data-start]').forEach(function (b) { b.addEventListener('click', startQuiz); });

  /* ---------- Form nama dan email ---------- */
  $('#gateBack').addEventListener('click', function () { history.back(); });
  $('#leadForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('#name').value.trim(), email = $('#email').value.trim();
    var okName = name.length >= 2;
    var okMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    $('#nameErr').textContent = okName ? '' : 'Isi nama minimal 2 huruf ya.';
    $('#emailErr').textContent = okMail ? '' : 'Format email belum benar, contoh: nama@email.com';
    $('#name').setAttribute('aria-invalid', !okName);
    $('#email').setAttribute('aria-invalid', !okMail);
    if (!okName || !okMail) return;
    state.name = name;
    track('Lead', { content_category: 'quiz_form' }); // tanpa nama dan email
    showResult();
  });

  /* ---------- Hasil ---------- */
  function percents(counts) {
    var raw = counts.map(function (c) { return c / N * 100; });
    var fl = raw.map(Math.floor);
    var rem = 100 - fl.reduce(function (a, b) { return a + b; }, 0);
    raw.map(function (r, i) { return [r - fl[i], i]; })
       .sort(function (a, b) { return b[0] - a[0]; })
       .slice(0, rem).forEach(function (p) { fl[p[1]]++; });
    return fl;
  }

  function showResult() {
    var keys = ['v', 'a', 'k'];
    var counts = keys.map(function (k) { return state.answers.filter(function (x) { return x === k; }).length; });
    var max = Math.max.apply(null, counts);
    var winners = keys.filter(function (k, i) { return counts[i] === max; });
    var pc = percents(counts);
    var single = winners.length === 1;
    var label = winners.map(function (k) { return TYPES[k].name; }).join(' + ');
    state.result = { label: label, winners: winners };

    var res = $('#result');
    res.setAttribute('data-type', single ? winners[0] : 'mix');
    $('#rGreet').textContent = 'Hai, ' + state.name + '!';
    $('#rTitle').textContent = winners.map(function (k) { return TYPES[k].emoji; }).join(' ') + ' Kecenderunganmu: ' + label;
    $('#rDesc').textContent = single ? TYPES[winners[0]].desc
      : 'Kecenderunganmu campuran: kamu mungkin terbantu oleh beberapa cara belajar sekaligus, jadi coba tips dari keduanya.';

    var art = $('#rArt'); art.innerHTML = ''; art.className = 'art' + (single ? '' : ' two');
    winners.forEach(function (k) {
      var im = document.createElement('img');
      im.src = TYPES[k].img; im.alt = 'Ilustrasi pembelajar ' + TYPES[k].name; im.className = 'float';
      art.appendChild(im);
    });

    var sc = $('#scores'); sc.innerHTML = '';
    keys.forEach(function (k, i) {
      var row = document.createElement('div');
      row.className = 'score' + (winners.indexOf(k) > -1 ? ' win' : '');
      row.setAttribute('data-type', k);
      row.innerHTML = '<span></span><div class="track"><i></i></div><span></span>';
      row.children[0].textContent = TYPES[k].name;
      row.children[2].textContent = pc[i] + '%';
      sc.appendChild(row);
      var bar = row.querySelector('i');
      requestAnimationFrame(function () { requestAnimationFrame(function () { bar.style.width = pc[i] + '%'; }); });
    });

    var per = single ? 3 : (winners.length === 2 ? 2 : 1);
    var tips = $('#rTips'); tips.innerHTML = '';
    winners.forEach(function (k) {
      TYPES[k].tips.slice(0, per).forEach(function (t) {
        var li = document.createElement('li'); li.textContent = t; tips.appendChild(li);
      });
    });

    var any = document.createElement('li');
    any.textContent = 'Tidak ada gaya yang paling benar. Coba juga cara dari gaya lain, lalu pakai yang paling terasa membantu buatmu.';
    tips.appendChild(any);

    $('#copyMsg').textContent = '';
    track('QuizCompleted', { result_type: winners.join('+') }, true);
    show('result', '#rTitle');
  }

  /* ---------- Bagikan (tanpa nama dan email) ---------- */
  function shareUrl(source) {
    return location.origin + location.pathname +
      '?utm_source=' + source + '&utm_medium=share&utm_campaign=hasil-kuis';
  }
  $('#shareWa').addEventListener('click', function () {
    var text = 'Kecenderungan belajarku: ' + state.result.label + '. Coba kuis gaya belajarmu juga di ' + shareUrl('whatsapp');
    track('Share', { channel: 'whatsapp' }, true);
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  });
  $('#shareCopy').addEventListener('click', function () {
    var url = shareUrl('instagram'), msg = $('#copyMsg');
    track('Share', { channel: 'copy_link' }, true);
    function done() { msg.textContent = 'Tautan disalin. Tinggal tempel di bio atau cerita Instagram.'; }
    function fallback() {
      var t = document.createElement('input'); t.value = url; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); done(); } catch (e) { msg.textContent = 'Salin manual: ' + url; }
      document.body.removeChild(t);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback);
    else fallback();
  });

  /* ---------- Ulangi dan beranda ---------- */
  function reset() { state.answers = new Array(N).fill(null); state.first = 0; }
  $('#again').addEventListener('click', function () { reset(); startQuiz(); });
  $('#home').addEventListener('click', function () { reset(); show('landing'); });

  /* ---------- Dialog "Tentang kuis ini" ---------- */
  var dlg = $('#about');
  $$('[data-about]').forEach(function (b) {
    b.addEventListener('click', function () { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); });
  });
  function closeAbout() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  $('#aboutClose').addEventListener('click', closeAbout);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeAbout(); });

  /* ---------- Tombol Back browser ---------- */
  window.addEventListener('popstate', function (e) {
    var st = e.state || { v: 'landing' };
    if (st.v === 'quiz') { state.first = st.first || 0; show('quiz', '#quizTitle', true); renderQuiz(); }
    else if (st.v === 'gate') show('gate', '#gateTitle', true);
    else if (st.v === 'result' && state.result) show('result', '#rTitle', true);
    else show('landing', null, true);
  });
  try { history.replaceState({ v: 'landing', first: 0 }, ''); } catch (err) { /* abaikan */ }

  /* ---------- Mulai ---------- */
  track('PageView');
})();
