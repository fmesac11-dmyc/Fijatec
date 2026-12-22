/* FIJANDES: quote form → WhatsApp. User input only ever reaches the URL through
   encodeURIComponent and the page only through textContent. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var form = $("x-form");
  if (!form) return;

  var WA = "https://wa.me/56952060911?text=";
  var LIMITS = { nombre: 100, empresa: 100, rut: 12, tel: 20, producto: 60, detalle: 1000 };
  var fields = { nombre: $("f-nombre"), empresa: $("f-empresa"), rut: $("f-rut"), tel: $("f-tel"), producto: $("f-producto"), detalle: $("f-detalle") };
  var required = ["nombre", "empresa", "tel", "producto", "detalle"];
  var msg = $("f-msg"), send = $("f-send");
  var PHONE = /^[0-9+ ]+$/;

  // A product card's link picks its line in the form.
  [].forEach.call(document.querySelectorAll("[data-product]"), function (a) {
    a.addEventListener("click", function () { fields.producto.value = a.getAttribute("data-product"); });
  });

  function val(k) {
    var el = fields[k];
    if (!el) return "";
    return String(el.value || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, LIMITS[k]);
  }

  function phoneOk(v) {
    return PHONE.test(v) && v.replace(/\D/g, "").length >= 8;
  }

  function error(text, k) {
    msg.textContent = text;
    msg.classList.add("is-error");
    if (k && fields[k]) fields[k].focus();
  }

  function open(url) {
    var w = null;
    try { w = window.open("", "_blank"); } catch (e) { w = null; }
    if (w) {
      try { w.opener = null; w.location.replace(url); return; } catch (e) { try { w.close(); } catch (e2) {} }
    }
    window.location.href = url;
  }

  function submit() {
    var missing = required.filter(function (k) {
      var bad = !val(k);
      fields[k].setAttribute("aria-invalid", bad ? "true" : "false");
      return bad;
    });
    if (missing.length) return error("Completa los campos obligatorios (*).", missing[0]);
    if (!phoneOk(val("tel"))) {
      fields.tel.setAttribute("aria-invalid", "true");
      return error("Revisa el teléfono: solo números, espacios y +.", "tel");
    }
    msg.classList.remove("is-error");
    var m = "Hola FIJANDES, quiero cotizar." +
      "\nNombre: " + val("nombre") +
      "\nEmpresa: " + val("empresa") +
      "\nRUT: " + (val("rut") || "-") +
      "\nTeléfono: " + val("tel") +
      "\nProducto: " + val("producto") +
      "\nDetalle: " + val("detalle");
    open(WA + encodeURIComponent(m));
    msg.textContent = "Abrimos WhatsApp con tu solicitud. Solo falta presionar enviar.";
  }

  send.addEventListener("click", submit);
  Object.keys(fields).forEach(function (k) {
    var el = fields[k];
    if (!el) return;
    el.addEventListener("input", function () { if (val(k)) el.setAttribute("aria-invalid", "false"); });
    if (k !== "detalle") el.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); submit(); } });
  });
})();
