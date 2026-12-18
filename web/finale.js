'use strict';
Object.assign(hebrew,{
  Leaderboard:'טבלת השיאים','Fastest times on this device':'הזמנים המהירים ביותר במכשיר הזה',
  'Beat all ten bosses to set the first time!':'נצחו את כל עשרת הבוסים וקבעו את השיא הראשון!',
  'Finish time':'זמן המשחק','Place #':'מקום #','Fastest time!':'שיא המהירות!',
  'Items eaten':'פריטים שנאכלו','Gold recovered':'זהב שנאסף בחזרה',
  'Right answers':'תשובות נכונות','Wrong answers':'תשובות שגויות',
  'Only part of this older game was recorded, so it won’t appear on the leaderboard.':'רק חלק מהמשחק הישן הזה נרשם, ולכן הוא לא יופיע בטבלת השיאים.',
  Home:'הביתה','Free roam':'חקירה חופשית','What you ate':'מה אכלתם',
  'Fruit & veg':'פירות וירקות','Power-ups & treasure':'כוחות ואוצרות',
  Apple:'תפוח',Carrot:'גזר',Berry:'פרי יער',Treasure:'אוצר'
});

function finishTime(seconds) {
  const ticks=Math.round(seconds*100),two=n=>String(n).padStart(2,'0');
  return `${Math.floor(ticks/360000)}:${two(Math.floor(ticks/6000)%60)}:${two(Math.floor(ticks/100)%60)}.${two(ticks%100)}`;
}

function showLeaderboard(close,highlight) {
  const date=new Intl.DateTimeFormat(language,{year:'numeric',month:'short',day:'numeric'});
  const rows=leaderboard.map(({name,icon,skin,seconds,date:stamp},i)=>{
    const [label,light,dark,accent]=skins[skin];
    return `<li${stamp===highlight?' aria-current="true"':''}>
      <span class="place">${i+1}</span>${img(clean(icon),'racer')}
      <div><bdi>${clean(name)}</bdi><small><i style="background:linear-gradient(120deg,${light} 40%,${accent} 40% 60%,${dark} 60%)"></i>${tr(label)}</small></div>
      <div class="raceTime"><bdi dir="ltr">${finishTime(seconds)}</bdi><small>${date.format(stamp)}</small></div>
    </li>`;
  }).join('');
  dialog('Leaderboard',`<div class="raceBoard">${img('trophy')}
    <p>${tr(rows?'Fastest times on this device':'Beat all ten bosses to set the first time!')}</p>
    ${rows?`<ol>${rows}</ol>`:''}${button('done','Back')}</div>`,close);
  $('#done').onclick=close;
}

function biteBreakdown(counts) {
  const prey=[],foes=[];
  for(const id in wildlife) (wildlife[id].kind===3?foes:prey).push(id);
  const groups=[['Fruit & veg',fruits],['Power-ups & treasure',['Treasure',...powers]],['Prey',prey],['Foes',foes]];
  return groups.map(([label,ids])=>`<section><h4>${tr(label)}</h4><dl>${ids.map(id=>{
    const name=wildlife[id]?animalName(id):id[0]==='+'||id[0]==='×'?mathText(id):tr(id[0].toUpperCase()+id.slice(1));
    return `<div${counts[id]?'':' class="uneaten"'}><dt><bdi>${name}</bdi></dt><dd>${counts[id]||0}</dd></div>`;
  }).join('')}</dl></section>`).join('');
}

function showFinale(p) {
  const run=p.run,dragon=skins.length-1;
  const place=run.partial?0:leaderboard.findIndex(row=>row.date===run.date)+1;
  const total=Object.values(run.counts).reduce((sum,n)=>sum+n,0);
  const stats=[['Items eaten',total],['Gold recovered',run.rescued],['Right answers',run.correct],['Wrong answers',run.misses]];
  const confetti=Array.from({length:24},(_,i)=>`<i style="left:${(i*37)%100}%;animation-delay:${i%7*110}ms"></i>`).join('');
  dialog('Dragon Champion!',`<div class="finale">
    <div class="finishOverview">
      <div class="dragonPrize">
        <div class="dragonGlow">${img('star')}<img src="${preview(dragon)}" alt="">${img('star')}</div>
        <strong>${game.newUnlock?tr('New skin!')+' ':''}${tr(skins[dragon][0])}</strong>
        <small>${tr(game.newUnlock?'Available when you start a new game.':perks[dragon])}</small>
        <div class="confetti" aria-hidden="true">${confetti}</div>
      </div>
      <div class="finishSummary">
        <div class="champion">${img(clean(p.icon))}<bdi>${clean(p.name)}</bdi></div>
        ${tr('All ten bosses beaten!')}
        <div class="finishClock">
          <span>${tr('Finish time')}<strong dir="ltr">${finishTime(run.seconds)}</strong></span>
          ${place?`<b>${img('trophy')}${tr(place===1?'Fastest time!':'Place #',undefined,place)}</b>`:''}
        </div>
        <div class="finishStats">${stats.map(([key,n])=>`<span>${tr(key)}<strong>${n}</strong></span>`).join('')}</div>
      </div>
    </div>
    ${run.partial?`<p class="partialRun">${tr('Only part of this older game was recorded, so it won’t appear on the leaderboard.')}</p>`:''}
    <div class="finishActions">${button('finishHome','Home')}${button('seeTimes','Leaderboard','secondary')}${button('continue','Free roam','quiet')}</div>
    <h3>${tr('What you ate')}</h3><div class="biteList">${biteBreakdown(run.counts)}</div>
  </div>`,showHome);
  $('#finishHome').onclick=showHome;
  $('#continue').onclick=resume;
  $('#seeTimes').onclick=()=>showLeaderboard(()=>showFinale(p),run.date);
}
