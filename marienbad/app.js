(() => {
'use strict';
const base=window.MARIENBAD_DATA, $=id=>document.getElementById(id), KEY='marienbad.edits.v1';
const isPublic=base.edition==='public';
const stateNames={implemented:'已实现',verify:'待验证',planned:'未来 / AI 建议',unknown:'未知'};
const stages={partial:'待验证',available:'待线上核验',unknown:'进展未确认',empty:'空仓库'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hiddenProjects=new Set(base.dashboardHidden??[]);
const projects=base.projects.filter(p=>!hiddenProjects.has(p.id));
const relations=base.relations.filter(r=>!hiddenProjects.has(r.source)&&!hiddenProjects.has(r.target));
let edits={},editing=null;
if(!isPublic)try{const v=JSON.parse(localStorage.getItem(KEY)||'{}');if(v&&typeof v==='object'&&!Array.isArray(v))edits=v;}catch{}
function projectList(){return projects.map(p=>({...p,...Object.fromEntries(['goal','current','future','editedOn'].filter(k=>typeof edits[p.id]?.[k]==='string').map(k=>[k,edits[p.id][k]]))}));}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),4000);}
function persist(next){try{localStorage.setItem(KEY,JSON.stringify(next));edits=next;return true;}catch{toast('浏览器无法保存。请允许本地存储后重试。');return false;}}
const groups=[...new Set(projects.map(p=>p.group))];
$('group-filter').innerHTML='<option value="">全部领域</option>'+groups.map(group=>`<option>${esc(group)}</option>`).join('');
$('stage-filter').innerHTML='<option value="">全部状态</option>'+Object.entries(stages).map(([id,label])=>`<option value="${id}">${label}</option>`).join('');

const catalog=new Map(projects.map(p=>[p.id,p]));
const link=id=>'#project/'+encodeURIComponent(id);
const external=(url,title)=>`<a target="_blank" rel="noopener" href="${esc(url)}">${esc(title)} ↗</a>`;
const byId=id=>projectList().find(p=>p.id===id);
const neighbors=id=>relations.filter(r=>[r.source,r.target].includes(id));
const other=(r,id)=>r.source===id?r.target:r.source;
const iconPaths={
 book:'M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 5v15',
 film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m10 0h4M3 15h4m10 0h4M7 12h10',
 chart:'M3 3v18h18M7 16v-4m6 4V9m6 7V4',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 spark:'M10 4q1 9 8 9-7 1-8 9-1-8-8-9 7 0 8-9M19 2v6M16 5h6',
 notes:'M4 3h16v18H4zM8 3v18M12 8h5m-5 4h4',
 subs:'M2 5h20v14H2zM6 11h4m4 0h4M6 15h2m4 0h6',
 pulse:'M2 12h5l3-9 4 18 3-9h5',
 hill:'M2 20 10 5l4 7 3-5 6 13zM7 11l3 2 2-3',
 box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10',
 arrow:'M3 12h17m-7-7 7 7-7 7', back:'M21 12H4m7-7-7 7 7 7',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17'
};
const icon=name=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${iconPaths[name]}"/></svg>`;

