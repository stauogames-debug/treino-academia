// ---- PWA: registro do service worker, uso offline e aviso de atualizações ----
//
// Só registra em HTTPS (ou localhost). O app continua funcionando sem
// service worker, e qualquer falha de atualização é ignorada.
(function(){
  function showUpdateNotice(){
    if(!document.body) return;
    var existing = document.getElementById("pwaUpdateNotice");
    if(existing){ existing.hidden = false; return; }
    var notice = document.createElement("section");
    notice.id = "pwaUpdateNotice";
    notice.className = "pwa-update";
    notice.setAttribute("role", "region");
    notice.setAttribute("aria-label", "Atualização disponível");

    var message = document.createElement("span");
    message.setAttribute("role", "status");
    message.setAttribute("aria-live", "polite");
    message.textContent = "Uma nova versão do app está pronta.";
    var actions = document.createElement("div");
    actions.className = "pwa-update-actions";
    var reload = document.createElement("button");
    reload.id = "pwaUpdateReload";
    reload.type = "button";
    reload.textContent = "Recarregar app";
    reload.addEventListener("click", function(){
      reload.disabled = true;
      var prepare = window.Treino && window.Treino.prepareForUpdate;
      Promise.resolve().then(function(){
        return typeof prepare === "function" ? prepare() : true;
      }).then(function(ready){
        if(ready) window.location.reload();
        else reload.disabled = false;
      }, function(){
        reload.disabled = false;
        message.textContent = "Não foi possível confirmar os salvamentos. Tente novamente.";
      });
    });
    var later = document.createElement("button");
    later.type = "button";
    later.className = "pwa-update-later";
    later.textContent = "Agora não";
    later.addEventListener("click", function(){ notice.hidden = true; });
    actions.appendChild(reload);
    actions.appendChild(later);
    notice.appendChild(message);
    notice.appendChild(actions);
    document.body.appendChild(notice);
  }

  function watchRegistration(registration){
    function watchWorker(worker){
      if(!worker || typeof worker.addEventListener !== "function") return;
      worker.addEventListener("statechange", function(){
        if(worker.state === "installed" && navigator.serviceWorker.controller) showUpdateNotice();
      });
    }
    if(registration.waiting && navigator.serviceWorker.controller) showUpdateNotice();
    if(typeof registration.addEventListener === "function"){
      registration.addEventListener("updatefound", function(){ watchWorker(registration.installing); });
    }
  }

  try {
    if(!("serviceWorker" in navigator)) return;
    var host = location.hostname;
    var seguro = location.protocol === "https:" || host === "localhost" || host === "127.0.0.1";
    if(!seguro) return;
    window.addEventListener("load", function(){
      try { navigator.serviceWorker.register("sw.js").then(watchRegistration).catch(function(){}); } catch(e){}
    });
  } catch(e){}
})();
