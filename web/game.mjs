import { $, count, cash, params, route, share, options, link } from './ui.mjs';
import { fiscal } from './model.mjs';
import { kinds } from './debt-model.mjs';
import { gameDeck, gamePick, resultText, assess } from './game-model.mjs';

function hundred(grid, shape) {
  const icons=Array.from({length:100},(_,n)=>{
    const use=document.createElementNS('http://www.w3.org/2000/svg','use');
    use.setAttribute('href','#'+shape);
    use.setAttribute('x',24*(n%10));
    use.setAttribute('y',24*Math.floor(n/10));
    use.style.setProperty('--row',Math.floor(n/10));
    grid.append(use);
    return use;
  });
  return share => {
    const filled=Math.round(share);
    icons.forEach((icon,n)=>icon.classList.toggle('filled',n<filled));
  };
}

export function initGame(data,presets) {
  const deck=gameDeck(data.rows,presets);
  if (!deck.length) throw Error('No complete shares');
  const year=$('gameYear'), kind=$('gameKind');
  const field=$('guess'), slider=$('guessRange');
  const folders=hundred($('caseGrid'),'folder'), coins=hundred($('moneyGrid'),'loonie');
  const years=[...new Set(deck.map(r=>r.year))].sort((a,b)=>b-a);
  options(year,years.map(y=>[y,fiscal(y)]));
  share($('shareGame'));
  $('gameSource').append(link(data.file,'Public Accounts CSV'));
  let round=null, answered=false;

  function save() {
    route({tab:'game',year:round.year,kind:round.code,view:answered?'answer':'play'});
  }

  function estimate() {
    const value=field.valueAsNumber;
    const valid=assess(round,value)!==null;
    $('checkGuess').disabled=!valid;
    $('less').disabled=!valid || value<=0;
    $('more').disabled=!valid || value>=100;
    field.setAttribute('aria-invalid',!valid);
    if (valid) slider.value=value;
    slider.setAttribute('aria-valuetext',cash(+slider.value)+' out of $100');
    $('moneyShare').textContent=valid?cash(value):'—';
    $('moneyCount').textContent=valid?'Out of $100 in decisions':'Enter a whole dollar from 0 to 100.';
    coins(valid?value:0);
  }

  function play(next) {
    round=next;
    answered=false;
    year.value=round.year;
    options(kind,Object.entries(kinds)
      .filter(([code])=>deck.some(r=>r.year===round.year && r.code===code))
      .map(([code,[label]])=>[code,label]));
    kind.value=round.code;
    const [name,meaning]=kinds[round.code];
    $('gameLabel').textContent=name+' · '+fiscal(round.year);
    $('definition').textContent=meaning;
    $('caseShare').textContent=resultText(round.cases.share);
    $('caseCount').textContent=count(round.cases.value)+' of '+count(round.cases.total)+' cases';
    folders(round.cases.share);
    $('gameResult').hidden=true;
    $('prediction').hidden=false;
    $('moneyGrid').classList.remove('counted');
    $('moneyLabel').textContent='Your guess';
    $('ask').textContent='How much of every $100 did '+name.toLowerCase()+' represent?';
    $('seeApprovals').href='#tab=debt&year='+round.year+'&by=cases&kind='+round.code;
    field.value='50';
    estimate();
    save();
  }

  function reveal(guess, focus=true) {
    answered=true;
    const {money,cases,largest}=round;
    const amount=resultText(money.share,true);
    const off=assess(round,guess);
    $('prediction').hidden=true;
    $('gameResult').hidden=false;
    $('grade').hidden=off===null;
    $('grade').textContent=off===null?'':'Your guess · '+cash(guess)+' · '+
      (off===0?'Right to the nearest dollar!':cash(Math.abs(off))+(off<0?' low':' high')+' to the nearest dollar');
    $('moneyLabel').textContent='Of every $100';
    $('moneyShare').textContent=amount;
    $('moneyCount').textContent=cash(money.value)+' of '+cash(money.total);
    coins(money.share);
    $('moneyGrid').classList.add('counted');
    $('outcome').textContent=resultText(cases.share)+' of cases, '+amount+' per $100';
    const lead=largest.share===null?'Largest row by case count':
      'One row covers '+resultText(largest.share)+' of cases in this category';
    $('why').textContent=lead+'. '+largest.agency+' · '+count(largest.quantity)+
      ' cases · CSV row '+largest.line;
    save();
    if (focus) {
      $('outcome').focus({preventScroll:true});
      $('gameCharts').scrollIntoView({block:matchMedia('(max-width:780px)').matches?'start':'nearest'});
    }
  }

  function restore(read=true) {
    if (!read && round) {
      save();
      return;
    }
    const state=gamePick(deck,params());
    play(state.round);
    if (state.answered) reveal(null,false);
  }

  year.onchange=()=>play(deck.find(r=>r.year===+year.value && r.code===kind.value)
    ?? deck.find(r=>r.year===+year.value));
  kind.onchange=()=>play(deck.find(r=>r.year===+year.value && r.code===kind.value));
  slider.oninput=()=>{field.value=slider.value;estimate();};
  field.oninput=estimate;
  field.onkeydown=e=>{
    if (e.key==='Enter' && !$('checkGuess').disabled) {
      e.preventDefault();
      reveal(field.valueAsNumber);
    }
  };
  $('less').onclick=()=>{field.stepDown();estimate();};
  $('more').onclick=()=>{field.stepUp();estimate();};
  $('checkGuess').onclick=()=>reveal(field.valueAsNumber);
  $('showAnswer').onclick=()=>reveal(null);
  function start(next) {
    play(next);
    slider.focus({preventScroll:true});
    $('gameCharts').scrollIntoView({block:matchMedia('(max-width:780px)').matches?'start':'nearest'});
  }
  $('nextGame').onclick=()=>start(deck[(deck.indexOf(round)+1)%deck.length]);
  $('playAgain').onclick=()=>start(round);
  restore();
  return restore;
}
