/* Pure command parser. No network calls or automatic checkout. */
(function(root){
const norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').toLowerCase().replace(/[^a-z0-9가-힣]+/g,' ').trim();
const has=(s,w)=>(' '+s+' ').includes(' '+norm(w)+' ');
const base=s=>norm(s).replace(/\b(iced|hot|cold|caffe|cafe)\b/g,'').replace(/\s+/g,' ').trim();
function normalizeCommand(raw){return norm(raw).replace(/\b(icesd|ic ed|ice|ice d)\b/g,'iced').replace(/\b(capuccino|cappucino|capuchino)\b/g,'cappuccino').replace(/\b(americanos|lattes|cappuccinos|teas|mochas|frappuccinos)\b/g,w=>w.slice(0,-1));}
function temperature(m){const c=norm(m.category);return ['cold','iced'].includes(c)||/^iced\b/.test(norm(m.name))?'Cold':['hot','coffee'].includes(c)?'Hot':m.category;}
function parse(raw,menu,current,extras){
 const t=normalizeCommand(raw), out={options:{},extras:{},errors:[]}; let search=t;
 const strip=re=>{search=search.replace(re,' ');};
 const cold=/\b(iced|cold|ice)\b|아이스|차갑게|차가운/.test(t),hot=/\bhot\b|핫|따뜻/.test(t); if(cold&&hot)out.errors.push('Conflicting temperatures');
 if(/\b(cancel|reset)\b|취소/.test(t))return {cancel:true};
 if(/\b(two|three|four|five|[2-9]|\d{2,})\s+(cups?|drinks?|lattes?|americanos?|teas?)\b|[2-9]\s*잔|두\s*잔|세\s*잔/.test(t))out.errors.push('One item per order');
 for(const [v,re] of [['Tall',/\b(tall|small)\b|톨|스몰/],['Grande',/\b(grande|medium)\b|그란데|미디엄/],['Venti',/\b(venti|large)\b|벤티|라지/]])if(re.test(t))out.options.size=v;
 for(const [v,re] of [['Less',/\b(less sweet|less sugar|less sweetness|not too sweet)\b|덜 달게|당도 낮/],['Normal',/\b(normal sweetness|regular sweetness)\b|보통 당도|기본 당도/],['Extra',/\b(extra sweet|more sweet|more sugar)\b|더 달게|당도 높/]])if(re.test(t))out.options.sweet=v;
 const shot=/\b(?:(?:no|zero|remove|without|add|another|an|a|one|two|three|four|double|single|\d+)\s+)*(?:extra\s+)?(?:espresso\s+)?shots?\b|(?:에스프레소\s*)?샷\s*(?:추가\s*)?(?:한|두|세|[0-9]+)?\s*(?:번|개|회)?\s*(?:추가|빼|없이|제거)?/g;
 const sm=[...t.matchAll(shot)]; if(sm.length){const s=sm[0][0], n=s.match(/\b(\d+)\b|\b(two|double|three|four|zero)\b|두|세|\d+/); const count=n?({two:2,double:2,three:3,four:4,zero:0,두:2,세:3}[n[0]]??Number(n[0])):1; out.options.shots=/\b(no|zero|remove|without)\b|빼|없이|제거/.test(s)?0:count; if(out.options.shots>0&&/\b(add|another)\b|추가/.test(s)&& !/\b(with)\b/.test(t))out.relativeShots=true; strip(shot);}
 for(const [key,re] of Object.entries({oat:/\b(oat milk|oat)\b|오트\s*밀크|귀리\s*우유|오트/g,soy:/\b(soy milk|soya milk|soy)\b|두유/g,almond:/\b(almond milk|almond)\b|아몬드\s*우유/g,whole:/\b(whole milk|regular milk|whole)\b|일반\s*우유/g,skim:/\b(skim milk|nonfat milk|skim)\b|무지방\s*우유/g})){if(re.test(t)){out.options.milk=key;strip(re);}}
 const known=[{id:'vanilla_syrup',name:'vanilla syrup',ko:'바닐라 시럽'},{id:'hazelnut_syrup',name:'hazelnut syrup',ko:'헤이즐넛 시럽'},{id:'caramel_syrup',name:'caramel syrup',ko:'카라멜 시럽'},{id:'peach_syrup',name:'peach syrup',ko:'복숭아 시럽'},{id:'mocha_sauce',name:'mocha sauce',ko:'모카 소스'},{id:'whipped_cream',name:'whipped cream',ko:'휘핑크림'},{id:'chocolate_chips',name:'chocolate chips',ko:'초콜릿 칩'},{id:'caramel_drizzle',name:'caramel drizzle',ko:'카라멜 드리즐'}];
 for(const x of known){const names=[x.name,x.ko];for(const name of names){const w=norm(name);const re=new RegExp('(?:\\b(?:no|without|remove|add)\\s+)?'+w.replace(/ /g,'\\s*')+'(?:\\s*(?:빼|제거|없이|추가))?','g');const match=t.match(re);if(match){const off=/\b(no|without|remove)\b|빼|제거|없이/.test(match[0]);out.extras[x.id]=!off;if(!off&&!extras.some(e=>e.id===x.id))out.errors.push(x.name+' unavailable');strip(re);break;}}}
 const koNames={아메리카노:'americano',라떼:'latte',라테:'latte',카푸치노:'cappuccino',말차:'matcha',모카:'mocha',에스프레소:'espresso',프라푸치노:'frappuccino',바닐라:'vanilla',카라멜:'caramel',녹차:'matcha',홍차:'tea'};for(const [k,v] of Object.entries(koNames))search=search.replaceAll(k,' '+v+' ');search=norm(search);
 let matches=menu.filter(m=>has(search,base(m.name)));if(matches.length){const max=Math.max(...matches.map(m=>base(m.name).length));matches=matches.filter(m=>base(m.name).length===max);}
 if(!matches.length){const words=['americano','latte','cappuccino','mocha','matcha','espresso','tea','frappuccino','caramel','vanilla'].filter(w=>has(search,w));if(words.length)matches=menu.filter(m=>words.every(w=>base(m.name).includes(w)));}
 if(matches.length){if(cold||hot)matches=matches.filter(m=>temperature(m)===(cold?'Cold':'Hot'));else if(current&&matches.some(m=>m.id===current.id))matches=[current];else if(matches.length>1&&matches.filter(m=>temperature(m)==='Hot').length===1)matches=matches.filter(m=>temperature(m)==='Hot');if(matches.length===1)out.menu=matches[0];else out.errors.push(matches.length?'Which menu? '+matches.map(m=>m.name).join(', '):'Requested temperature unavailable');}
 else if((cold||hot)&&current){const variant=menu.find(m=>base(m.name)===base(current.name)&&temperature(m)===(cold?'Cold':'Hot'));if(variant)out.menu=variant;else out.errors.push('Requested temperature unavailable');}
 return out;
}
function classify(raw){
 const t=normalizeCommand(raw);
 const pick=t.match(/^(?:i ll take|i will take|i want|give me|select|choose|order|the)\s+(?:the\s+)?(first|second|third|1st|2nd|3rd|number [123])(?:\s+(?:one|drink|option))?\b(.*)$/);
 if(pick)return {type:'pick',index:({first:0,second:1,third:2,'1st':0,'2nd':1,'3rd':2,'number 1':0,'number 2':1,'number 3':2})[pick[1]],rest:pick[2].trim()};
 if(/^(?:can i (?:get|have)|could i (?:get|have)|i(?: d| would) like|give me|order)\b/.test(t)&&!/\b(something|recommend|suggest)\b/.test(t))return {type:'order'};
 if(/\b(recommend|recommendation|suggest|suggestion|what should i (drink|get|order)|what do you recommend|i feel|i am tired|i m tired|i am sleepy|i m sleepy|i need (energy|a boost)|something|surprise me|it s (cold|hot)|i am (cold|hot)|i m (cold|hot))\b|추천|피곤|졸려|기운이 없|뭐 마실|달달한 거|따뜻한 거|상쾌한 거/.test(t))return {type:'recommendation'};
 return {type:'order'};
}
function parseItems(raw,menu,extras){
 const t=normalizeCommand(raw).replace(/\b(?:can i get|can i have|could i get|i would like|i d like|give me|please)\b/g,'').trim();
 const parts=t.split(/\s+(?:and|plus)\s+(?=(?:(?:one|two|three|four|five|[1-9]\d*)\s+)?(?:(?:tall|grande|venti|iced|hot|cold|caffe|cafe|vanilla|caramel|hazelnut|matcha|peach)\s+)*(?:americano|latte|cappuccino|mocha|espresso|tea|frappuccino|cold brew)\b)/);
 return parts.map(part=>{const m=part.trim().match(/^(one|two|three|four|five|\d+)\s+/);const quantity=m?({one:1,two:2,three:3,four:4,five:5}[m[1]]||Number(m[1])):1;const result=parse(m?part.trim().slice(m[0].length):part,menu,null,extras);return {...result,quantity};});
}
root.StarbucksVoice={parse,norm,base,classify,parseItems,temperature};if(typeof module!=='undefined')module.exports=root.StarbucksVoice;
})(typeof window==='undefined'?globalThis:window);