const profile=p=>base.delivery?.[p.id];
const phase=p=>profile(p)?.phase||stages[p.stage];
const resources=new Map();
function include(r){
 const old=resources.get(r.url);
 if(old)old.ids=[...new Set([...old.ids,...r.ids])];
 else resources.set(r.url,{...r});
}
for(const r of base.resources||[])include(r);
for(const p of projects){
 if(p.repository)include({ids:[p.id],title:p.id,url:p.repository,type:'GitHub',role:'仓库',date:p.observedOn});
 for(const s of p.sources)include({ids:[p.id],title:s.title,url:s.url,type:'GitHub',role:'技术依据',date:p.observedOn});
}
const items=[...resources.values()];
const health=p=>`<span class="signal" data-tone="${esc(profile(p).health)}">${esc(profile(p).health)}</span>`;
const titleLink=p=>`<a class="name g${groupIndex(p)}" href="${link(p.id)}">${icon(positions[p.id]?.[2]||'layers')}${esc(short(p.id))}</a>`;
function dashboard(list){
 const phases=[...new Set(projects.map(phase))];
 return `<div class="counts">${phases.map(key=>{
  const count=list.filter(p=>phase(p)===key).length;
  return `<button data-phase="${esc(key)}" aria-pressed="${$('stage-filter').value===key}">${esc(key)} <b>${count}</b></button>`;
 }).join('')}</div>
 <div class="board ledger"><div class="line head"><span>项目 / 类型</span><span>阶段 · 健康度</span><span>最近记录</span><span>下一步建议</span></div>
 ${list.slice().sort((a,b)=>profile(b).date.localeCompare(profile(a).date)).map(p=>{
 const x=profile(p);
 return `<div class="line"><div>${titleLink(p)}<small>${x.type} · ${x.date}</small></div><div>${phase(p)} ${health(p)}</div><div>${esc(edits[p.id]?p.current:x.summary)}</div><div>${esc(x.next)}</div></div>`;
 }).join('')}</div><p class="hint">日期对应交接记录或资料核对日。健康度是基于记录的判断。旧快照未确认的事项不会自动标为阻塞。</p>`;
}
let resourceType='',resourceId='',treeMode=false;
function options(pairs,choice){return pairs.map(([id,text])=>`<option value="${esc(id)}" ${choice===id?'selected':''}>${esc(text)}</option>`).join('')}
function library(list,inside=false){
 const ids=new Set(list.map(p=>p.id)),q=inside?'':$('search').value.toLowerCase().trim();
 const found=items.filter(r=>r.ids.some(id=>ids.has(id)&&(inside||!resourceId||id===resourceId))&&
  (inside||!resourceType||r.type===resourceType)&&(!q||[r.type,r.title,r.role,r.url,...r.ids.map(short),...r.ids].join(' ').toLowerCase().includes(q)));
 const types=[...new Set(items.map(r=>r.type))];
 const controls=inside?'':`<div class="filters shelf"><button data-tree aria-pressed="${treeMode}">${treeMode?'查看列表':'查看资源地图'}</button><select id="owner" aria-label="所属项目"><option value="">全部项目</option>${options(projects.map(p=>[p.id,short(p.id)]),resourceId)}</select>
 <select id="format" aria-label="资源类型"><option value="">全部类型</option>${options(types.map(t=>[t,t]),resourceType)}</select><strong>${found.length} 项资源</strong></div>`;
 if(!inside&&treeMode&&found.length){
  const grouped=list.filter(p=>(!resourceId||p.id===resourceId)&&found.some(r=>r.ids.includes(p.id)));
  return controls+'<div class="board tree">'+grouped.map(p=>`<div class="branch">${titleLink(p)}<div>${types.map(t=>{
   const subset=found.filter(r=>r.type===t&&r.ids.includes(p.id));
   return subset.length?`<div class="twig"><strong>${esc(t)}</strong><div>${subset.map(r=>`<span>${r.url.startsWith('~/')?`<button data-copy="${esc(r.url)}">${esc(r.title)} · 复制路径</button>`:external(r.url,r.title)}${r.ids.filter(id=>id!==p.id).map(id=>` <a class="shared" href="${link(id)}">同属 ${esc(short(id))}</a>`).join('')}</span>`).join('')}</div></div>`:'';
  }).join('')}</div></div>`).join('')+'</div>';
 }
 return controls+(found.length?`<div class="board">${types.map(type=>{
 const rows=found.filter(r=>r.type===type);
 return rows.length?`<section class="shelfgroup"><strong>${esc(type)} · ${rows.length}</strong><div>${rows.map(r=>`<div class="asset">
 <div>${r.url.startsWith('~/')?`<button data-copy="${esc(r.url)}">复制路径</button> <code>${esc(r.url)}</code>`:external(r.url,r.title)}<small>${esc(r.role)} · ${r.date}</small></div>
 <div>${r.ids.map(id=>`<a href="${link(id)}">${esc(short(id))}</a>`).join(' · ')}</div></div>`).join('')}</div></section>`:'';
 }).join('')}</div>`:empty);
}
function delivery(p){
 const x=profile(p);
 if(!x)return '';
 return `<div class="strip">${x.type}　/　${phase(p)}　${health(p)}　<small>记录于 ${x.date}</small></div>
 <div class="now"><strong>${esc(edits[p.id]?p.current:x.summary)}</strong><p>建议　${esc(x.next)}</p></div>
 ${x.folders?`<h2>仓库结构 <small>各目录下的 Markdown 数量</small></h2><div class="board folders">${Object.entries(x.folders).map(([k,n])=>`<div><strong>${esc(k)}</strong><meter min="0" max="${Math.max(...Object.values(x.folders))}" value="${n}"></meter>${n}</div>`).join('')}</div>`:''}
 <h2>${x.type==='知识库'?'知识组织与使用':x.type==='技能集合'?'使用场景':'使用流程'}</h2>
 <div class="board">${x.flows.map(([title,...steps])=>`<div class="flow"><strong>${esc(title)}</strong>${steps.map(step=>`<span>${esc(step)}</span>`).join(icon('arrow'))}</div>`).join('')}</div>
 <h2>里程碑与决策</h2><div class="board">${x.milestones.map(([state,name,desc])=>`<div class="milestone"><small>${esc(state)}</small><strong>${esc(name)}</strong><span>${esc(desc)}</span></div>`).join('')}</div>
 <details class="assets" open><summary>项目资源 · ${items.filter(r=>r.ids.includes(p.id)).length}</summary>${library([p],true)}</details>`;
}

