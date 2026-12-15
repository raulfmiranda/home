(function () {
  "use strict";

  var SENHA_CORRETA = "s";
  var PARAM_NOME = "s";
  var PARAM_VALOR = "s";

  function getQueryParam(nome) {
    return new URLSearchParams(window.location.search).get(nome);
  }

  function liberarAcesso() {
    document.documentElement.style.visibility = "visible";
    var overlay = document.getElementById("auth-overlay");
    if (overlay) overlay.remove();
  }

  function bloquearAcesso() {
    document.documentElement.style.visibility = "hidden";

    var overlay = document.createElement("div");
    overlay.id = "auth-overlay";
    overlay.style.cssText = [
      "position:fixed", "inset:0", "z-index:999999", "display:flex",
      "align-items:center", "justify-content:center", "background:#0f0b24",
      "font-family:'Space Grotesk',system-ui,sans-serif", "color:#f5f2ff", "visibility:visible"
    ].join(";");

    overlay.innerHTML =
      '<div style="background:#19133a;padding:32px;border:1px solid #2c2360;border-radius:18px;text-align:center;width:min(360px,92vw)">' +
        '<h2 style="margin:0 0 8px;font-family:Fraunces,Georgia,serif;font-size:1.7rem;font-weight:600">Acesso restrito</h2>' +
        '<p style="margin:0 0 16px;font-size:1rem;color:#c9c2ee">Digite a senha para continuar</p>' +
        '<input type="text" id="auth-password-input" inputmode="none" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Senha" style="width:100%;padding:10px;border-radius:10px;border:2px solid #4b36c9;background:#0f0b24;color:transparent;font-size:1rem;box-sizing:border-box;margin-bottom:12px;caret-color:transparent;text-shadow:none;-webkit-text-security:none">' +
        '<p id="auth-field-status" role="status" aria-live="polite" style="margin:0 0 12px;font-size:.9rem;color:#c9c2ee">Campo vazio</p>' +
        '<button id="auth-submit-btn" type="button" style="width:100%;padding:11px;border:0;border-radius:999px;background:#ff5fd2;color:#0f0b24;font:inherit;font-weight:600;cursor:pointer">Entrar</button>' +
        '<p id="auth-error-msg" role="alert" style="color:#ff8274;font-size:.85rem;margin:12px 0 0;visibility:hidden">Senha incorreta.</p>' +
      '</div>';

    document.documentElement.appendChild(overlay);

    var input = document.getElementById("auth-password-input");
    var button = document.getElementById("auth-submit-btn");
    var status = document.getElementById("auth-field-status");
    var error = document.getElementById("auth-error-msg");

    function atualizarStatus() {
      status.textContent = input.value.length ? "Campo preenchido" : "Campo vazio";
      error.style.visibility = "hidden";
    }

    function tentarLogin() {
      if (input.value === SENHA_CORRETA) {
        liberarAcesso();
      } else {
        input.value = "";
        atualizarStatus();
        error.style.visibility = "visible";
        input.focus();
      }
    }

    input.addEventListener("input", atualizarStatus);
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") tentarLogin();
    });
    button.addEventListener("click", tentarLogin);
    input.focus();
  }

  if (getQueryParam(PARAM_NOME) === PARAM_VALOR) {
    document.documentElement.style.visibility = "visible";
  } else if (document.readyState === "loading") {
    document.documentElement.style.visibility = "hidden";
    document.addEventListener("DOMContentLoaded", bloquearAcesso);
  } else {
    bloquearAcesso();
  }
})();
