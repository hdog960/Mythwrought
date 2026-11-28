// Isolated player-facing preview; host owns mounting, focus and gameplay control release.
import {SKILL_CATEGORIES} from './registry.mjs';
import {layoutSkillTree} from './skill-view.mjs';
import {minimumRankPlan} from './rank-plan.mjs';
import {projectTreeZoom} from './tree-viewport.mjs';
import {createConfirmationPreview} from './confirmation-preview.mjs';
import {skillSourceStatus,skillEffectStatus} from './skill-source-status.mjs';
import {createProgressionSession} from './progression-session.mjs';
import {getCandidateTree} from './candidate-trees.mjs';
import {masteryDisplay} from './mastery-display.mjs';
import {skillStatistics} from './skill-actions.mjs';
import {skillIcon,inspectNodePreview,summarizeSpecialization} from './skill-presentation.mjs';
const glyphs={combat:'⚔',gathering:'◆',exploration:'✦',specialized:'✧'};
export function mountSkillPanel({root,view,actions=null,onClose=()=>{}}={}){
  if(!root?.ownerDocument||typeof view?.read!=='function')throw Error('Invalid panel host');
  const d=root.ownerDocument,make=(tag,cls,text)=>{const e=d.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  const panel=make('section','pm-panel'),header=make('header','pm-header'),heading=make('h2','','Path of Mastery'),close=make('button','pm-close','Close'),tabs=make('nav','pm-tabs'),body=make('div','pm-body'),list=make('div','pm-list'),detail=make('div','pm-detail'),notice=make('p','pm-notice','Loading verified progression…');
  panel.setAttribute('aria-label','Path of Mastery');notice.setAttribute('role','status');header.append(heading,close);body.append(list,detail);panel.append(header,tabs,body,notice);root.append(panel);
  let category='combat',selected=null,disposed=false,epoch=0,zoom=1,renderedSkill=null,renderedCategory=null,chosenNode=null;
  const activity=createProgressionSession(),feedback=make('p','pm-feedback','');feedback.setAttribute('role','status');feedback.hidden=true;panel.insertBefore(feedback,notice);
  const button=(text,fn)=>{const b=make('button','',text);b.type='button';b.dataset.pmFocus=text;b.addEventListener('click',fn);return b;};
  function destroy(){if(disposed)return;disposed=true;activity.reset();epoch++;view.invalidate?.();actions?.close();panel.remove();}
  close.type='button';close.addEventListener('click',()=>{destroy();onClose();});
  async function refresh(){const token=++epoch;let state;try{state=await view.read(category,selected);}catch{state={ok:false,reason:'unavailable'};}if(disposed||token!==epoch)return;
    if(!state.ok){renderedSkill=null;renderedCategory=null;chosenNode=null;activity.reset();feedback.hidden=true;list.replaceChildren();detail.replaceChildren();notice.textContent='Progression unavailable · no changes made';return;}
    const persistent=typeof actions?.readPreferences==='function'&&typeof actions?.setPreference==='function';
    let pref=null;if(persistent){try{pref=await actions.readPreferences();}catch{pref={ok:false};}if(disposed||token!==epoch)return;if(pref?.ok)for(const [key,value] of Object.entries(pref.settings))activity.setPreference(key,value);}
    const active=d.activeElement,focusKey=panel.contains(active)?active.dataset?.pmFocus:null,sameSkill=renderedSkill===state.skill.id,sameCategory=renderedCategory===state.category,oldViewport=detail.querySelector('.pm-tree-viewport');
    const offsets={tabs:tabs.scrollLeft,list:sameCategory?list.scrollTop:0,detail:sameSkill?detail.scrollTop:0,x:sameSkill?oldViewport?.scrollLeft??0:0,y:sameSkill?oldViewport?.scrollTop??0:0};
    const draftName=sameSkill?detail.querySelector('.pm-preset-name')?.value??'':'',draftPreset=sameSkill?detail.querySelector('.pm-presets')?.value??'':'';
    if(!sameSkill)chosenNode=null;renderedSkill=state.skill.id;renderedCategory=state.category;
    const sessionActivity=activity.observe(state);selected=state.skill.id;tabs.replaceChildren(...SKILL_CATEGORIES.map(c=>{const b=button(glyphs[c]+' '+c,()=>{category=c;selected=null;zoom=1;refresh();});b.setAttribute('aria-pressed',String(c===category));return b;}));
    list.replaceChildren(...state.entries.map(s=>{const b=button(s.name+' · '+s.level,()=>{selected=s.id;zoom=1;refresh();});b.setAttribute('aria-pressed',String(s.id===selected));b.dataset.pmFocus='skill:'+s.id;b.dataset.icon=skillIcon(s.id);return b;}));
    const s=state.skill,stats=skillStatistics(state),title=make('h3','',s.name+' · Level '+s.level+'/99'),desc=make('p','',s.description),meter=make('progress','pm-xp');meter.max=1;meter.value=s.fraction;meter.setAttribute('aria-label',s.name+' level progress');
    detail.replaceChildren(title,desc,meter,make('p','pm-meta',s.xp.toLocaleString()+' XP · '+(s.maxed?'Mastered':s.xpToNext.toLocaleString()+' to next level')),make('p','pm-deferred','Development preview · gameplay progression deferred'),make('p','pm-meta',stats?'Total level '+stats.totalLevel+' · '+stats.totalXp.toLocaleString()+' XP · '+stats.maxed+' maxed':''));
    const source=skillSourceStatus(s.id),effect=skillEffectStatus(state.treeDescriptors);if(source)detail.append(make('p','pm-meta','Candidate source: '+source.activity+' · '+(source.verifier==='fixture'?'Fixture verifier only':'Producer not implemented')+' · '+source.owner));if(effect)detail.append(make('p','pm-meta',effect.defined+' candidate effects · '+effect.reviewMapped+' AV review mappings · 0 live'));
    const mastery=masteryDisplay(state);if(mastery){const milestones=make('div','pm-tree-tools');milestones.setAttribute('aria-label',s.name+' mastery milestones');for(const m of mastery.levels){const mark=make('span','pm-meta',(m.earned?'◆ ':'◇ ')+m.level);mark.setAttribute('aria-label','Level '+m.level+' '+(m.earned?'earned':'not earned'));milestones.append(mark);}detail.append(make('p','pm-meta','Mastery · '+mastery.earned+'/'+mastery.maximum+' milestones'),milestones);}
    const activityControls=make('div','pm-tree-tools'),prefStatus=make('p','pm-meta',persistent?(pref?.ok?'Saved feedback settings':'Saved settings unavailable'):'Session feedback settings (not saved)');let prefBusy=false;
    for(const [key,label] of [['xp','XP notices'],['levels','Level notices'],['milestones','Mastery notices']]){
      const b=button(label+': '+(activity.preferences()[key]?'On':'Off'),async()=>{
        if(prefBusy||disposed||token!==epoch)return;
        const value=!activity.preferences()[key];
        if(persistent){
          if(!pref?.ok||state.kind==='sealed')return;prefBusy=true;let result;try{result=await actions.setPreference(key,value,pref.revision);}catch{result={ok:false};}finally{prefBusy=false;}
          if(disposed||token!==epoch)return;
          if(!result?.ok){prefStatus.textContent='Settings change refused; refresh to retry';return;}
          pref=result;for(const [k,v] of Object.entries(result.settings))activity.setPreference(k,v);prefStatus.textContent='Feedback settings saved';
        }else activity.setPreference(key,value);
        b.textContent=label+': '+(activity.preferences()[key]?'On':'Off');b.setAttribute('aria-pressed',String(activity.preferences()[key]));feedback.hidden=true;
      });
      b.dataset.pmFocus='feedback:'+key;b.setAttribute('aria-pressed',String(activity.preferences()[key]));b.disabled=persistent&&(!pref?.ok||state.kind==='sealed');activityControls.append(b);
    }
    detail.append(prefStatus,activityControls);
    if(typeof actions?.readHistory==='function'){
      const historyBox=make('div','pm-meta',''),historyButton=button('Read receipt history',async()=>{
        if(historyButton.disabled||disposed||token!==epoch)return;historyButton.disabled=true;let result;try{result=await actions.readHistory();}catch{result={ok:false};}
        if(disposed||token!==epoch)return;historyButton.disabled=false;historyBox.replaceChildren();
        if(!result?.ok){historyBox.textContent='Verified receipt history unavailable';return;}
        const summary=result.summary,rows=summary.sources.filter(x=>x.skill===s.id);historyBox.append(make('p','', 'All sources · '+summary.applied+' applied · '+summary.pending+' pending'),make('p','',s.name+' · '+summary.xp[s.id].toLocaleString()+' verified XP at revision '+summary.revision));
        for(const row of rows)historyBox.append(make('p','',row.source+' · '+row.applied+' applied · '+row.pending+' pending'));
        if(!rows.length)historyBox.append(make('p','','No registered receipt source for this skill'));
      });detail.append(historyButton,historyBox);
    }
    if(sessionActivity.totals){const a=sessionActivity.totals,local=a.skills.find(x=>x.id===s.id),cat=a.categories.find(x=>x.category===category);detail.append(make('p','pm-meta','This session · '+s.name+' +'+local.xp.toLocaleString()+' XP · '+category+' +'+cat.xp.toLocaleString()+' XP'),make('p','pm-meta','All skills +'+a.xp.toLocaleString()+' XP · +'+a.levels+' levels · '+a.milestones+' new milestones'));}
    if(state.tree&&state.allocation){const summary=summarizeSpecialization(state);if(summary)detail.append(make('p','pm-meta',summary.allocated+'/'+summary.total+' nodes allocated · '+summary.available+' upgrades available · '+(summary.nextLevel===null?'All level gates reached':'Next level gate: '+summary.nextLevel)));const layout=layoutSkillTree(state.tree),tools=make('div','pm-tree-tools'),viewport=make('div','pm-tree-viewport'),surface=make('div','pm-tree-surface'),graph=make('div','pm-tree-graph'),info=make('p','pm-meta','Select a node to inspect prerequisites');viewport.tabIndex=0;viewport.dataset.pmFocus='tree-viewport';viewport.setAttribute('aria-label','Skill tree; scroll to explore or pinch to zoom');
      graph.style.width=layout.width+'px';graph.style.height=layout.height+'px';const applyZoom=z=>{zoom=z;surface.style.width=layout.width*zoom+'px';surface.style.height=layout.height*zoom+'px';graph.style.transform='scale('+zoom+')';};
      const setZoom=(z,x=viewport.clientWidth/2,y=viewport.clientHeight/2)=>{const plan=projectTreeZoom({oldZoom:zoom,newZoom:z,scrollX:viewport.scrollLeft,scrollY:viewport.scrollTop,anchorX:x,anchorY:y,width:layout.width,height:layout.height,viewportWidth:viewport.clientWidth,viewportHeight:viewport.clientHeight});if(plan){applyZoom(plan.zoom);viewport.scrollTo(plan.x,plan.y);}};
      let pinchDistance=null;const pinch=e=>{if(e.touches.length!==2){pinchDistance=null;return;}const a=e.touches[0],b=e.touches[1],dist=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(!Number.isFinite(dist)||dist<1){pinchDistance=null;return;}if(e.cancelable)e.preventDefault();if(pinchDistance!==null){const rect=viewport.getBoundingClientRect();setZoom(zoom*dist/pinchDistance,(a.clientX+b.clientX)/2-rect.left,(a.clientY+b.clientY)/2-rect.top);}pinchDistance=dist;};
      viewport.addEventListener('touchstart',pinch,{passive:false});viewport.addEventListener('touchmove',pinch,{passive:false});viewport.addEventListener('touchend',()=>{pinchDistance=null;});viewport.addEventListener('touchcancel',()=>{pinchDistance=null;});
      tools.append(make('span','',state.allocation.remaining+' points available'),button('−',()=>setZoom(zoom-.15)),button('+',()=>setZoom(zoom+.15)),button('Reset view',()=>{setZoom(1);viewport.scrollTo(0,0);}));
      const svg=d.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('width',layout.width);svg.setAttribute('height',layout.height);svg.setAttribute('aria-hidden','true');svg.classList.add('pm-links');
      for(const p of layout.nodes){const n=state.tree.nodes.find(n=>n.id===p.id);for(const req of n.requires){const from=layout.nodes.find(q=>q.id===req.id),line=d.createElementNS('http://www.w3.org/2000/svg','line');for(const [key,value] of Object.entries({x1:from.x+140,y1:from.y+24,x2:p.x,y2:p.y+24}))line.setAttribute(key,value);svg.append(line);}}graph.append(svg);
      const controls=make('div','pm-tree-tools'),status=make('p','pm-meta',''),label=id=>getCandidateTree(s.id)?.labels[id]??id;
      let pending=false,chosen=null;const confirmations=createConfirmationPreview(),confirmButtons=[];const nodeButtons=[];const reasonText=r=>r.node?(r.kind==='exclusive'?'Exclusive with '+label(r.node):'Requires '+label(r.node)+' rank '+r.rank):r.text;
      const clearConfirmations=()=>{confirmations.cancel();for(const b of confirmButtons)b.disabled=true;};
      function cancelPresetTicket(){try{Promise.resolve(actions?.cancelPresetChange?.()).catch(()=>{});}catch{}}
      async function act(fn){if(pending||disposed||token!==epoch)return;clearConfirmations();pending=true;let result;try{result=await fn();}catch{result={ok:false,reason:'unavailable'};}finally{pending=false;}if(disposed||token!==epoch)return;await refresh();if(!disposed&&token+1===epoch)notice.textContent=result.ok?'Specialization updated':'Change refused · '+result.reason;}
      if(actions&&state.kind!=='sealed'){
        const buy=button('Purchase rank',()=>{if(chosen&&inspectNodePreview(state,chosen)?.eligible)act(()=>actions.purchase(s.id,state.allocation.revision,chosen));});buy.disabled=true;
        const confirm=button('Confirm free respec',()=>{if(pending||disposed||token!==epoch)return;const p=confirmations.take('respec');if(p)act(()=>actions.confirmRespec(p));});confirm.disabled=true;confirmButtons.push(confirm);
        const respec=button('Preview respec',async()=>{if(pending||disposed||token!==epoch)return;clearConfirmations();cancelPresetTicket();const request=confirmations.begin('respec');pending=true;
          try{const p=await actions.previewRespec(s.id,state.allocation.revision);if(disposed||token!==epoch||!confirmations.current(request))return;
            confirm.disabled=!confirmations.accept(request,p);status.textContent=p?.ok?'Refund '+p.refund+' points · XP and levels retained':'Respec unavailable';
          }catch{if(!disposed&&token===epoch&&confirmations.current(request))status.textContent='Respec unavailable';}finally{pending=false;}
        });
        const name=make('input','pm-preset-name');name.maxLength=40;name.dataset.pmFocus='preset-name';name.value=draftName;name.placeholder='Preset name';name.setAttribute('aria-label','Preset name');
        const presets=make('select','pm-presets');presets.dataset.pmFocus='preset-select';presets.setAttribute('aria-label','Saved presets');for(const n of state.allocation.presets){const option=make('option','',n);option.value=n;presets.append(option);}if(state.allocation.presets.includes(draftPreset))presets.value=draftPreset;
        const hasSafePresets=typeof actions.previewPresetChange==='function'&&typeof actions.confirmPresetChange==='function';
        const confirmPreset=button('Confirm preset change',()=>{if(pending||disposed||token!==epoch)return;const p=confirmations.take('preset');if(p)act(()=>actions.confirmPresetChange(p));});confirmPreset.disabled=true;confirmButtons.push(confirmPreset);
        const cancelPreset=button('Cancel preset change',()=>{clearConfirmations();cancelPresetTicket();status.textContent='Preset change cancelled';});
        async function previewPreset(op,n){
          if(pending||disposed||token!==epoch||!hasSafePresets)return;
          clearConfirmations();const request=confirmations.begin('preset');pending=true;
          try{const p=await actions.previewPresetChange(s.id,state.allocation.revision,op,n);if(disposed||token!==epoch||!confirmations.current(request))return;
            if(confirmations.accept(request,p)){confirmPreset.disabled=false;status.textContent=(op==='overwrite'?'Replace saved preset "':'Remove saved preset "')+n+'"? Active ranks and XP are not changed.';}
            else status.textContent='Preset change unavailable';
          }catch{if(!disposed&&token===epoch&&confirmations.current(request))status.textContent='Preset change unavailable';}finally{pending=false;}
        }
        const save=button('Save preset',()=>{if(state.allocation.presets.includes(name.value)){if(hasSafePresets)previewPreset('overwrite',name.value);else status.textContent='Overwrite requires confirmation support';}else act(()=>actions.savePreset(s.id,state.allocation.revision,name.value));});
        const remove=button('Remove preset',()=>{if(hasSafePresets)previewPreset('remove',presets.value);else status.textContent='Removal requires confirmation support';});
        remove.disabled=!state.allocation.presets.length;
        const apply=button('Apply preset',()=>act(()=>actions.applyPreset(s.id,state.allocation.revision,presets.value)));apply.disabled=!state.allocation.presets.length;
        controls.append(buy,respec,confirm,name,save,presets,apply,remove);
        if(hasSafePresets)controls.append(confirmPreset,cancelPreset);
        const editPreset=()=>{clearConfirmations();cancelPresetTicket();status.textContent='Confirmation cleared';};name.addEventListener('input',editPreset);presets.addEventListener('change',editPreset);
        controls.addEventListener('pm-node-selected',()=>{buy.disabled=!chosen||!inspectNodePreview(state,chosen)?.eligible;});
        if(typeof actions.previewAllRespec==='function'&&typeof actions.confirmAllRespec==='function'){
          const confirmAll=button('Confirm all-tree respec',()=>{if(pending||disposed||token!==epoch)return;const p=confirmations.take('all-respec');if(p)act(()=>actions.confirmAllRespec(p));});confirmAll.disabled=true;confirmButtons.push(confirmAll);
          controls.append(button('Preview all-tree respec',async()=>{if(pending||disposed||token!==epoch)return;clearConfirmations();cancelPresetTicket();const request=confirmations.begin('all-respec');pending=true;
            try{const p=await actions.previewAllRespec();if(disposed||token!==epoch||!confirmations.current(request))return;
              if(p?.ok){confirmAll.disabled=!(p.trees>0&&confirmations.accept(request,p));status.textContent='Refund '+p.refund+' points across '+p.trees+' trees · XP, levels and presets retained';}else status.textContent='All-tree respec unavailable';
            }catch{if(!disposed&&token===epoch&&confirmations.current(request))status.textContent='All-tree respec unavailable';}finally{pending=false;}
          }),confirmAll);
        }
      }
      for(const p of layout.nodes){const n=state.tree.nodes.find(n=>n.id===p.id),rank=state.allocation.ranks[n.id]??0,review=inspectNodePreview(state,n.id);const e=button(label(n.id)+' · '+rank+'/'+n.costs.length,()=>{chosen=n.id;chosenNode=n.id;for(const b of nodeButtons)b.setAttribute('aria-pressed',String(b===e));controls.dispatchEvent(new d.defaultView.Event('pm-node-selected'));info.replaceChildren(make('strong','',label(n.id)+' · Level '+n.level+' · Rank '+rank+'/'+n.costs.length));if(review){info.append(make('span','pm-node-detail','Current: '+review.currentEffect));if(review.nextEffect!==null){info.append(make('span','pm-node-detail','Next: '+review.nextEffect+' · '+review.cost+' points'));const route=state.pointInterval===null?null:minimumRankPlan(state.tree,n.id,rank+1,state.pointInterval);if(route)info.append(make('span','pm-node-detail','From empty tree: '+route.totalCost+' total points · earliest level '+route.level));}if(review.eligible)info.append(make('span','pm-node-detail','After purchase: '+review.projectedRemaining+' points remaining'));else for(const reason of review.reasons)info.append(make('span','pm-node-detail pm-node-lock',reasonText(reason)));}else info.append(make('span','pm-node-detail','Allocation preview unavailable'));});e.className='pm-node';e.dataset.pmFocus='node:'+n.id;e.style.left=p.x+'px';e.style.top=p.y+'px';e.setAttribute('aria-label',label(n.id)+' rank '+rank+' of '+n.costs.length+' · '+(review?.status??'unavailable'));e.setAttribute('aria-pressed','false');e.dataset.purchased=String(rank>0);e.dataset.state=review?.status??'locked';nodeButtons.push(e);graph.append(e);}surface.append(graph);applyZoom(zoom);viewport.append(surface);detail.append(tools,viewport,info,controls,status);if(chosenNode)nodeButtons.find(b=>b.dataset.pmFocus==='node:'+chosenNode)?.click();viewport.scrollTo(offsets.x,offsets.y);
    }else detail.append(make('p','pm-empty','Specialization tree not available yet.'));
    tabs.scrollLeft=offsets.tabs;list.scrollTop=offsets.list;detail.scrollTop=offsets.detail;
    if(focusKey&&!active.isConnected&&(d.activeElement===d.body||d.activeElement===null)){const target=[...panel.querySelectorAll('[data-pm-focus]')].find(e=>e.dataset.pmFocus===focusKey&&!e.disabled);if(target)target.focus({preventScroll:true});else close.focus({preventScroll:true});}
    feedback.textContent=sessionActivity.notices.join(' | ');feedback.hidden=!sessionActivity.notices.length;notice.textContent='Development preview · no gameplay XP is issued';
  }
  refresh();return Object.freeze({refresh,destroy});
}
