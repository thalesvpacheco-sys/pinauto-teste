/* Passaporte VIP · ligação das páginas com o backend (Google Apps Script). */
(function () {
  // URL do App da Web publicado no Apps Script (Implantar > Gerenciar implantações).
  var API = 'https://script.google.com/macros/s/AKfycbxB9ZL52B70C4G23fIVXGqSsdRTydekqtwh37pNHudXpKeBAD_0p7ORFIrCRSRrj4Rh/exec';
  if (window.PINAUTO_VIP_API) API = window.PINAUTO_VIP_API; // usado só em testes locais

  function parse(r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  // Sem cabeçalhos extras: o navegador envia como "simple request" e o Apps Script aceita sem preflight.
  function post(body) {
    return fetch(API, { method: 'POST', body: JSON.stringify(body), redirect: 'follow' }).then(parse);
  }
  function get(params) {
    return fetch(API + '?' + new URLSearchParams(params).toString(), { redirect: 'follow' }).then(parse);
  }

  // WhatsApp ligado ao Mobigestor (Mobiauto): a mensagem com a tag faz o lead entrar marcado no CRM.
  // Números só com dígitos, com 55 + DDD (ex.: '5562999999999'). Loja sem número usa o 'default'.
  // Enquanto não houver nenhum número, o botão não aparece. Ao mudar aqui, suba o ?v= deste arquivo nas páginas.
  var WHATSAPP = {
    tag: '#MEGAFEIRAO', // quem marcou "Ainda não decidi" a loja
    default: '556235231999', // matriz Goiânia, para quem não escolheu loja
    stores: {
      'Pinauto Fiat Goiânia': { number: '556235231999', tag: '#MEGAFEIRAOGOIANIA' },
      'Pinauto Fiat SLMB': { number: '556420181488', tag: '#MEGAFEIRAOSLMB' },
      'Pinauto Porangatu': { number: '556236021198', tag: '#MEGAFEIRAOPORANGATU' },
      'Pinauto Fiat Uruaçu': { number: '556223981914', tag: '#MEGAFEIRAOURUACU' },
      'Pinauto Fiat Ceres': { number: '556236021128', tag: '#MEGAFEIRAOCERES' }
    }
  };
  if (window.PINAUTO_VIP_WHATSAPP) WHATSAPP = window.PINAUTO_VIP_WHATSAPP; // usado só em testes locais

  // Link wa.me para a loja do passaporte, ou null se não houver número configurado.
  function whatsappLink(d) {
    var s = (d.store && WHATSAPP.stores[d.store]) || {};
    var number = String(s.number || WHATSAPP.default || '').replace(/\D/g, '');
    if (!number) return null;
    var tag = s.tag || WHATSAPP.tag;
    var text = 'Olá! Gerei meu Passaporte VIP ' + d.code + ' para o Mega Feirão da Virada' +
      (d.store ? ' na ' + d.store : '') + '. ' + tag;
    return 'https://wa.me/' + number + '?text=' + encodeURIComponent(text);
  }

  window.PinautoVIP = {
    whatsappLink: whatsappLink,
    // Chamado pelo formulário da LP. f = estado do formulário, touch = {first,last} com UTMs.
    submit: function (f, touch) {
      return post({
        action: 'create',
        fullName: f.fullName, phone: f.phone, email: f.email,
        vehicle: f.vehicle, modelOther: f.modelOther, store: f.store,
        processing: f.processing === true, marketing: f.marketing === true,
        website: f.website, touch: touch || {}
      });
    },
    passport: function (token) { return get({ action: 'get', t: token }); },
    check: function (q) { return get(Object.assign({ action: 'check' }, q)); },
    redeem: function (q) { return post(Object.assign({ action: 'redeem' }, q)); }
  };
})();
