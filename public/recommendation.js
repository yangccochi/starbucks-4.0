/* Dify client: server-side credentials remain in Vercel. */
(function(root){
  let sequence=0, controller=null, picks=[];
  const byId=id=>document.getElementById(id);
  function node(tag,text,cls){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;}
  function render(result,items,onSelect,icon,money){
    const grid=byId('aiPicks');grid.replaceChildren();picks=[];
    const list=Array.isArray(result.recommendations)?result.recommendations:[];
    for(const rec of list.slice(0,3)){
      const item=items.find(m=>m.id===rec.menu_id);
      if(!item||rec.available!==true||picks.some(m=>m.id===item.id))continue;
      picks.push(item);
      const card=node('article',undefined,'ai-pick');
      card.append(node('div',icon(item),'ai-pick-art'),node('span','PICK '+picks.length,'tag'),node('h3',item.name),node('strong',money(item.price),'price'),node('p',String(rec.reason||'Recommended from our current menu.'),'muted'));
      const button=node('button','Customize','btn primary');button.type='button';button.onclick=()=>onSelect(item);card.append(button);grid.append(card);
    }
    byId('aiStatus').textContent=picks.length?'Inspired by recent orders and your current context.':String(result.voice_response||'No matching beverages currently available.');
  }
  async function request(preferences,opts){
    const ticket=++sequence;if(controller)controller.abort();controller=new AbortController();
    const signal=controller.signal;const timer=setTimeout(()=>controller.abort(),65000);
    picks=[];byId('aiPicks').replaceChildren();byId('aiStatus').textContent='Finding your recommendations…';
    try{
      const response=await fetch('/api/recommendation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(preferences?{preferences}:{}),signal,cache:'no-store'});
      const data=await response.json();if(ticket!==sequence)return;
      if(!response.ok||data.success!==true||!data.recommendation||typeof data.recommendation!=='object')throw Error('Recommendation unavailable');
      const result=data.recommendation;if(!['ok','no_match'].includes(result.status)||!Array.isArray(result.recommendations))throw Error('Invalid recommendation');
      render(result,opts.items(),opts.select,opts.icon,opts.money);
      if(preferences)opts.say(picks.length||result.status==='no_match'?String(result.voice_response||'Please choose a recommended drink.'):'No matching menu items are available.');
    }catch(error){if(ticket!==sequence)return;byId('aiStatus').textContent='Recommendations are temporarily unavailable. You can still order from the menu.';if(preferences)opts.say('Recommendations are temporarily unavailable. You can still choose a drink.');}
    finally{clearTimeout(timer);}
  }
  function cancel(){sequence++;if(controller)controller.abort();}
  root.StarbucksRecommendation={request,cancel,getPicks:()=>picks.slice()};
})(window);
