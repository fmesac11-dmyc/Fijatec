/* FIJANDES: quote form helpers. The form posts natively to formsubmit.co;
   this script only checks fields before sending and shows the thank-you note. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var form = $("x-form");
  if (!form) return;

  var fields = { nombre: $("f-nombre"), empresa: $("f-empresa"), rut: $("f-rut"), tel: $("f-tel"), producto: $("f-producto"), detalle: $("f-detalle") };
  var required = ["nombre", "empresa", "tel", "producto", "detalle"];
  var msg = $("f-msg");
  var PHONE = /^[0-9+ ]+$/;

  // After a successful send, formsubmit.co returns here with ?enviado=1.
  try {
    if (new URLSearchParams(window.location.search).get("enviado") === "1") {
      var sent = $("f-sent");
      if (sent) sent.hidden = false;
    }
  } catch (e) {}

  // A product card's link picks its line in the form.
  [].forEach.call(document.querySelectorAll("[data-product]"), function (a) {
    a.addEventListener("click", function () { 
      fields.producto.value = a.getAttribute("data-product");
      fields.producto.dispatchEvent(new Event("change"));
    });
  });

  function val(k) {
    var el = fields[k];
    return el ? String(el.value || "").trim() : "";
  }

  function error(text, k) {
    msg.textContent = text;
    msg.classList.add("is-error");
    if (k && fields[k]) fields[k].focus();
  }

  // The script shows its own inline messages; without it, the browser's required rules apply.
  form.noValidate = true;
  var send = $("f-send");
  var sendLabel = $("f-send-label");
  var count = $("f-count");
  var tried = false;
  var errs = { nombre: $("e-nombre"), empresa: $("e-empresa"), tel: $("e-tel"), producto: $("e-producto"), detalle: $("e-detalle") };
  var REQ_MSG = { nombre: "Ingresa tu nombre.", empresa: "Ingresa el nombre de tu empresa.", tel: "Ingresa un teléfono de contacto.", producto: "Selecciona un producto.", detalle: "Cuéntanos qué necesitas." };

  function check(k) {
    var text = "";
    if (!val(k)) text = REQ_MSG[k];
    else if (k === "tel") {
      var tel = val("tel");
      if (!PHONE.test(tel) || tel.replace(/\D/g, "").length < 8) text = "Revisa el teléfono: solo números, espacios y + (mín. 8 dígitos).";
    }
    fields[k].setAttribute("aria-invalid", text ? "true" : "false");
    if (errs[k]) errs[k].textContent = text;
    return !text;
  }

  function updateCount() {
    if (count && fields.detalle) count.textContent = fields.detalle.value.length + "/1000";
  }
  updateCount();

  function setBusy(on) {
    if (!send) return;
    send.disabled = on;
    send.setAttribute("aria-busy", on ? "true" : "false");
    if (sendLabel) sendLabel.textContent = on ? "Enviando…" : "Enviar solicitud";
  }
  // Coming back with the browser's back button must not leave the button stuck.
  window.addEventListener("pageshow", function () { setBusy(false); });

  form.addEventListener("submit", function (e) {
    tried = true;
    var bad = required.filter(function (k) { return !check(k); });
    if (bad.length) {
      e.preventDefault();
      var onlyTel = bad.length === 1 && bad[0] === "tel" && val("tel");
      return error(onlyTel ? "Revisa el teléfono: solo números, espacios y +." : "Completa los campos obligatorios (*).", bad[0]);
    }
    msg.classList.remove("is-error");
    msg.textContent = "Enviando tu solicitud…";
    // Disable after the submission has started, so the form still posts.
    setTimeout(function () { setBusy(true); }, 0);
  });

  Object.keys(fields).forEach(function (k) {
    var el = fields[k];
    if (!el) return;
    var handler = function () {
      if (k === "detalle") updateCount();
      if (required.indexOf(k) === -1) return;
      if (tried) check(k);
      else if (val(k)) el.setAttribute("aria-invalid", "false");
    };
    el.addEventListener("input", handler);
    el.addEventListener("change", handler);
  });
})();
