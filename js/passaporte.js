/* Página do Passaporte VIP do cliente: /passaporte/?t=TOKEN */
(function () {
  var app = document.getElementById('app');
  var token = new URLSearchParams(location.search).get('t') || '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function qrSvg(text) {
    var q = qrcode(0, 'M');
    q.addData(text);
    q.make();
    return q.createSvgTag({ cellSize: 1, margin: 0, scalable: true })
      .replace('fill="black"', 'fill="#061d3e"')
      .replace('<svg ', '<svg shape-rendering="crispEdges" ');
  }

  function card(d, orientation, qr) {
    return '<div class="pp pp--' + orientation + '" role="img" aria-label="Passaporte VIP: titular ' + esc(d.holder) + ', código ' + esc(d.code) + '">' +
      '<div class="pp__tilt"><div class="pp__card">' +
      '<span class="pp__metal" aria-hidden="true"></span><span class="pp__blade pp__blade--a" aria-hidden="true"></span>' +
      '<span class="pp__blade pp__blade--b" aria-hidden="true"></span><span class="pp__frame" aria-hidden="true"></span>' +
      '<span class="pp__sheen" aria-hidden="true"></span>' +
      '<div class="pp__top"><img src="/kv/lockup-fiat-pinauto.webp" alt="" class="pp__lockup"/><span class="pp__dates">17, 18 E 19 · DEZ</span></div>' +
      '<div class="pp__title"><span class="pp__kicker">MEGA FEIRÃO DA VIRADA</span><span class="pp__name"><span class="silver">PASSAPORTE</span> <b>VIP</b></span></div>' +
      '<dl class="pp__fields"><div><dt>TITULAR</dt><dd>' + esc(d.holder) + '</dd></div>' +
      '<div><dt>LOJA</dt><dd>' + esc(d.store || 'Concessionária participante') + '</dd></div>' +
      '<div><dt>VÁLIDO ATÉ</dt><dd>' + esc(d.validUntil) + '</dd></div></dl>' +
      '<div class="pp__code"><span>SENHA EXCLUSIVA</span><strong>' + esc(d.code) + '</strong></div>' +
      '<div class="pp__qr"><div class="pp__qrimg">' + qr + '</div></div>' +
      '<p class="pp__legal">Pessoal · uso conforme as condições da campanha</p>' +
      (d.used ? '<span class="pp__stamp pp__stamp--used">UTILIZADO</span>' : '') +
      '</div></div></div>';
  }

  function state(title, text, withButton) {
    app.innerHTML = '<div class="pp-state" role="status"><h1>' + esc(title) + '</h1><p>' + esc(text) + '</p>' +
      (withButton ? '<a class="btn" href="/mega-feirao-da-virada/#cadastro">Fazer meu cadastro</a>' : '') + '</div>';
  }

  var toastTimer;
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 2400);
  }

  function render(d) {
    var link = location.origin + '/passaporte/?t=' + encodeURIComponent(token);
    var qr = qrSvg(location.origin + '/validar/?t=' + encodeURIComponent(token));
    var wa = !d.used && window.PinautoVIP.whatsappLink ? window.PinautoVIP.whatsappLink(d) : null;
    var share = 'Meu Passaporte VIP do Mega Feirão da Virada Pinauto (17, 18 e 19/12): ' + link;
    document.title = 'Passaporte VIP de ' + d.firstName + ' · Mega Feirão da Virada';
    app.innerHTML =
      '<div class="pp-page__grid">' +
      '<div class="pp-page__copy">' +
      '<p class="eyebrow">Passaporte VIP emitido</p>' +
      '<h1 class="pp-page__title">' + esc(d.firstName) + ', seu passaporte<span>está pronto.</span></h1>' +
      (d.used ? '<p class="pp-page__used">Este passaporte já foi utilizado em uma loja Pinauto.</p>' : '') +
      '<p class="pp-page__sub">Apresente este passaporte no atendimento durante o Mega Feirão da Virada e garanta <strong>R$ 500 em acessórios genuínos Fiat</strong> na compra do seu 0 km.</p>' +
      '<dl class="pp-page__facts">' +
      '<div><dt>Senha</dt><dd class="mono">' + esc(d.code) + '</dd></div>' +
      '<div><dt>Válido até</dt><dd>' + esc(d.validUntil) + '</dd></div>' +
      '<div><dt>Titular</dt><dd>' + esc(d.holder) + '</dd></div>' +
      '<div><dt>Loja</dt><dd>' + esc(d.store || 'Qualquer loja participante') + '</dd></div>' +
      '</dl>' +
      (wa ? '<p class="pp-page__wa"><a class="btn" href="' + esc(wa) + '" target="_blank" rel="noopener">Falar com a loja no WhatsApp</a>' +
        '<span>Envie seu passaporte para um consultor Pinauto e já garanta seu atendimento no feirão.</span></p>' : '') +
      '<p class="pp-page__delivery">Guarde este link ou tire um print da tela. Ele é a sua credencial.</p>' +
      '</div>' +
      '<div class="pp-page__card"><div class="pp-only-h">' + card(d, 'h', qr) + '</div><div class="pp-only-v">' + card(d, 'v', qr) + '</div></div>' +
      '<div class="pp-page__how"><h2>Como usar</h2><ol>' +
      '<li>Vá a uma loja Pinauto Fiat participante nos dias 17, 18 ou 19 de dezembro.</li>' +
      '<li>Mostre este passaporte (no celular ou impresso) logo no início do atendimento.</li>' +
      '<li>O consultor lê o QR Code e confirma o seu benefício.</li>' +
      '<li>Fechando a compra de um Fiat 0 km, você ganha R$ 500 em acessórios genuínos Fiat.</li>' +
      '</ol><p class="pp-page__store">Benefício pessoal, válido uma vez. Confira as <a href="/mega-feirao-da-virada/regulamento/">regras</a>.</p></div>' +
      '<div class="pp-page__actions no-print">' +
      '<a class="btn' + (wa ? ' btn--ghost' : '') + '" href="https://wa.me/?text=' + encodeURIComponent(share) + '" target="_blank" rel="noopener">Enviar para meu WhatsApp</a>' +
      '<button class="btn btn--ghost" type="button" data-act="copy">Copiar link do passaporte</button>' +
      '<button class="btn btn--ghost" type="button" data-act="print">Imprimir / salvar PDF</button>' +
      '<p class="pp-page__hint">Dica: no WhatsApp, envie para você mesmo para ter o passaporte sempre à mão.</p>' +
      '</div></div>';

    app.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      if (b.dataset.act === 'print') window.print();
      if (b.dataset.act === 'copy') {
        var done = function () { toast('Link copiado'); };
        if (navigator.clipboard) navigator.clipboard.writeText(link).then(done, function () { prompt('Copie o link:', link); });
        else prompt('Copie o link:', link);
      }
    });
  }

  if (!/^[a-z0-9]{20,64}$/.test(token)) {
    state('Passaporte não encontrado', 'Confira se o link está completo. Se ainda não tem o seu, faça o cadastro gratuito.', true);
    return;
  }
  window.PinautoVIP.passport(token).then(function (d) {
    if (d && d.ok) render(d);
    else state('Passaporte não encontrado', 'Confira se o link está completo. Se ainda não tem o seu, faça o cadastro gratuito.', true);
  }).catch(function () {
    state('Não foi possível carregar', 'Verifique sua conexão e recarregue a página.', false);
  });
})();
