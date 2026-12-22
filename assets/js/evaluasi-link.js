// Tautan ke modul evaluasi sumatif dan CBT yang dipertahankan dari versi sebelumnya.
(function(){
  function add(){
    const sidebar=document.querySelector('.sidebar');
    if(sidebar && !document.getElementById('navEvaluasi')){
      const label=document.createElement('div'); label.className='navlabel'; label.textContent='EVALUASI';
      const a=document.createElement('a'); a.id='navEvaluasi'; a.className='navbtn'; a.href='evaluasi/'; a.innerHTML='<span>📝</span> Latihan Sumatif & CBT';
      sidebar.append(label,a);
    }
    const actions=document.querySelector('.top-actions');
    if(actions && !document.getElementById('topEvaluasi')){
      const a=document.createElement('a'); a.id='topEvaluasi'; a.className='btn soft'; a.href='evaluasi/'; a.textContent='Sumatif & CBT'; actions.appendChild(a);
    }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',add); else add();
  const obs=new MutationObserver(add); obs.observe(document.documentElement,{childList:true,subtree:true});
})();