const badge=p=>`<span class="badge ${p.stage}">${phase(p)}</span>`;
const groupIndex=p=>groups.indexOf(p.group);
const statusLegend=`<div class="legend">${Object.entries(stateNames).map(([k,v])=>`<span class="${k}">${v}</span>`).join('')}</div>`;
const relationLegend='<div class="keys"><span>有依据</span><span class="possible">可能关联</span></div>';
const labels={home:'进度总览',resources:'资源索引',all:'项目全景',list:'项目清单',relations:'关系索引'};
$('edition-label').textContent=(isPublic?'公开摘要':'私有工作版')+(base.delivery?'　·　V3　/　分项目核对日期见总览':'　·　资料快照 '+base.observedOn);
if(base.delivery){
 $('stage-filter').innerHTML='<option value="">全部阶段</option>'+options([...new Set(projects.map(phase))].map(n=>[n,n]),'');
 $('grouping').options[1].textContent='按阶段分组';
}else document.querySelectorAll('[data-private]').forEach(el=>el.remove());
let view='all',selected=null,focusId='',trail='',kind='all';


// Positions are a presentation layer. Only the dataset defines links and states.
const positions={
 'xiaoczha-skills':[36,108,'spark','xiaoczha-skills','复用 AI 工作方法'],
 'Cisco-Notes':[36,282,'notes','Cisco Notes','规划工作知识入口'],
 'ZXC-Notes':[348,108,'book','ZXC Notes','组织主题与来源'],
 'Project-Marienbad':[348,282,'layers','Marienbad','汇总项目架构'],
 'CineShelf':[742,108,'film','CineShelf','管理影片版本与片单'],
 'muyu-subtitle-studio':[1064,108,'subs','幕语 MuYu','提取、转写与校准字幕'],
 'Project_Stock_Analysis':[742,282,'chart','Project Stock Analysis','运行规则与模型复盘'],
 'daily_stock_analysis':[1064,282,'pulse','Daily Stock Analysis','分析行情与推送报告'],
 'jinshanling-trip':[168,456,'hill','金山岭','浏览攻略和路线'],
 'xiaoczha.github.io':[551,456,'globe','Xiaoczha’s Space','汇集公开项目入口'],
 'ShangShe-VR-vasen':[934,456,'box','上舍 VR','浏览全景场景']
};
const short=id=>positions[id]?.[3]??catalog.get(id).title;
const zones=[
 [16,16,570,338,'book','知识与能力'],[722,16,580,164,'film','影音工作流'],
 [722,190,580,164,'chart','分析与研究'],[16,364,1286,164,'globe','网站与实验']
];
const bends={
 'Cisco-Notes>ZXC-Notes':['M254 282H283Q298 282 298 267V142Q298 127 313 127H346',298,211,'边界'],
 'ZXC-Notes>Project_Stock_Analysis':['M566 127H638Q654 127 654 143V266Q654 282 670 282H740',654,219,'流程资料']
};
const captions={
 'ZXC-Notes>CineShelf':'片单资料','xiaoczha-skills>ZXC-Notes':'方法引用',
 'muyu-subtitle-studio>CineShelf':'字幕','daily_stock_analysis>Project_Stock_Analysis':'参考',
 'xiaoczha.github.io>jinshanling-trip':'导航入口','xiaoczha.github.io>ShangShe-VR-vasen':'导航入口'
};
function marker(name,color){
 return `<marker id="${name}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${color}"/></marker>`;
}
function bridge(r){
 const [x,y]=positions[r.source],[u,v]=positions[r.target],key=r.source+'>'+r.target;
 const [d,cx,cy,label]=bends[key]??[`M${x+(u>x?218:0)} ${y}L${u+(u>x?-2:220)} ${v}`,(x+u+218)/2,y,captions[key]];
 const w=label.length*13+14;
 return `<a href="#relations/${relations.indexOf(r)}" class="wire ${r.type}" data-ends="${r.source} ${r.target}" aria-label="${esc(short(r.source)+' → '+short(r.target)+' · '+r.label)}">
 <title>${esc(r.label)}</title><path class="hit" d="${d}"/><path d="${d}" marker-end="url(#${r.type})"/>
 <rect x="${cx-w/2}" y="${cy-12}" width="${w}" height="24" rx="6"/><text x="${cx}" y="${cy+4.6}" text-anchor="middle">${label}</text></a>`;
}
function mapNode(p){
 const [x,y,glyph,name,desc]=positions[p.id];
 return `<a class="place g${groupIndex(p)}" href="${link(p.id)}" data-place="${p.id}" aria-label="${esc(p.title+' · '+p.goal+' · '+phase(p))}" transform="translate(${x} ${y-49})">
 <title>${esc(p.goal)}</title><rect class="tile" width="218" height="98" rx="12"/>
 <g transform="translate(14 13)"><rect class="symbol" width="28" height="28" rx="8"/><path d="${iconPaths[glyph]}" transform="translate(5 5) scale(.75)" class="stroke"/></g>
 <text x="51" y="32" font-size="${name.length>19?14:15.5}" font-weight="650">${esc(name)}</text>
 <text x="15" y="60" class="description">${desc}</text>
 <circle cx="19" cy="80" r="3.5" class="${p.stage}"/><text x="29" y="84" class="meta">${phase(p)}${profile(p)?' · '+profile(p).health:''}</text>
 <text x="203" y="84" text-anchor="end" class="meta">${profile(p)?.date.slice(5)??(p.nodes.length+' 组件')}</text></a>`;
}
let possible=true;
function overview(list){
 if(list.length!==projects.length||list.some(p=>!positions[p.id])||
    relations.some(r=>!(r.source+'>'+r.target in captions)&&!(r.source+'>'+r.target in bends)))return directory(list);
 return `<div class="board"><div class="boardbar">${relationLegend}<label><input type="checkbox" id="show-possible" ${possible?"checked":""}> 显示可能关联</label><span>点击项目查看详情，点击连线查看依据</span></div>
 <div class="viewport" tabindex="0" aria-label="可横向滚动查看完整地图"><svg class="map" viewBox="0 0 1318 544" role="group" aria-label="项目与资料流向">
 <defs>${marker('confirmed','#5367b0')}${marker('possible','#8894a7')}</defs>
 ${zones.map(([x,y,w,h,glyph,name])=>`<g class="g${groups.indexOf(name)}" transform="translate(${x} ${y})"><rect class="zone" width="${w}" height="${h}" rx="16"/>
 <path d="${iconPaths[glyph]}" class="stroke" transform="translate(20 15) scale(.75)"/>
 <text x="46" y="30" class="zone-title">${name}</text><text class="zone-count" x="${w-21}" y="30" text-anchor="end">0${list.filter(p=>p.group===name).length}</text></g>`).join('')}
 ${relations.filter(r=>possible||r.type==='confirmed').map(bridge).join('')}${list.map(mapNode).join('')}</svg></div></div>`;
}
function directory(list){
 const byStage=$('grouping').value==='stage',query=$('search').value.trim().toLowerCase();
 return (byStage?(base.delivery?[...new Set(projects.map(phase))].map(k=>[k,k]):Object.entries(stages)):groups.map(g=>[g,g])).map(([key,name])=>{
  const rows=list.filter(p=>(byStage?(base.delivery?phase(p):p.stage):p.group)===key);
  if(!rows.length)return '';
  return `<section class="collection"><h2>${esc(name)} <small>${rows.length}</small></h2>${rows.map(p=>{
   const hits=query?p.nodes.filter(n=>nodeText(n).includes(query)):[];
   return `<div class="entry g${groupIndex(p)}"><div><a class="name" href="${link(p.id)}">${icon(positions[p.id]?.[2]||'layers')}${esc(p.title)}</a>${badge(p)}</div>
   <p>${esc(profile(p)&&!edits[p.id]?profile(p).summary:p.current)}</p><div class="entrylinks">${hits.map(n=>`<a href="${link(p.id)}/${n.id}">${esc(n.function)} · ${esc(n.title)} ↗</a>`).join('')}
   ${neighbors(p.id).map(r=>`<a href="#relations/${relations.indexOf(r)}">${r.type==='possible'?'可能关联 · ':''}${r.source===p.id?'→':'←'} ${esc(short(other(r,p.id)))}</a>`).join('')}
   <a href="${link(p.id)}">${p.nodes.length} 组件 ↗</a></div></div>`;
  }).join('')}</section>`;
 }).join('');
}
function relationRow(r){
 const id=relations.indexOf(r);
 return `<div class="relation ${r.type}" id="rel-${id}"><div class="pair"><a href="${link(r.source)}">${esc(short(r.source))}</a>${icon('arrow')}<a href="${link(r.target)}">${esc(short(r.target))}</a></div>
 <div><strong>${esc(r.label)}</strong> <small>${r.type==='confirmed'?'有依据':'可能关联'}</small>
 ${r.basis?`<p>${esc(r.basis)}</p>`:''}${r.evidence?external(r.evidence,'查看来源'):''}</div></div>`;
}
function relationIndex(rows){
 return `<div class="tabs">${[['all','全部'],['confirmed','有依据'],['possible','可能关联']].map(([k,v])=>`<button data-kind="${k}" aria-pressed="${k===kind}">${v} ${rows.filter(r=>k==='all'||r.type===k).length}</button>`).join('')}</div>
 <p class="hint">箭头表示资料、入口或参考方向。可能关联仅供评估，尚未确认接通。</p>
 ${rows.filter(r=>kind==='all'||r.type===kind).map(relationRow).join('')||empty}`;
}

