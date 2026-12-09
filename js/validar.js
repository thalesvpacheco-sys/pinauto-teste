/* Conferência do Passaporte VIP na loja: /validar/?t=TOKEN (vem do QR) ou senha digitada. */
(function () {
  var app = document.getElementById('app');
  var params = new URLSearchParams(location.search);
  var token = params.get('t') || '';
  var code = '';
  var pin = localStorage.getItem('vip_pin') || '';
  var storeName = localStorage.getItem('vip_store') || '';
  var current = null; // último resultado da conferência

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function query() { return token ? { t: token } : code ? { code: code } : {}; }
  function busy(btn, on, label) {
    btn.disabled = on;
    btn.innerHTML = on ? '<span class="spin" aria-hidden="true"></span> Aguarde…' : label;
  }
  function forgetPin() {
    pin = ''; storeName = '';
    localStorage.removeItem('vip_pin'); localStorage.removeItem('vip_store');
  }

  /* ---------- Telas ---------- */

  function pinView(prefix, msg) {
    app.innerHTML = (prefix || '') +
      '<form id="pinForm" autocomplete="off">' +
      '<div class="field"><label for="pin">PIN da loja</label>' +
      '<input id="pin" class="input" inputmode="numeric" pattern="[0-9]*" maxlength="6" required placeholder="6 dígitos"/></div>' +
      '<p class="vd__msg" id="msg">' + esc(msg || '') + '</p>' +
      '<button class="btn" type="submit">Entrar</button>' +
      '<p class="vd__warn">O PIN é pessoal da loja. Não compartilhe com clientes.</p></form>';
    var f = document.getElementById('pinForm');
    f.pin.focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = f.querySelector('button');
      var value = f.pin.value.replace(/\D/g, '');
      busy(btn, true);
      window.PinautoVIP.check(Object.assign({ pin: value }, query())).then(function (r) {
        if (r.status === 'bad_pin' || r.status === 'locked') {
          busy(btn, false, 'Entrar');
          document.getElementById('msg').textContent = r.message;
          return;
        }
        pin = value; storeName = r.storeName || '';
        localStorage.setItem('vip_pin', pin); localStorage.setItem('vip_store', storeName);
        if (token || code) result(r); else searchView();
      }).catch(function () {
        busy(btn, false, 'Entrar');
        document.getElementById('msg').textContent = 'Falha de conexão. Tente novamente.';
      });
    });
  }

  function storeBar() {
    return '<div class="vd__store"><span>Loja: <b>' + esc(storeName || '—') + '</b></span>' +
      '<button class="vd__link" type="button" data-act="logout">Trocar loja</button></div>';
  }

  function searchForm(msg) {
    return '<hr class="vd__sep"/><form id="codeForm" autocomplete="off">' +
      '<div class="field"><label for="code">Conferir pela senha</label>' +
      '<input id="code" class="input mono" placeholder="VIP-XXXXXX" maxlength="10" autocapitalize="characters" required/></div>' +
      '<p class="vd__msg" id="cmsg">' + esc(msg || '') + '</p>' +
      '<button class="btn btn--ghost" type="submit">Conferir senha</button></form>';
  }

  function searchView(msg) {
    app.innerHTML = storeBar() + '<p class="vd__lead" style="margin:0">Aponte a câmera do celular para o QR Code do passaporte, ou digite a senha abaixo.</p>' + searchForm(msg);
    bindSearch();
  }

  function bindSearch() {
    var f = document.getElementById('codeForm');
    if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = f.code.value.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^VIP/, '');
      if (v.length !== 6) { document.getElementById('cmsg').textContent = 'A senha tem 6 caracteres depois de VIP-.'; return; }
      token = ''; code = 'VIP-' + v;
      history.replaceState(null, '', '/validar/');
      run();
    });
  }

  function facts(r) {
    var rows = [
      ['Titular', r.name], ['Senha', r.code, 'mono'], ['WhatsApp', r.phone],
      ['Modelo', r.vehicle], ['Loja escolhida', r.preferredStore], ['Cadastro', r.createdAt]
    ];
    if (r.used) rows.push(['Usado em', r.usedAt], ['Loja do uso', r.usedStore], ['Vendedor', r.usedBy || '—']);
    return '<dl class="vd__facts">' + rows.map(function (x) {
      return '<div><dt>' + esc(x[0]) + '</dt><dd' + (x[2] ? ' class="' + x[2] + '"' : '') + '>' + esc(x[1] || '—') + '</dd></div>';
    }).join('') + '</dl>';
  }

  function result(r) {
    current = r;
    var html = storeBar();
    if (r.status === 'bad_pin') { forgetPin(); return pinView('', 'O PIN salvo não vale mais. Digite o PIN da loja.'); }
    if (r.status === 'locked') { html += '<div class="vd__status vd__status--bad">BLOQUEADO<small>' + esc(r.message) + '</small></div>'; }
    else if (r.status === 'not_found' || (!r.ok && !r.code)) {
      html += '<div class="vd__status vd__status--bad">NÃO ENCONTRADO<small>' + esc(r.message || 'Confira a senha digitada.') + '</small></div>';
    } else if (r.used) {
      html += '<div class="vd__status vd__status--used">' + (r.justRedeemed ? 'USO CONFIRMADO' : 'JÁ UTILIZADO') +
        '<small>' + (r.justRedeemed ? 'Benefício registrado para esta compra.' : 'Este passaporte já foi usado e não vale de novo.') + '</small></div>' + facts(r);
    } else {
      html += '<div class="vd__status vd__status--ok">VÁLIDO<small>Passaporte emitido e ainda não utilizado.</small></div>' + facts(r) +
        '<p class="vd__warn">Confira se o nome bate com o documento do cliente. Confirme o uso só no fechamento da compra do 0 km.</p>' +
        '<form id="redeemForm" autocomplete="off">' +
        '<div class="field"><label for="seller">Seu nome (vendedor)</label><input id="seller" class="input" maxlength="80" required value="' + esc(localStorage.getItem('vip_seller') || '') + '"/></div>' +
        '<p class="vd__msg" id="rmsg"></p>' +
        '<button class="btn" type="submit">Confirmar uso do benefício</button></form>';
    }
    app.innerHTML = html + searchForm();
    bindSearch();
    var rf = document.getElementById('redeemForm');
    if (rf) rf.addEventListener('submit', function (e) {
      e.preventDefault();
      var seller = rf.seller.value.trim();
      if (!seller) return;
      if (!confirm('Confirmar o uso do Passaporte VIP de ' + r.name + '? Depois disso ele não vale mais.')) return;
      localStorage.setItem('vip_seller', seller);
      var btn = rf.querySelector('button');
      busy(btn, true);
      window.PinautoVIP.redeem({ t: r.token, pin: pin, seller: seller }).then(function (x) {
        if (x.ok || x.status === 'already_used') return result(x);
        if (x.status === 'bad_pin') return result(x);
        busy(btn, false, 'Confirmar uso do benefício');
        document.getElementById('rmsg').textContent = x.message || 'Não foi possível confirmar.';
      }).catch(function () {
        busy(btn, false, 'Confirmar uso do benefício');
        document.getElementById('rmsg').textContent = 'Falha de conexão. Tente novamente.';
      });
    });
  }

  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act="logout"]');
    if (!b) return;
    forgetPin();
    pinView('', '');
  });

  /* ---------- Início ---------- */

  function run() {
    app.innerHTML = '<p><span class="spin" aria-hidden="true"></span> Conferindo…</p>';
    if (!pin) {
      if (!token) return pinView('', '');
      // Sem PIN (ex.: cliente abriu o próprio QR): só mostra se é válido, sem dados.
      return window.PinautoVIP.check({ t: token }).then(function (r) {
        var head = r.ok
          ? '<div class="vd__status ' + (r.used ? 'vd__status--used">JÁ UTILIZADO' : 'vd__status--ok">PASSAPORTE VÁLIDO') + '<small>Consultor: digite o PIN da loja para ver os dados e confirmar o uso.</small></div>'
          : '<div class="vd__status vd__status--bad">NÃO ENCONTRADO<small>Este QR Code não corresponde a um Passaporte VIP.</small></div>';
        pinView(head, '');
      }).catch(function () { pinView('', 'Falha de conexão. Tente novamente.'); });
    }
    if (!token && !code) return searchView();
    window.PinautoVIP.check(Object.assign({ pin: pin }, query())).then(result)
      .catch(function () { app.innerHTML = storeBar() + '<p class="vd__msg">Falha de conexão. Recarregue a página.</p>' + searchForm(); bindSearch(); });
  }
  run();
})();
