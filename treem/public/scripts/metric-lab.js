(() => {
  const lab = document.querySelector('#metricLab');
  if (!lab) return;
  function el(tag, content, parent = lab) {
    const item = document.createElement(tag);
    item.textContent = content;
    parent.append(item);
    return item;
  }
  function select(parent, title, options, change) {
    const input = el('select', '', el('label', title, parent));
    options.forEach(name => el('option', name, input));
    input.onchange = () => change(input.selectedIndex);
    return input;
  }
  function number(parent, title, initial, update, type = 'number') {
    const input = el('input', '', el('label', title, parent));
    Object.assign(input, {type, min:0, step:type === 'range' ? '1' : 'any', value:initial,oninput:update});
    return input;
  }
  function button(parent, title, click) { el('button', title, parent).onclick = click; }
  const catalog = [];
  function collect(node, part, branch) {
    if (node.formula && node.short && node.formula.trim().length > 2) catalog.push({...node,part,branch});
    (node.children || []).forEach(child => collect(child,part,branch || child));
  }
  ['B2C','B2B','QA','SUPPORT','A11Y','AI','PERF','PRIV','GAMES'].forEach(p => collect(window['T_'+p],p));
  function identity(parent,n){
    const part=n.part.toLowerCase(), branch=n.branch;
    const icon=el('img','',parent);
    icon.alt=''; icon.width=32; icon.height=32;
    icon.onerror=()=>{icon.onerror=null;icon.src='logo.png'};
    icon.src=branch ? getBranchIconSrc(part,branch.code || branch.id) : 'logo.png';
    const name=el('span',n.name,parent);
    name.style.color=branchPaletteColor(part,branch?.id || 'root');
    parent.classList.add('labIdentity');
  }
  const ops = [
    ['Доля (%)',(a,b)=>100*a/b], ['Отношение',(a,b)=>a/b], ['Произведение',(a,b)=>a*b],
    ['Разность',(a,b)=>a-b], ['Сумма',(a,b)=>a+b], ['Доля без события (%)',(a,b)=>100*(1-a/b)], ['Доля побед',(a,b)=>100*a/(a+b)]
  ];
  const defaults = {
    CTR:['Клики','Показы',0,3,1],CVR_Install:['Установки','Визиты',0,30,10],
    D7:['Вернулись на 7-й день','Размер когорты',0,25,10],
    CAC:['Расходы на привлечение, ₽','Новые платящие клиенты',1,100,150,12000,100,' ₽'],CrashFree:['Пользователи с крашем','Активные пользователи',5,99.5,98],
    LTV:['ARPU за месяц, ₽','Средняя длительность жизни, мес.',2,150,80,50,6,' ₽']
  };
  const extraModels = {
    TTV:['Первое ценностное действие, мин от начала наблюдения','Первый запуск, мин от начала наблюдения',3,5,15,24,12,' мин'],
    nps:['Промоутеры, %','Критики, %',3,40,10,65,15,' п.'],
    win_rate:['Выигранные сделки','Проигранные сделки',6,40,15,18,42,'%'],
    arpa:['MRR, ₽','Платящие аккаунты',1,1000,400,60000,80,' ₽/мес.'],
    CoreActionFreq:['Ключевые действия за неделю','Активные пользователи за неделю',1,4,1,320,100,' действий/чел.'],
    FeatureAdoption:['Использовали функцию','Активные пользователи',0,40,10,240,800],
    D1:['Вернулись на день 1','Размер когорты',0,40,15],
    D30:['Вернулись на день 30','Размер когорты',0,15,5],
    AHA:['Получили первую ценность','Новые пользователи',0,50,20],
    OnbCompletion:['Завершили онбординг','Новые пользователи',0,70,30],
    OptIn:['Дали разрешение','Увидели запрос',0,50,20],
    Stickiness:['DAU','MAU',0,30,10],
    SessionsPerUser:['Сессии','Активные пользователи',1,4,1],
    RefundRate:['Возвраты','Покупки',0,2,5],
    PaywallCVR:['Оплатили','Увидели paywall',0,5,1],
    'LTV/CAC':['LTV','CAC',1,3,1],
    signup_cr:['Регистрации','Визиты',0,10,3],
    cpl:['Расходы','Лиды',1,50,100],
    RollbackRate:['Откаты','Релизы',0,2,8],
    FirstContactResolution:['Решены с первого обращения','Все обращения',0,80,50]
  };
  function calculatorModel(n){
    const curated = (n.part==='B2C' && defaults[n.code]) || extraModels[n.code];
    if(curated)return curated;
    // Accept only an explicit percentage with one unambiguous division.
    const match=n.formula.match(/^[^=]+?=\s*([^=;×÷]+?)\s+[/÷]\s+([^=;×÷]+?)\s*×\s*100%\s*$/u);
    if(!match || n.children?.length)return null;
    const labels=match.slice(1).map(x=>x.trim().replace(/^\((.*)\)$/,'$1'));
    const lower=/error|fail|incident|churn|violation|hallucin|takeover|regression|stale|reopen|escape|defect/i.test(n.code);
    return [...labels,0,...(lower?[2,10]:[90,70])];
  }
  const formulas=catalog.map(n=>({...n,model:calculatorModel(n)})).filter(n=>n.model);
  function calculator(view) {
    const picker=el('div','',view);picker.className='labPicker';
    const search=el('input','',el('label','Поиск формулы',picker));
    search.type='search';search.placeholder='Название, код или раздел';
    const matches=el('div','',picker);matches.className='labMatches';
    function suggest(){
      const q=search.value.trim().toLowerCase();
      matches.replaceChildren();
      formulas.forEach((n,i)=>{
        if(![n.code,n.name,n.part,n.formula].some(v=>String(v).toLowerCase().includes(q)))return;
        const btn=el('button','',matches);
        identity(btn,n);el('small',n.part,btn);
        btn.onclick=()=>{draw(i);matches.hidden=true};
      });
      if(!matches.childElementCount)el('p','Совпадений нет',matches);
      matches.hidden=false;
    }
    matches.hidden=true;
    picker.onfocusout=e=>{if(!picker.contains(e.relatedTarget))matches.hidden=true};
    search.onfocus=suggest;search.oninput=suggest;search.onclick=suggest;
    view.addEventListener('keydown',e=>{if(e.key==='Escape')matches.hidden=true});
    const fields = el('div','',view);
    function draw(index) {
      fields.replaceChildren();
      const n = formulas[index], model=n.model;
      identity(el('h2','',fields),n);
      el('p',n.formula,fields);
      const equation=el('div','',fields);
      equation.className='labEquation';
      const tile=()=>el('div','',equation);
      const sign=text=>el('b',text,equation);
      const op=model[2];
      if(op===5){el('strong','1',tile());sign('− (');}
      const a=number(tile(),model[0],model[5] ?? 5,update);
      sign(op===6?'÷ (':['÷','÷','×','−','+','÷'][op]);
      let repeated;
      if(op===6){repeated=el('strong','',tile());sign('+');}
      const b=number(tile(),model[1],model[6] ?? 100,update);
      if([0,5,6].includes(op)){
        sign(op===0?'×':') ×');
        el('strong','100%',tile());
      }
      sign('=');
      const total=tile();
      el('small','Результат',total);
      const result=el('output','',total);
      const limits=el('fieldset','',fields);el('legend','Учебные границы',limits);
      const good = number(limits,'Норма от / до',model[3],update), bad = number(limits,'Критично от / до',model[4],update);
      function update() {
        const [x,y,g,r] = [a,b,good,bad].map(i=>i.valueAsNumber);
        if(repeated)repeated.textContent=a.value;
        const v = ops[op][1](x,y);
        if ((n.code==='nps' && x+y>100) || (n.code==='TTV' && x<y) || ![x,y,g,r,v].every(Number.isFinite) || ([0,5].includes(model[2]) && x>y) || g===r || Math.min(x,y)<0) {result.textContent='Проверьте значения, знаменатель и границы.';return;}
        const level = g>r ? (v>=g?0:v<=r?2:1) : (v<=g?0:v>=r?2:1);
        result.style.color=['#71e3a9','#ffbd75','#ff8585'][level];
        result.textContent=v.toLocaleString('ru-RU',{maximumFractionDigits:3})+(model[7] ?? ([0,5].includes(op)?'%':''))+' · '+['Норма','Предупреждение','Критично'][level];
      }
      update();
    }
    draw(formulas.findIndex(n=>n.code==='CTR'));
  }
  function funnel(view) {
    const presets = [
      [['Переход',12],['Установка',32],['Активация',45]],
      [['Заявка',8],['Демо',50],['Сделка',25]],
      [['Корзина',18],['Оформление',65],['Оплата',80]]
    ];
    select(view,'Пресет',['Приложение','B2B','Магазин'],load);
    const start = number(view,'На входе',10000,update);

    const list = el('div','',view);
    let rows=[];
    function add(name,rate) {
      const rowEl=el('section','',list);rowEl.className='labStage';
      const graph=el('figure','',rowEl);graph.className='labFunnel';
      const box=el('div','',rowEl), title=el('input','',el('label','Этап',box));
      title.value=name;title.oninput=update;
      const slider=number(box,'Конверсия, %',rate,()=>{value.value=slider.value;update()},'range');
      const value=number(box,'Точное значение, %',rate,()=>{slider.value=value.value;update()});
      value.max=100;
      const bar=el('progress','',box), out=el('strong','',box);
      const row={title,value,bar,out,graph};rows.push(row);
      button(box,'Удалить',()=>{rows=rows.filter(x=>x!==row);rowEl.remove();update()});
      update();
    }
    function update() {
      let count=start.valueAsNumber;

      for(const {title,value,bar,out,graph} of rows){
        graph.replaceChildren();
        const before=count;
        count=Number.isFinite(count)&&count>=0&&value.validity.valid?Math.round(count*value.valueAsNumber/100):NaN;
        if(Number.isFinite(count)){
          const band=el('div','',graph);
          const inset=n=>50*(1-n/(start.valueAsNumber||1))+'%';
          const top=inset(before), bottom=inset(count);
          band.style.clipPath='polygon('+top+' 0, calc(100% - '+top+') 0, calc(100% - '+bottom+') 100%, '+bottom+' 100%)';
          el('figcaption',title.value+' · '+count.toLocaleString('ru-RU'),graph);
        }
        bar.max=Math.max(1,start.valueAsNumber||1);bar.value=count||0;
        out.textContent=Number.isFinite(count)?count.toLocaleString('ru-RU')+' чел.':'Проверьте ввод';
      }
    }
    function load(i){list.replaceChildren();rows=[];presets[i].forEach(args=>add(...args))}
    button(view,'Добавить этап',()=>add('Новый этап',50));load(0);
  }
  const codes='CTR CVR_Install AHA TTV OnbCompletion OptIn Stickiness SessionsPerUser FeatureAdoption CoreActionFreq D1 D7 D30 Churn WinBack PaywallCVR LTV RefundRate CrashFree Rating CAC Payback signup_cr cpl win_rate ChangeFailureRate RollbackRate DefectEscapeRate FirstResponseTime TimeToResolution SLACompliance FirstContactResolution HallucinationRate TaskSuccessRate LCP INP CLS MFAAdoptionRate LoginSuccessRate CriticalCriteriaPassRate'.split(' ');
  function quiz(host){
    const view=el('section','',host);view.className='labQuiz';
    const bank=codes.map(code=>catalog.find(n=>n.code===code));
    let i=0,score=0;
    function draw(){
      view.replaceChildren();
      if(i===bank.length){
        const pct=score/40*100;
        el('h2','Поздравляем!',view);
        el('h3',['Новичок','Ученик','Практик','Аналитик','Эксперт'][Math.min(4,Math.floor(pct/20))],view);
        el('p',['Вы сделали первый шаг. Начните повторение с определений базовых метрик.','Вы узнаёте часть метрик. Разберите вопросы, где похожие показатели легко перепутать.','Вы уверенно ориентируетесь в знакомых метриках. Повторите определения из других разделов.','Вы хорошо различаете метрики даже из разных областей.','Вы отлично ориентируетесь в определениях и назначении метрик.'][Math.min(4,Math.floor(pct/20))],view);
        el('p','Правильных: '+score+' · Неправильных: '+(bank.length-score)+' · '+pct+'%',view);
        button(view,'Пройти снова',()=>{i=0;score=0;draw()});return;
      }
      const n=bank[i];
      const progress=el('progress','',view);progress.max=40;progress.value=i;progress.setAttribute('aria-label','Отвечено вопросов');
      const image=el('img','',view);image.src='quiz/'+(i+1)+'.jpg';image.width=image.height=220;image.alt='';image.className='labPicture';
      view.animate([{opacity:0},{opacity:1}],{duration:230});
      el('p','Вопрос '+(i+1)+' из 40',view);el('h2',n.short,view);
      const answers=el('div','',view);answers.className='labAnswers';
      const shuffle=items=>{
        for(let k=items.length-1;k>0;k--){
          const j=Math.floor(Math.random()*(k+1));
          [items[k],items[j]]=[items[j],items[k]];
        }
        return items;
      };
      const distractors=shuffle(bank.filter(metric=>metric!==n)).slice(0,5);
      for(const choice of shuffle([n,...distractors])){
        const answer=el('button','',answers);identity(answer,choice);answer.onclick=()=>{
          answers.querySelectorAll('button').forEach(b=>b.disabled=true);
          if(choice===n)score++;
          progress.value=i+1;
          const feedback=el('div','',view);feedback.className='labFeedback';
          const card=el('div','',feedback);
          el('h3',choice===n?'Верно':'Неверно',card);
          identity(el('strong','',card),n);
          el('p',n.why || n.formula,card);
          el('p',score+' из '+(i+1)+' · '+(100*score/(i+1)).toFixed(1)+'%',card);
          const glow=choice===n?'rgba(45,180,104,.56)':'rgba(210,57,70,.56)';
          feedback.animate([{backgroundColor:glow},{backgroundColor:glow,offset:.55},{backgroundColor:'rgba(8,8,8,.72)'}],2000);
          const next=el('button',i===39?'Результат':'Далее',card);
          next.focus();
          next.onclick=async()=>{next.disabled=true;await feedback.animate([{opacity:1},{opacity:0}],180).finished;i++;draw()};

        };
      }
    }
    el('h2','Добро пожаловать в «Угадай метрику»',view);
    el('p','Прочитайте описание и выберите одну из шести метрик. После ответа появится разбор, а после 40 вопросов вы увидите свой результат.',view);
    button(view,'Стартовать',draw);
  }
  function labPaths(){
    const boot=window.__TREEM_BOOT__||{};
    const base=(boot.base||'/treem/').replace(/\/?$/,'/');
    return {
      base,
      formulas: base+'sandbox/formulas/',
      funnel: base+'sandbox/funnel/',
      quiz: base+'sandbox/quiz/'
    };
  }
  function isLabPage(){
    const boot=window.__TREEM_BOOT__||{};
    if(boot.kind==='lab')return true;
    return /\/sandbox\/(formulas|funnel|quiz)\/?$/.test(location.pathname);
  }
  function currentLabMode(){
    const boot=window.__TREEM_BOOT__||{};
    if(typeof boot.labMode==='number')return boot.labMode;
    if(location.pathname.includes('/funnel'))return 1;
    if(location.pathname.includes('/quiz'))return 2;
    return 0;
  }
  function route(){
    lab.hidden=!isLabPage();
    if(lab.hidden)return;
    if(lab.childElementCount){
      // already built — sync mode via navigation links only
      return;
    }
    const modes=[
      ['Конструктор формул','Выберите метрику и введите значения, чтобы рассчитать результат.',calculator],
      ['Создать воронку','Настройте этапы и посмотрите, сколько пользователей дойдёт до цели.',funnel],
      ['Угадай метрику','Узнайте метрику по описанию и проверьте себя в 40 вопросах.',quiz]
    ];
    const paths=labPaths();
    const hrefs=[paths.formulas,paths.funnel,paths.quiz];
    const header=el('div','');header.className='labHeader';
    const switcher=el('div','',header);switcher.className='labModes';
    switcher.setAttribute('role','group');switcher.setAttribute('aria-label','Выбор интерактива');
    const title=el('h1','',header), intro=el('p','',header);
    const view=el('section','');view.className='labWorkspace';
    let active=-1;
    const tabs=modes.map(([name],i)=>{
      const tab=el('a',name,switcher);
      tab.href=hrefs[i];
      tab.setAttribute('role','button');
      tab.onclick=(e)=>{
        // same-page SPA feel when already on lab shell
        if(location.pathname.replace(/\/$/,'')===hrefs[i].replace(/\/$/,'').replace(/^https?:\/\/[^/]+/,'')){
          e.preventDefault();
          activate(i);
          return;
        }
      };
      return tab;
    });
    // style anchors like buttons
    switcher.querySelectorAll('a').forEach(a=>{
      a.style.textDecoration='none';
      a.style.display='inline-flex';
      a.style.alignItems='center';
      a.style.justifyContent='center';
    });
    function activate(i){
      if(i===active)return;
      active=i;
      tabs.forEach((tab,j)=>tab.setAttribute('aria-pressed',String(i===j)));
      title.textContent=i===1?'Конструктор воронки':modes[i][0];
      intro.textContent=modes[i][1];
      view.replaceChildren();modes[i][2](view);
    }
    activate(currentLabMode());
  }
  addEventListener('popstate',route);route();
})();