// Each trace is checked against the current directed edges before display.
const traces={
 'Project-Marienbad':[['发布公开版','evidence catalog validate allowlist publicview'],['生成工作版','inventory catalog validate offline']],
 CineShelf:[['同步 Kodi','scan nfo match db preview kodi'],['核对 TMM 回写','imports match db preview nfoout tmm'],['浏览片单','imports match db server ui']],
 'muyu-subtitle-studio':[['音轨转写','probe dispatch extract whisper transcript translate'],['图像字幕','probe dispatch extract ocr results'],['时间轴同步','probe dispatch ffsync results']],
 Project_Stock_Analysis:[['日常复盘','watch refresh market signals rules reports evidence llm contract run'],['历史上下文','state evidence llm contract state'],['回测','watch refresh market research']],
 daily_stock_analysis:[['生成报告','entry pipeline model notify'],['查看历史','market pipeline storage http runtime']],
 'ZXC-Notes':[['定期回顾','entry rules skill access weekly'],['整理与留痕','entry rules skill audit state'],['主题索引','capture topic atlas']],
 'xiaoczha-skills':[['核对 BoM','input bom delivery other'],['会议纪要','input meet delivery other'],['网页简报','input brief delivery other']],
 'Cisco-Notes':[['规划入口','repo scope index']],
 'xiaoczha.github.io':[['发现项目','api fetcher repos display'],['查看运行记录','api fetcher actions display']],
 'jinshanling-trip':[['查询天气','home guide app weather'],['保存清单','home guide app store']],
 'ShangShe-VR-vasen':[['渲染全景','prep images rooms viewer view'],['切换场景','query nav viewer view']]
};
function paths(p){
 return (traces[p.id]||[]).map(([name,ids])=>[name,ids.split(' ')]).filter(([,ids])=>
  ids.slice(1).every((id,i)=>p.edges.some(e=>e.source===ids[i]&&e.target===id)));
}
const action=n=>n.function||n.title;
function draw(p,route){
 const nodes=new Map(p.nodes.map(n=>[n.id,n]));
 const edges=p.edges.filter(e=>route?route.some((id,i)=>id===e.source&&route[i+1]===e.target):
  !focusId||[e.source,e.target].includes(focusId));
 const active=new Set(edges.flatMap(e=>[e.source,e.target]));
 const dim=id=>(focusId||route)&&!active.has(id)&&id!==focusId;
 const nw=254,nh=82,dx=330,dy=135;
 const width=nw+dx*Math.max(...p.nodes.map(n=>n.x))+48,height=nh+dy*Math.max(...p.nodes.map(n=>n.y))+52;
 const coords=n=>({x:24+n.x*dx,y:22+n.y*dy});
 const lines=p.edges.map((e,i)=>{
  const a=nodes.get(e.source),b=nodes.get(e.target),s=coords(a),t=coords(b);
  let d;
  if(a.x===b.x){
   const dir=Math.sign(b.y-a.y),sy=s.y+(dir>0?nh:0),ty=t.y+(dir>0?0:nh),x=s.x+nw/2;
   if(Math.abs(a.y-b.y)===1)d=`M${x} ${sy}V${ty}`;
   else{
    const lane=s.x+nw+14+i%3*3;
    d=`M${x} ${sy}v${dir*13}H${lane}V${ty-dir*13}H${x}V${ty}`;
   }
  }else{
   const dir=Math.sign(b.x-a.x),sx=s.x+(dir>0?nw:0),tx=t.x+(dir>0?0:nw);
   const sy=s.y+nh/2,ty=t.y+nh/2,mid=(sx+tx)/2;
   if(Math.abs(a.x-b.x)===1)d=`M${sx} ${sy}C${mid} ${sy} ${mid} ${ty} ${tx} ${ty}`;
   else{
    const lane=s.y+nh+15+i%4*4;
    d=`M${sx} ${sy}h${dir*17}V${lane}H${tx-dir*17}V${ty}H${tx}`;
   }
  }
  const future=[a,b].some(n=>n.status==='planned');
  const mode=!edges.includes(e)?'dim':route||focusId?'lit':'';
  return `<path class="edge ${mode} ${future?'future':''}" d="${d}" marker-end="url(#${mode==='lit'?'light':'base'})"><title>${esc(action(a)+' → '+action(b)+' · '+e.label)}</title></path>`;
 }).join('');
 const blocks=p.nodes.map(n=>{
  const {x,y}=coords(n),step=route?.indexOf(n.id)??-1;
  return `<button class="node ${n.status} ${dim(n.id)?'dim':''}" style="left:${100*x/width}%;top:${100*y/height}%;width:${100*nw/width}%;height:${100*nh/height}%" data-node="${n.id}" aria-pressed="${focusId===n.id}" title="${esc(n.detail)}">
  <strong>${step>=0?`<b>${step+1}</b>`:''}${esc(action(n))}</strong><span>${esc(n.title)}</span><i class="sr">${stateNames[n.status]}</i></button>`;
 }).join('');
 return `<div class="scroll" tabindex="0" aria-label="可横向滚动查看全部组件"><div class="diagram" style="aspect-ratio:${width}/${height};min-width:${width*.82}px;max-width:${width*1.15}px"><svg viewBox="0 0 ${width} ${height}" aria-hidden="true"><defs>${marker('base','#8695ac')}${marker('light','#4054ce')}</defs>${lines}</svg>${blocks}</div></div>`;
}
function explain(p,route){
 const n=p.nodes.find(n=>n.id===focusId);
 const jump=id=>`<button class="jump" data-node="${id}">${esc(action(p.nodes.find(a=>a.id===id)))}</button>`;
 if(!n&&!route){
  const gaps=p.nodes.filter(a=>a.status==='verify'||a.status==='unknown'||a.status==='planned');
  return `<div class="inspection"><strong>${gaps.length?'待验证与规划':'组件详情'}</strong> ${gaps.map(a=>jump(a.id)).join(' ')}<p>选择组件查看上下游与来源。图中状态依据资料快照，运行结果需单独核实。</p></div>`;
 }
 if(route){
  return `<div class="inspection trail">${route.map((id,i)=>{
   const e=p.edges.find(e=>e.source===route[i-1]&&e.target===id);
   return (i?`<span>${esc(e.label)} →</span>`:'')+jump(id);
  }).join('')}</div>`;
 }
 const source=p.sources[n.source];
 const sides=['source','target'].map((key,i)=>{
  const edges=p.edges.filter(e=>e[key]===n.id);
  return edges.length?`<div>${i?'上游':'下游'}　${edges.map(e=>jump(e[i?'source':'target'])+(e.label?' · '+esc(e.label):'')).join('　')}</div>`:'';
 }).reverse().join('');
 return `<div class="inspection"><button class="dismiss" data-path="" aria-label="取消选择">×</button><strong>${esc(action(n))} · ${esc(n.title)}</strong>　<small>${stateNames[n.status]}</small><p>${esc(n.detail)}</p>${sides}${source?`<p>${external(source.url,source.title)}　${esc(source.basis)}</p>`:''}</div>`;
}
function diagram(p){
 const options=paths(p),route=options.find(([name])=>name===trail)?.[1];
 return `<div class="boardbar"><div class="tabs">${[['全部组件'],...options].map(([name],i)=>`<button data-path="${i?name:''}" aria-pressed="${i?name===trail:!trail&&!focusId}">${name}</button>`).join('')}</div>${statusLegend}</div>
 ${draw(p,route)}${explain(p,route)}`;
}
function componentGuide(p){
 const items=p.nodes.map(n=>`<li><strong>${esc(n.function??n.title)}</strong><span>${esc(n.title)}</span><p>${esc(n.detail)}</p></li>`).join('');
 return `<details class="component-links"><summary>组件说明 <span>${p.nodes.length} 项</span></summary><ul class="component-guide">${items}</ul></details>`;
}
function componentLinks(p){
 const names=new Map(p.nodes.map(node=>[node.id,node.title]));
 const rows=p.edges.map(edge=>`<tr><td>${esc(names.get(edge.source))}</td><td>${esc(edge.label||'输出')}</td><td>${esc(names.get(edge.target))}</td></tr>`).join('');
 return `<details class="component-links"><summary>组件之间的关系 <span>${p.edges.length} 条</span></summary><div class="relation-table"><table><thead><tr><th scope="col">起点</th><th scope="col">数据或动作</th><th scope="col">终点</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
}

function article(p){
 const related=neighbors(p.id);
 const sources=p.sources.map(s=>external(s.url,s.title)).join('　');
 return `<div class="crumb"><a href="#all">${icon('back')}项目地图</a><span>/</span>${esc(p.group)}
 <select id="switcher" aria-label="切换项目">${projects.map(a=>`<option value="${a.id}" ${a.id===p.id?'selected':''}>${esc(a.title)}</option>`).join('')}</select></div>
 <div class="projecthead"><h1>${esc(p.title)}</h1>${badge(p)}${!isPublic?`<button data-edit="${p.id}">${edits[p.id]?'修改本地校订':'校订文字'}</button>`:''}</div>
 <p class="goal">${esc(p.goal)}</p>
 ${delivery(p)}
 <details class="tech" ${focusId||!profile(p)?'open':''}><summary>技术架构 · ${p.nodes.length} 个组件 · ${p.edges.length} 条连线</summary>
 <div id="drawing" class="board">${diagram(p)}</div>
 </details>
 <details><summary>早期规划与文字校订</summary><section class="summary"><div><h2>历史快照 · ${esc(p.observedOn)}</h2><p>${esc(p.current)}</p>${p.question?`<p>${esc(p.question)}</p>`:''}</div>
 <div><h2>原规划 / 本地校订</h2><p>${esc(p.future)}</p></div></section></details>
 ${related.length?`<h2>关联项目</h2>${related.map(relationRow).join('')}`:''}
 <section class="references">${componentGuide(p)}${componentLinks(p)}
 <p>资料核对于 ${esc(p.observedOn)}　${p.repository?external(p.repository,'GitHub 仓库'):'公开摘要'}　${sources}</p></section>`;
}
const empty='<div class="empty">没有匹配的内容。<button data-clear>清除筛选</button></div>';
const nodeText=n=>[n.id,n.title,n.function,n.detail].join(' ').toLowerCase();
function matches(p){
 const q=$('search').value.trim().toLowerCase(),group=$('group-filter').value,stage=$('stage-filter').value;
 return (!group||p.group===group)&&(!stage||(base.delivery?phase(p):p.stage)===stage)&&(view==='resources'||!q||
  [JSON.stringify(profile(p)),p.id,p.title,p.group,p.current,p.goal,p.future,p.question,...p.nodes.map(nodeText)].join(' ').toLowerCase().includes(q));
}
function render(){
 const list=projectList().filter(matches),ids=new Set(list.map(p=>p.id));
 const rows=relations.filter(r=>ids.has(r.source)||ids.has(r.target));
 const filtered=['search','group-filter','stage-filter'].some(id=>$(id).value);
 const page=selected?byId(selected):null;
 
 const listing=view==='list'||(view==='all'&&filtered);
 $('heading').hidden=!!page;
 $('title').textContent=listing&&filtered?'筛选结果':labels[view];
 $('stats').textContent=`${list.length} 个项目　/　${new Set(list.map(p=>p.group)).size} 个领域　/　${rows.length} 条关联`;
 if(view==='resources')$('stats').textContent='按项目或来源查找 · 共享资源按地址合并';
 $('reset-filters').hidden=!filtered&&!(view==='resources'&&(resourceType||resourceId));
 $('grouping').hidden=!listing;
 document.querySelectorAll('nav a').forEach(a=>{
  if(!page&&a.hash==='#'+view)a.setAttribute('aria-current','page');
  else a.removeAttribute('aria-current');
 });
 document.title=(page?.title||labels[view])+' · Marienbad';
 $('atlas').innerHTML=page?article(page):!list.length?empty:view==='resources'?library(list):view==='home'?($('search').value.trim()?directory(list):dashboard(list)):view==='relations'?relationIndex(rows):listing?directory(list):overview(list);
}
function clearFilters(){
 resourceType=resourceId='';
 for(const id of ['search','group-filter','stage-filter'])$(id).value='';
 kind='all';
}
function route(){
 const parts=location.hash.slice(1).split('/').map(s=>{try{return decodeURIComponent(s);}catch{return '';}});
 const [name,id,node]=parts;
 view=Object.hasOwn(labels,name)?name:(base.delivery?'home':'all');
 if(!base.delivery&&['home','resources'].includes(view))view='all';
 selected=name==='project'&&catalog.has(id)?id:null;
 focusId=selected&&catalog.get(id).nodes.some(n=>n.id===node)?node:'';
 trail='';kind='all';
 if((view==='relations'&&id!==undefined)||name==='all')clearFilters();
 render();
 const target=view==='relations'&&id!==undefined?$('rel-'+id):null;
 if(target){target.classList.add('target');target.scrollIntoView({block:'center'});}
 else if(focusId)reveal();
 else window.scrollTo(0,0);
}
function reveal(){
 const el=document.querySelector('.node[aria-pressed=true]');
 if(el)el.scrollIntoView({block:'nearest',inline:'center'});
 const panel=document.querySelector('.inspection');
 if(panel&&panel.getBoundingClientRect().bottom>innerHeight)panel.scrollIntoView({block:'nearest'});
}
// Some browsers restrict History API writes on file URLs. A fragment
// change is enough, and must not clear a trace that is already on screen.
const pendingFragments=new Set();
function setFragment(hash){
 if(location.hash===hash)return;
 try{history.replaceState(null,'',hash);}
 catch(err){
  if(err.name!=='SecurityError')throw err;
  pendingFragments.add(hash);
  location.replace(hash);
 }
}
function filter(){
 if(selected){selected=null;view='list';setFragment('#list');window.scrollTo(0,0);}
 kind='all';render();
}
$('search').addEventListener('input',filter);
for(const id of ['group-filter','stage-filter','grouping'])$(id).addEventListener('change',filter);
$('reset-filters').onclick=()=>{clearFilters();render();};
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.matches('input,textarea,select')&&!document.querySelector('dialog[open]')){
  e.preventDefault();$('search').focus();$('search').select();
 }
});
document.querySelectorAll('header a').forEach(a=>a.onclick=()=>{
 clearFilters();if(a.hash===location.hash)route();
});
$('atlas').addEventListener('change',e=>{if(e.target.id==='show-possible'){possible=e.target.checked;render();}
 if(e.target.id==='format'){resourceType=e.target.value;render();}
 if(e.target.id==='owner'){resourceId=e.target.value;render();}
 if(e.target.id==='switcher')location.hash=link(e.target.value);});
$('atlas').addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 const d=b.dataset;
 if('tree' in d){treeMode=!treeMode;render();return;}
 if(d.phase){const s=$('stage-filter');s.value=s.value===d.phase?'':d.phase;render();return;}
 if(d.copy){Promise.resolve().then(()=>navigator.clipboard.writeText(d.copy)).then(()=>toast('路径已复制'),()=>toast('请直接选中路径复制'));return;}
 if('clear' in d){clearFilters();render();return;}
 if(d.kind){kind=d.kind;render();return;}
 if('node' in d||'path' in d){
  focusId=d.node===focusId?'':d.node||'';trail=d.path||'';
  setFragment(link(selected)+(focusId?'/'+focusId:''));
  const scroll=document.querySelector('.scroll').scrollLeft;
  $('drawing').innerHTML=diagram(byId(selected));
  document.querySelector('.scroll').scrollLeft=scroll;
  const el=document.querySelector(focusId?'.node[aria-pressed=true]':'.tabs [aria-pressed=true]');
  el?.focus({preventScroll:true});
  reveal();return;
 }
 if(d.edit&&!isPublic){
  editing=d.edit;
  const p=byId(editing);
  $('edit-title').textContent=p.title;
  ['goal','current','future'].forEach(k=>$('edit-'+k).value=p[k]);
  $('edit-dialog').showModal();
 }
});
function highlight(e){
 const map=e.target.closest('.map');
 if(!map)return;
 const id=e.target.closest('[data-place]')?.dataset.place;
 const pair=e.target.closest('[data-ends]')?.dataset.ends;
 const connected=id?[id,...neighbors(id).filter(r=>possible||r.type==="confirmed").map(r=>other(r,id))]:pair?.split(' ');
 map.querySelectorAll('.place,.wire').forEach(el=>{
  const ends=el.dataset.ends;
  el.classList.toggle('faded',!!connected&&(ends?(id?!ends.split(' ').includes(id):ends!==pair):!connected.includes(el.dataset.place)));
 });
}
for(const event of ['pointerover','focusin'])$('atlas').addEventListener(event,highlight);
for(const event of ['pointerout','focusout'])$('atlas').addEventListener(event,e=>{
 if(!e.relatedTarget?.closest?.('.map'))document.querySelectorAll('.faded').forEach(el=>el.classList.remove('faded'));
});
window.addEventListener('hashchange',event=>{
 const next=event.newURL?new URL(event.newURL).hash:location.hash;
 if(!pendingFragments.delete(next))route();
});

document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',() => $(b.dataset.close).close()));
if(!isPublic){
$('edit-form').addEventListener('submit',e=>{e.preventDefault();let update={editedOn:new Date().toISOString()};['goal','current','future'].forEach(k=>update[k]=$('edit-'+k).value.trim());if(persist({...edits,[editing]:update})){$('edit-dialog').close();render();toast('已保存本地校订；可导出并提交到 GitHub。');}});
$('reset-edit').addEventListener('click',()=>{let next={...edits};delete next[editing];if(persist(next)){$('edit-dialog').close();render();toast('已恢复仓库中的文字。');}});
$('export-btn').addEventListener('click',()=>{const updated=new Map(projectList().map(p=>[p.id,p]));const data={...base,exportedAt:new Date().toISOString(),projects:base.projects.map(p=>updated.get(p.id)??p)};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='marienbad-projects.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('已导出完整图谱与校订；请将需要保留的文字合回仓库。');});
$('import-btn').addEventListener('click',()=>$('import-file').click());$('import-file').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>2_000_000)throw Error('文件大于 2 MB');const data=JSON.parse(await file.text());if(data.schemaVersion!==1||!Array.isArray(data.projects))throw Error('格式不正确');const next={...edits};let count=0;for(const p of data.projects){if(!projects.some(b=>b.id===p.id))continue;if(!['goal','current','future'].every(k=>typeof p[k]==='string'&&p[k].length>0&&p[k].length<=4000))throw Error('字段不完整或过长');next[p.id]={goal:p.goal,current:p.current,future:p.future,editedOn:new Date().toISOString()};count++;}if(!count)throw Error('没有匹配的项目');if(persist(next)){render();toast(`已合入 ${count} 个项目的文字校订。图与来源以仓库为准。`);}}catch(err){toast('导入失败：'+err.message);}finally{e.target.value='';}});
}
route();
})();
