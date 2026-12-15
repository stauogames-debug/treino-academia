window.Treino = window.Treino || {};

Treino.mountBackupUi = function(context){
  var DAYS = context.days;
  var state = context.state;
  var todayStr = context.todayStr;
  var render = context.render;
  var showSavedToast = context.showSavedToast;
  var readAllFresh = context.readAllFresh;
  var resetCaches = context.resetCaches;

  // ---------- Backup (exportar / importar) ----------

  function slugList(){ return DAYS.map(function(d){ return d.slug; }); }

  function bindBackupEvents(){
    document.getElementById("exportBackup").addEventListener("click", exportBackup);
    document.getElementById("importBackup").addEventListener("click", function(){
      document.getElementById("importFile").click();
    });
    document.getElementById("importFile").addEventListener("change", function(){
      var file = this.files && this.files[0];
      this.value = ""; // permite escolher o mesmo arquivo de novo depois
      handleImportFile(file);
    });
    document.getElementById("copyBackup").addEventListener("click", copyBackup);
    document.getElementById("pasteBackup").addEventListener("click", function(){
      document.getElementById("copyBox").hidden = true;
      var box = document.getElementById("pasteBox");
      box.hidden = false;
      try { document.getElementById("pasteText").focus(); } catch(e){}
    });
    document.getElementById("pasteCancel").addEventListener("click", function(){
      document.getElementById("pasteText").value = "";
      document.getElementById("pasteBox").hidden = true;
    });
    document.getElementById("pasteImport").addEventListener("click", function(){
      handleImportText(document.getElementById("pasteText").value, "texto");
    });
    refreshLastBackup();
  }

  // ---- Lembrete do último backup (preferência do aparelho; nunca atrapalha o app) ----

  function refreshLastBackup(){
    if(!document.getElementById("backupLast")) return;
    Treino.storageGet(Treino.LASTBACKUP_KEY).then(function(res){
      return (res && res.value) ? String(res.value) : "";
    }, function(){ return null; }).then(function(v){
      var el = document.getElementById("backupLast");
      if(!el) return;                      // a tela mudou enquanto lia
      if(v === null){ el.textContent = ""; el.classList.remove("stale"); return; } // leitura falhou: não mostra nada
      var d = Treino.describeLastBackup(v);
      el.textContent = d.text;
      el.classList.toggle("stale", d.stale);
    });
  }

  function markBackupDone(){
    Treino.storageSet(Treino.LASTBACKUP_KEY, new Date().toISOString()).catch(function(){}).then(refreshLastBackup);
  }

  // ---- Copiar backup para a área de transferência ----

  function writeClipboard(text){
    try {
      if(navigator.clipboard && typeof navigator.clipboard.writeText === "function"){
        return Promise.resolve(navigator.clipboard.writeText(text));
      }
    } catch(e){}
    return Promise.reject(new Error("sem área de transferência"));
  }

  function showCopyFallback(text){
    var box = document.getElementById("copyBox");
    var ta = document.getElementById("copyText");
    if(!box || !ta) return;
    ta.value = text;
    box.hidden = false;
    try { ta.focus(); ta.select(); ta.setSelectionRange(0, text.length); } catch(e){}
  }

  function copyBackup(){
    readAllFresh(function(cur){
      if(cur.failed.length){
        alert("Não foi possível ler os dados de: " + failedLabels(cur.failed) +
          ".\nO backup não foi copiado para não sair incompleto. Recarregue a página e tente de novo.");
        return;
      }
      var text = JSON.stringify(Treino.buildBackup(slugList(), cur.edits, cur.hists, cur.descanso, cur.xp));
      var box = document.getElementById("copyBox");
      if(box) box.hidden = true;
      writeClipboard(text).then(function(){
        markBackupDone();
        showSavedToast("Backup copiado");
      }, function(){
        // Sem permissão ou sem API: mostra o texto para copiar à mão.
        // Não conta como backup feito (não dá para saber se o usuário copiou).
        showCopyFallback(text);
      });
    });
  }

  // Lê o estado ATUAL de todos os dias direto do storage (sem usar o cache
  // da tela). Dias que não puderam ser lidos vão em "failed" e ficam fora de
  // edits/hists, para nunca exportar um dia como se estivesse vazio.
  function stamp(){
    var d = new Date();
    var p = function(n){ return (n < 10 ? "0" : "") + n; };
    return todayStr() + "-" + p(d.getHours()) + p(d.getMinutes());
  }

  function downloadJson(filename, text){
    var blob = new Blob([text], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function(){ document.body.removeChild(a); URL.revokeObjectURL(url); }, 1000);
  }

  function failedLabels(list){
    return list.map(function(d){ return d.label; }).join(", ");
  }

  function exportBackup(){
    readAllFresh(function(cur){
      if(cur.failed.length){
        alert("Não foi possível ler os dados de: " + failedLabels(cur.failed) +
          ".\nO backup não foi gerado para não sair incompleto. Recarregue a página e tente de novo.");
        return;
      }
      var backup = Treino.buildBackup(slugList(), cur.edits, cur.hists, cur.descanso, cur.xp);
      downloadJson("treino-backup-" + stamp() + ".json", JSON.stringify(backup, null, 2));
      markBackupDone();
      showSavedToast("Backup exportado");
    });
  }

  function handleImportFile(file){
    if(!file) return;
    if(state.editMode){ alert("Feche a edição do treino antes de importar."); return; }
    if(file.size > Treino.BACKUP_MAX_BYTES){
      alert("Arquivo grande demais para ser um backup do Treino da Semana.");
      return;
    }
    var reader = new FileReader();
    reader.onerror = function(){ alert("Não foi possível ler o arquivo."); };
    reader.onload = function(){ handleImportText(String(reader.result), "arquivo"); };
    reader.readAsText(file);
  }

  // Valida o texto de um backup (vindo de arquivo ou colado) e segue para a
  // confirmação. "origem" só muda a palavra usada nas mensagens.
  function handleImportText(text, origem){
    if(state.editMode){ alert("Feche a edição do treino antes de importar."); return; }
    if(!text || !text.trim()){
      alert("Cole o texto do backup no campo antes de importar.");
      return;
    }
    if(text.length > Treino.BACKUP_MAX_BYTES){
      alert("Texto grande demais para ser um backup do Treino da Semana.");
      return;
    }
    var obj;
    try { obj = JSON.parse(text); }
    catch(e){ alert("Importação cancelada: " + (origem === "texto" ? "o texto" : "o arquivo") + " não é um JSON válido."); return; }
    var res = Treino.validateBackup(obj, slugList());
    if(!res.ok){ alert("Importação cancelada: " + res.error); return; }
    confirmAndImport(res);
  }

  function confirmAndImport(res){
    var labels = DAYS.filter(function(d){ return res.days[d.slug]; })
      .map(function(d){ return d.label; }).join(", ");
    var when = "";
    if(res.exportedAt){
      var dt = new Date(res.exportedAt);
      if(!isNaN(dt.getTime())) when = dt.toLocaleString("pt-BR");
    }
    var msg = "Importar este backup?\n\n" +
      (when ? "Gerado em: " + when + "\n" : "") +
      "Dias no arquivo: " + labels + "\n" +
      "Treinos editados: " + res.stats.edits + "\n" +
      "Registros de carga: " + res.stats.records +
      (res.stats.dropped ? "\nItens inválidos ignorados: " + res.stats.dropped : "") +
      "\n\nIsso SUBSTITUI o treino e o histórico desses dias neste aparelho. " +
      (res.xpMode === "replace" ? "O livro de XP será substituído pelo do arquivo. " : "Como o arquivo é v1/v2, o XP local é mantido e comparado ao histórico importado. ") +
      "Antes, um backup do estado atual será baixado automaticamente.";
    if(!confirm(msg)) return;

    readAllFresh(function(cur){
      if(cur.failed.length &&
         !confirm("Não foi possível ler os dados atuais de: " + failedLabels(cur.failed) +
           ".\nEles ficarão FORA do backup automático e serão substituídos. Importar mesmo assim?")){
        return;
      }
      // Backup automático do que deu para ler (só se houver algo a guardar).
      var hasData = Object.keys(cur.edits).some(function(k){
        return cur.edits[k] || Object.keys(cur.hists[k] || {}).length;
      }) || cur.descanso.length > 0 || Object.keys(cur.xp || {}).length > 0;
      if(hasData){
        var prev = Treino.buildBackup(slugList(), cur.edits, cur.hists, cur.descanso, cur.xp);
        downloadJson("treino-backup-antes-da-importacao-" + stamp() + ".json", JSON.stringify(prev, null, 2));
      }

      var writes = [];
      var xpWrite = null;
      if(res.xpMode === "replace"){
        if(cur.failed.every(function(x){return x.label!=="XP";})) xpWrite = res.xp || {};
      } else {
        // v1/v2 não continham livro: conserva o local e aumenta apenas os
        // pontos das datas importadas quando o histórico importado os justifica.
        var localBook = cur.xp || {}, mergedHists = {}, mergedDays = [];
        DAYS.forEach(function(d){
          var imported=res.days[d.slug], hist=imported?imported.history:(cur.hists[d.slug]||{}), edit=imported?imported.edit:cur.edits[d.slug];
          mergedHists[d.slug]=hist; var eff=edit||Treino.effectiveDay(d,null); eff.slug=d.slug; mergedDays.push(eff);
        });
        var dates={};Object.keys(res.days).forEach(function(slug){Object.keys(mergedHists[slug]||{}).forEach(function(k){(mergedHists[slug][k]||[]).forEach(function(e){if(e.date)dates[e.date]=1;});});});
        var book=Object.assign({},localBook), hs=mergedDays.map(function(d){return mergedHists[d.slug]||{};}), trained={};
        hs.forEach(function(h){Object.keys(h).forEach(function(k){(h[k]||[]).forEach(function(e){if(/^\d+(?:[.,]\d+)?$/.test(String(e.repsDone||"").trim()))trained[e.date]=1;});});});
        Object.keys(dates).forEach(function(date){var recalculated=Treino.xpRecalcDate(date,book,hs,mergedDays,cur.descanso,Object.keys(trained).sort());var max=Math.max(localBook[date]||0,recalculated[date]||0);if(max)recalculated[date]=max;else delete recalculated[date];book=recalculated;});
        if(cur.failed.every(function(x){return x.label!=="XP";})) xpWrite=book;
      }
      DAYS.forEach(function(d){
        var day = res.days[d.slug];
        if(!day) return;
        writes.push(Treino.storageSet("treino:" + d.slug, JSON.stringify(day.history)));
        writes.push(day.edit ? Treino.saveDayEdit(d.slug, day.edit) : Treino.clearDayEdit(d.slug));
      });
      writes.push(Treino.storageSet("treino:descanso", JSON.stringify(res.descanso || [])));
      if(xpWrite !== null) writes.push(Treino.storageSet("treino:xp", JSON.stringify(xpWrite)));
      Promise.all(writes).then(function(){
        resetCaches();
        render();
        showSavedToast("Backup importado");
      }, function(){
        resetCaches();
        render();
        alert("Falha ao gravar parte dos dados. Recarregue a página. O backup do estado anterior foi baixado" +
          (hasData ? "." : " (não havia nada para guardar)."));
      });
    });
  }

  bindBackupEvents();
};
