/* FIJANDES: page helpers. The form posts natively to formsubmit.co;
   this script formats and checks fields before sending, shows the
   success panel after ?enviado=1, and reveals the floating WhatsApp
   button on phones once the reader scrolls. */
(function () {
  "use strict";
  var doc = document;
  var $ = function (id) { return doc.getElementById(id); };
  doc.documentElement.classList.add("x-js");

  /* Floating WhatsApp: on phones it waits until the hero stats are scrolled past,
     so it never covers them on first load. */
  var wa = doc.querySelector(".x-wa");
  var stats = doc.querySelector(".x-statsbar");
  if (wa) {
    var onScroll = function () {
      var limit = stats ? stats.getBoundingClientRect().bottom : 0;
      wa.classList.toggle("is-shown", limit < window.innerHeight - 90 || window.scrollY > 400);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
  }

  var form = $("x-form");
  if (!form) return;

  var fields = { nombre: $("f-nombre"), empresa: $("f-empresa"), rut: $("f-rut"), tel: $("f-tel"), producto: $("f-producto"), detalle: $("f-detalle") };
  var required = ["nombre", "empresa", "rut", "tel", "producto", "detalle"];
  var msg = $("f-msg");

  /* After a successful send, formsubmit.co returns here with ?enviado=1:
     the success panel takes the form's place. */
  try {
    if (new URLSearchParams(window.location.search).get("enviado") === "1") {
      var done = $("f-done");
      var head = $("f-head");
      if (done) {
        form.hidden = true;
        form.style.display = "none";
        if (head) head.style.display = "none";
        done.hidden = false;
        var show = function () {
          var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          ($("f-card") || done).scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
          try { done.focus({ preventScroll: true }); } catch (e) { done.focus(); }
        };
        if (doc.readyState === "complete") setTimeout(show, 50);
        else window.addEventListener("load", function () { setTimeout(show, 50); });
      }
    }
  } catch (e) {}

  /* A product card's link picks its line in the form. */
  [].forEach.call(doc.querySelectorAll("[data-product]"), function (a) {
    a.addEventListener("click", function () {
      fields.producto.value = a.getAttribute("data-product");
      fields.producto.dispatchEvent(new Event("change"));
    });
  });

  /* ---------- RUT: 12.345.678-9, check digit mod 11, K allowed ---------- */
  function rutClean(v) {
    var s = String(v || "").toUpperCase().replace(/[^0-9K]/g, "");
    // K is only valid as the check digit, at the end.
    var last = s.slice(-1);
    s = s.slice(0, -1).replace(/K/g, "") + last;
    return s.slice(0, 9);
  }
  function rutFormat(v) {
    var s = rutClean(v);
    if (s.length < 2) return s;
    var body = s.slice(0, -1), dv = s.slice(-1);
    return body.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "-" + dv;
  }
  function rutValid(v) {
    var s = rutClean(v);
    if (s.length < 8) return false;
    var body = s.slice(0, -1), dv = s.slice(-1);
    if (!/^\d+$/.test(body)) return false;
    var sum = 0, mul = 2;
    for (var i = body.length - 1; i >= 0; i--) {
      sum += parseInt(body.charAt(i), 10) * mul;
      mul = mul === 7 ? 2 : mul + 1;
    }
    var r = 11 - (sum % 11);
    var expected = r === 11 ? "0" : r === 10 ? "K" : String(r);
    return dv === expected;
  }

  /* ---------- Phone: +56 9 XXXX XXXX, 9 digits ---------- */
  function telDigits(v) {
    var s = String(v || "").trim();
    var d;
    if (s.indexOf("+56") === 0) d = s.slice(3).replace(/\D/g, "");
    else {
      d = s.replace(/\D/g, "");
      if (d.length > 9 && d.indexOf("56") === 0) d = d.slice(2);
    }
    if (d.length > 9 && d.indexOf("56") === 0) d = d.slice(2);
    return d.slice(0, 9);
  }
  function telFormat(v) {
    var d = telDigits(v);
    if (!d) return "";
    var out = "+56 " + d.charAt(0);
    if (d.length > 1) out += " " + d.slice(1, 5);
    if (d.length > 5) out += " " + d.slice(5);
    return out;
  }

  /* Keeps the caret beside the same typed character after reformatting. */
  function prefixLen(k, s) { return k === "tel" && s.indexOf("+56") === 0 ? 3 : 0; }
  function isSig(k, ch) { return k === "rut" ? /[0-9K]/i.test(ch) : /\d/.test(ch); }
  function sigCount(k, s, end) {
    var n = 0;
    for (var i = prefixLen(k, s); i < end; i++) if (isSig(k, s.charAt(i))) n++;
    return n;
  }
  function posAfter(k, s, n) {
    var start = prefixLen(k, s);
    if (n === 0) return k === "tel" && s ? Math.min(4, s.length) : start;
    for (var i = start; i < s.length; i++) {
      if (isSig(k, s.charAt(i))) { n--; if (n === 0) return i + 1; }
    }
    return s.length;
  }
  function attachFormat(k, fmt) {
    var el = fields[k];
    if (!el) return;
    var prev = el.value;
    el.addEventListener("beforeinput", function () { prev = el.value; });
    el.addEventListener("input", function (e) {
      var raw = el.value;
      var caret = el.selectionStart == null ? raw.length : el.selectionStart;
      // Backspace over a dot, dash or space: remove the character before it instead.
      if (e && e.inputType === "deleteContentBackward" && sigCount(k, raw, raw.length) === sigCount(k, prev, prev.length)) {
        var i = caret - 1;
        while (i >= prefixLen(k, raw) && !isSig(k, raw.charAt(i))) i--;
        if (i >= prefixLen(k, raw)) { raw = raw.slice(0, i) + raw.slice(i + 1); caret = i; }
      }
      var n = sigCount(k, raw, caret);
      var atEnd = caret >= raw.length;
      var next = fmt(raw);
      el.value = next;
      prev = next;
      if (doc.activeElement === el) {
        var p = atEnd ? next.length : posAfter(k, next, n);
        try { el.setSelectionRange(p, p); } catch (err) {}
      }
    });
  }
  attachFormat("rut", rutFormat);
  attachFormat("tel", telFormat);

  /* ---------- Validation ---------- */
  function val(k) {
    var el = fields[k];
    return el ? String(el.value || "").trim() : "";
  }

  form.noValidate = true;
  var send = $("f-send");
  var sendLabel = $("f-send-label");
  var count = $("f-count");
  var tried = false;
  var errs = { nombre: $("e-nombre"), empresa: $("e-empresa"), rut: $("e-rut"), tel: $("e-tel"), producto: $("e-producto"), detalle: $("e-detalle") };
  var REQ_MSG = {
    nombre: "Ingresa tu nombre.",
    empresa: "Ingresa el nombre de tu empresa.",
    rut: "Ingresa el RUT de tu empresa.",
    tel: "Ingresa un teléfono de contacto.",
    producto: "Selecciona un producto.",
    detalle: "Cuéntanos qué necesitas."
  };

  function check(k) {
    var text = "";
    if (!val(k)) text = REQ_MSG[k];
    else if (k === "rut" && !rutValid(val("rut"))) {
      text = rutClean(val("rut")).length < 8
        ? "El RUT parece incompleto. Ejemplo: 12.345.678-9."
        : "Revisa el RUT: el dígito verificador no coincide.";
    } else if (k === "tel" && telDigits(val("tel")).length !== 9) {
      text = "El teléfono debe tener 9 dígitos, por ejemplo +56 9 1234 5678.";
    }
    fields[k].setAttribute("aria-invalid", text ? "true" : "false");
    if (errs[k] && errs[k].textContent !== text) errs[k].textContent = text;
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
    if (fields.rut) fields.rut.value = rutFormat(fields.rut.value);
    if (fields.tel) fields.tel.value = telFormat(fields.tel.value);
    var bad = required.filter(function (k) { return !check(k); });
    if (bad.length) {
      e.preventDefault();
      var empty = bad.some(function (k) { return !val(k); });
      msg.textContent = empty ? "Completa los campos obligatorios (*)." : "Revisa los campos marcados.";
      msg.classList.add("is-error");
      fields[bad[0]].focus();
      return;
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
      if (tried) check(k);
      else if (val(k) && el.getAttribute("aria-invalid") === "true") check(k);
    };
    el.addEventListener("input", handler);
    el.addEventListener("change", handler);
    // RUT and phone get a friendly check as soon as the reader leaves them filled in.
    if (k === "rut" || k === "tel") {
      el.addEventListener("blur", function () { if (val(k) || tried) check(k); });
    }
  });
})();
