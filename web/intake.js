// A small on-device multinomial naive Bayes classifier. Training examples are synthetic.
const Intake=(()=>{
  'use strict';
  const examples={
    hearing:'hearing scheduled court date|court appearance attend hearing|trial jury trial|status conference pretrial conference|appear before judge courtroom|arraignment mediation date|oral argument court session|when is my next hearing',
    deadline:'filing deadline due date|response must be filed by|submit forms no later than|deadline expires due|what is due next|last day serve documents|must provide by|time limit deadline',
    task:'tasks left to do|please bring copies|prepare checklist organize photos|review notice check records|what should i bring|must complete return sign|need to do next steps|unfinished work outstanding tasks',
    evidence:'evidence exhibits attached files|saved attachment file|documents photos receipt|what proof do i have|find evidence records|stored copies fingerprints|evidence inventory',
    draft:'drafts working draft|my drafts document outline|show draft letters|prepared written statement|preparation notes draft',
    research:'research sources citation|unchecked citations sources|reference authorities citation|research notes law case law|verify citations',
    event:'when did event happen|sent received letter|date mailed issued entered|filed signed on|timeline past events|history chronology happened|notice dated'
  };
  const terms=text=>text.toLowerCase().match(/[a-z0-9]+/g)?.filter(w=>!['the','to','for','a','my','is','do','on','of','what','by','when','i','at','are','me','show'].includes(w))||[];
  const vocabulary=new Set();
  const model=Object.entries(examples).map(([kind,lines])=>{
    const count=new Map(),all=terms(lines);
    for(const w of all){vocabulary.add(w);count.set(w,1+(count.get(w)||0));}
    return {kind,count,total:all.length};
  });
  function classify(text){
    const words=terms(text).filter(w=>vocabulary.has(w));
    if(!words.length)return '';
    const scores=model.map(({kind,count,total})=>({kind,score:words.reduce((s,w)=>s+Math.log(((count.get(w)||0)+0.35)/(total+0.35*vocabulary.size)),0)})).sort((a,b)=>b.score-a.score);
    return scores[0].score-scores[1].score>0.55?scores[0].kind:'';
  }
  const months=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  const dateRE=/\b(?:\d{4}-\d\d?-\d\d?|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+\d{1,2}(?:st|nd|rd|th)?[,]?\s+\d{4})\b/gi;
  const timeRE=/\b(\d{1,2})(?::(\d\d))?\s*([ap])\.?m\.?(?![a-z])|\b([01]\d|2[0-3]):([0-5]\d)\b/gi;
  const pad=n=>String(n).padStart(2,'0');
  function parseDate(s) {
    const numbers=s.match(/\d+/g).map(Number);
    let [m,d,y]=numbers;
    if(numbers.length===2){m=months.indexOf(s.slice(0,3).toLowerCase())+1;[d,y]=numbers;}
    else if(m>999)[y,m,d]=numbers;
    else if(m<=12&&d<=12&&m!==d)return '';
    const iso=[y,pad(m),pad(d)].join('-');
    return y>=1900&&y<=2200&&m>=1&&m<=12&&d>=1&&d<=31&&new Date(iso+'T12:00:00Z').toISOString().startsWith(iso)?iso:'';
  }
  const cancelled=/\b(?:cancel(?:l?ed|lation)|vacated?|reschedul\w*|continued|continuance|postpon\w*|stayed|extended|replaces? (?:the )?(?:prior|previous|earlier|original)\b|supersed\w*|amended|withdrawn|disregard|no longer|no (?:further |in.person )?(?:hearing|trial|conference|appearance|deadline|filing|response)|not (?:be |being )?(?:required|held|scheduled|due|set|needed|proceed|occur)|waiv(?:e|ed|er)|rescinded|dismissed|stricken|removed from|off calendar|previously|do not|tentative|proposed)\b/i;
  const relative=/\b(?:within|before|after|from (?:service|receipt)|(?:\d+|ten|seven|thirty|fourteen)\s+(?:(?:business|calendar|court)\s+)?days?|tomorrow|next (?:week|month|monday|tuesday|wednesday|thursday|friday))\b/i;
  const hearing=/\b(?:hearing|appear(?:ance)?|conference|trial|mediation|arraignment|oral argument|court date)\b/i;
  const deadline=/\b(?:deadline|due|no later than|last day|expires?|(?:file|submit|return|serve|provide|deliver|pay|respond|send)\b.{0,65}\bby|must\b.{0,65}\bby)\b/i;
  const task=/^(?:(?:you (?:must|should)|please|remember to)\s+)?(?:bring|prepare|review|organize|print|gather|sign|complete|return|check|read|take|submit|file|serve|deliver|provide|send|contact)\b/i;
  const tidy=s=>s.replace(/^[\s•*-]+/,'').replace(/\s+/g,' ').trim();
  function analyze(raw) {
    const lines=raw.replace(/\r\n?/g,'\n').split(/\n|;\s+|(?<=[.!?])\s+(?=(?:Please|You|The |Bring |Prepare |Submit |File |Hearing |Deadline |Review |Attend |Response |Return |Exhibits? |Trial |Court |Appear ))/).map(tidy).filter(Boolean);
    const rows=[],warnings=[],seen=new Set();
    const warn=(reason,line)=>{if(warnings.length<30)warnings.push({reason,line:line.slice(0,450)});};
    const numberList=[];
    let uncertainNumber=false;
    for(const line of lines){
      const m=line.match(/\b(?:case|docket|cause|file|civil action)\s*(?:no\b\.?|number\b|#|:)\s*[:#]?\s*(.+)$/i);
      if(!m)continue;
      const value=m[1].replace(/\.$/,'').trim();
      if(!/^(?=.{2,65}$)(?=.*\d)[a-z0-9][a-z0-9:./_-]*(?:\s+(?:[a-z]{1,5}|[0-9]{1,16}|[-/]))*$/i.test(value)){
        warn('Unclear case number. Choose the correct case.',line);
        uncertainNumber=true;continue;
      }
      if(!numberList.includes(value))numberList.push(value);
    }
    const court=(lines.find(s=>/\bcourt\b/i.test(s)&&!/court (?:date|appearance|order|hearing|notice)|\d{4}/i.test(s)&&s.length<180)||'').replace(/^court\s*:\s*/i,'');
    const title=(lines.find(s=>/\s(?:v\.?|vs\.?|versus)\s/i.test(s)&&s.length<160)||lines.find(s=>/^(?:case (?:name|title)|caption)\s*:/i.test(s))||'').replace(/^(?:case (?:name|title)|caption)\s*:\s*/i,'').slice(0,160);
    const zone=lines.find(s=>/^(?:time\s*zone\b|(?:all )?times? (?:shown |are )?(?:in |use )?(?:pacific|central|eastern|mountain|[ECMP][DS]?T)\b)/i.test(s));
    if(zone)warn('A time zone is listed. Compare all times with the original.',zone);
    const changed=lines.some(s=>cancelled.test(s));
    if(changed)warn('Possible change or cancellation. Compare with earlier notices. No dates selected.',lines.find(s=>cancelled.test(s)));
    if(numberList.length>1)warn('Multiple case numbers. Confirm the correct case.',numberList.join(', '));
    let limited=false;
    for(let i=0;i<lines.length;i++){
      let line=lines[i],found=line.match(dateRE)||[];
      if(line.length>1000){warn('Long passage. Check the original.',line);continue;}
      if(!found.length&&/^(?:(?:notice of )?(?:hearing|trial|conference|appearance|deadline|court|response|filing)\b.{0,55}|date:?)$/i.test(line)&&!relative.test(line)&&lines[i+1]?.search(dateRE)===0){
        line+=' '+lines[++i];found=line.match(dateRE)||[];
      }
      if(found.length===1&&/^(?:time\s*:?\s*|at\s+)(?:\d|noon)/i.test(lines[i+1]||''))line+=' '+lines[++i];
      if(relative.test(line)){warn('Relative timing. No date calculated.',line);continue;}
      if(cancelled.test(line))continue;
      if(found.length>1){warn('Several dates together. Check each separately.',line);continue;}
      let day='',time='',kind='',titleText=line;
      if(found.length){
        day=parseDate(found[0]);
        if(!day){warn('Ambiguous or invalid date. Check month and day.',line);continue;}
        const clock=[...line.matchAll(timeRE)];
        if(clock.length>1||/\b(?:UTC|GMT|[ECMP][DS]?T|(?:H|A|AK)[DS]T|eastern|central|mountain|pacific|hawaii|alaska|[a-z]+ time|noon|midnight)\b/i.test(line)||/\bat\s+\d{1,2}\b/i.test(line)&&!clock.length){
          warn('Check time or time zone manually.',line);continue;
        }
        if(clock.length){
          const [,h,m,ap,hr,min]=clock[0];
          if(ap&&(+h<1||+h>12||+m>59)||!ap&&+hr>=1&&+hr<=12){warn('Check AM or PM.',line);continue;}
          time=ap?pad(+h%12+(/p/i.test(ap)?12:0))+':'+(m||'00'):hr+':'+min;
        }
        const modelKind=classify(line);
        if(deadline.test(line))kind='deadline';
        else if(/\b(?:mailed|dated|issued|served|received|signed|filed|sent|entered)\b/i.test(line))kind='event';
        else if(hearing.test(line))kind='hearing';
        else if(['deadline','hearing'].includes(modelKind)){warn('Unclear date label. Check the original.',line);continue;}
        else kind='event';
        titleText=tidy(line.replace(found[0],'').replace(timeRE,'')).replace(/(?:\b(?:on|at|by|for)\b[\s:.,-]*)+$/i,'').replace(/[:.,-]+$/,'').trim();
        if(!titleText||titleText.length<3)titleText='Date in notice';
      }else if(/\b\d{1,2}\/\d{1,2}\b|\b(?:due|deadline|scheduled|hearing date|trial date)\b/i.test(line)||line.match(timeRE)){
        warn('Date or time needs a manual check.',line);continue;
      }else if(task.test(line)&&line.length>7)kind='task';
      else continue;
      if(rows.length>=24){limited=true;continue;}
      const key=kind+'|'+line.toLowerCase();
      if(seen.has(key))continue;
      seen.add(key);
      rows.push({kind,title:titleText.slice(0,160),day,time,quote:line,selected:!zone&&!changed&&!uncertainNumber&&numberList.length<2});
    }
    if(limited)warn('Only the first 24 items are listed. Check remaining text.','');
    return {title,court,uncertainNumber:uncertainNumber||numberList.length>1,number:!uncertainNumber&&numberList.length===1?numberList[0]:'',rows,warnings};
  }
  function ask(query,entries,today) {
    const q=query.trim().toLowerCase(),intent=classify(q);
    const open=entries.filter(e=>!e.done);
    const byDate=(a,b)=>(a.day+a.time).localeCompare(b.day+b.time);
    const pending=open.filter(e=>['deadline','hearing','task'].includes(e.kind)).sort(byDate);
    const dates=pending.filter(e=>e.kind!=='task');
    let list,heading;
    if(/\b(late|overdue|missed|past due)\b/.test(q)){
      list=pending.filter(e=>e.day<today);heading='Open items with past dates';
    }else if(/\b(today|tomorrow|this week)\b/.test(q)){
      const start=Date.parse(today),day=86400000;
      list=pending.filter(e=>{const diff=(Date.parse(e.day)-start)/day;return q.includes('week')?diff>=0&&diff<7:diff===(q.includes('tomorrow')?1:0);});
      heading=q.includes('week')?'Next seven days':q.includes('tomorrow')?'Tomorrow':'Today';
    }else if(/\b(next|upcoming|coming up|schedule)\b/.test(q)&&!/\b(hearing|trial|deadline|tasks?|due)\b/.test(q)){
      list=dates.filter(e=>e.day>=today);heading='Upcoming dates';
    }else{
      const kind=/\bhearings?\b/.test(q)?'hearing':/\b(deadlines?|due)\b/.test(q)?'deadline':/\b(tasks?|to do|checklist)\b/.test(q)?'task':intent;
      const labels={hearing:'Upcoming hearings',deadline:'Open deadlines',task:'Open tasks',research:'Research notes',evidence:'Evidence',draft:'Drafts',event:'Recorded events'};
      heading=labels[kind]||'Matching records';
      if(kind){
        list=(['hearing','deadline','task'].includes(kind)?pending:entries).filter(e=>e.kind===kind&&(kind!=='hearing'||e.day>=today)).sort(byDate);
        if(kind==='research'&&/unchecked|need|review/.test(q))list=list.filter(e=>!e.review);
      }else{
        const words=terms(q).filter(w=>w.length>=3&&!['find','where','did','about','which'].includes(w));
        list=entries.filter(e=>words.length&&words.every(w=>[e.title,e.source,e.notes,e.file].join(' ').toLowerCase().includes(w)));
      }
    }
    return {heading,list};
  }
  return {analyze,ask,classify};
})();
