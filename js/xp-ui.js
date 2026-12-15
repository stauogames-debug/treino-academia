window.Treino = window.Treino || {};

Treino.paintXpHead = function(){
  var el = document.getElementById("xpHead");
  if(!el) return;
  Treino.xpLoadBook().then(function(book){
    if(book === null || !el.isConnected) return;
    var total = Object.keys(book).reduce(function(a, k){ return a + book[k]; }, 0);
    var p = Treino.progressoNivel(total);
    var before = 0;
    for(var n = 2; n <= p.level; n++) before += Treino.custoNivel(n);
    var next = before + p.next;
    el.innerHTML = '<span>Nível ' + p.level + ' · ' + total + ' / ' + next + ' XP</span>' +
      '<span class="xp-track"><i style="width:' + Math.max(0, Math.min(1, p.fraction)) * 100 + '%"></i></span>';
  });
};

Treino.mountXpEvolution = function(){
  var root = document.getElementById("body");
  if(!root) return;
  Treino.xpLoadBook().then(function(book){
    if(book === null || !root.isConnected) return;
    var total = Object.keys(book).reduce(function(a, k){ return a + book[k]; }, 0);
    var p = Treino.progressoNivel(total);
    var dates = Object.keys(book).sort().slice(-7).reverse();
    var block = document.createElement("section");
    block.className = "xp-evolution";
    block.innerHTML = '<h2>Nível e XP</h2><strong>Nível ' + p.level + '</strong>' +
      '<div class="xp-track"><i style="width:' + Math.max(0, Math.min(1, p.fraction)) * 100 + '%"></i></div>' +
      '<p>' + total + ' XP no total · ' + p.current + ' / ' + p.next + ' XP neste nível</p>' +
      '<ul>' + dates.map(function(d){ return '<li>' + d + ' · ' + book[d] + ' XP</li>'; }).join('') + '</ul>';
    root.insertBefore(block, root.firstChild);
  });
};
