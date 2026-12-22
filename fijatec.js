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
    a.addEventListener("click", function () { fields.producto.value = a.getAttribute("data-product"); });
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

  form.addEventListener("submit", function (e) {
    var missing = required.filter(function (k) {
      var bad = !val(k);
      fields[k].setAttribute("aria-invalid", bad ? "true" : "false");
      return bad;
    });
    if (missing.length) { e.preventDefault(); return error("Completa los campos obligatorios (*).", missing[0]); }
    var tel = val("tel");
    if (!PHONE.test(tel) || tel.replace(/\D/g, "").length < 8) {
      e.preventDefault();
      fields.tel.setAttribute("aria-invalid", "true");
      return error("Revisa el teléfono: solo números, espacios y +.", "tel");
    }
    msg.classList.remove("is-error");
    msg.textContent = "Enviando tu solicitud…";
  });

  Object.keys(fields).forEach(function (k) {
    var el = fields[k];
    if (!el) return;
    el.addEventListener("input", function () { if (val(k)) el.setAttribute("aria-invalid", "false"); });
  });
})();
