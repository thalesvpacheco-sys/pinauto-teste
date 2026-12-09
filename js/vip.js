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

  window.PinautoVIP = {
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
