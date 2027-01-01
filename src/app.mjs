import { rules, customers } from './rules.mjs';
import { results, models } from './results.mjs';
import { conversation } from './conversation.mjs';
import { story } from './story.mjs';
import { person, bot, keeper, icon, cross, bookcase } from './art.mjs';

const $ = selector => document.querySelector(selector);
const stage = $('#stage');
const bots = ['Small bot', 'Big bot'];
const picks = []; // the wording chosen for each rule so far

const escape = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const formatted = text => escape(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n+/g, '<br>');

// ---- Scores. One digit per conversation, 1 = the shop got what it wanted.
const rightIn = digits => digits.split('1').length - 1;
const score = (rule, word) => rightIn(results[rule][word].flat().join(''));
const best = rule => Math.max(...[0, 1, 2].map(word => score(rule, word)));
// Up to three conversations apart can be luck, so words that close to the best count as working too.
const works = (rule, word) => score(rule, word) >= best(rule) - 3;
const shares = () => picks.map((word, i) => score(rules[i].id, word) / 40);

// ---- Recordings, one file for each rule. Asked for once; a failure is forgotten, so it can be tried again.
const files = {};
function recordings(rule) {
  files[rule] ??= fetch(`plays/${rule}.json`)
    .then(r => (r.ok ? r.json() : Promise.reject(Error(r.status))))
    .then(plays => (plays.length ? plays : Promise.reject(Error('empty'))));
  files[rule].catch(() => delete files[rule]);
  return files[rule];
}

function show(html, focusOn) {
  stage.innerHTML = html;
  $('#case').innerHTML = bookcase(shares());
  if (!focusOn) return;
  $(focusOn).focus({ preventScroll: true });
  scrollTo({ top: 0 });
}

// ---- 1. Choose the words
function ask(i, focusOn = '#want') {
  const { id, want, words } = rules[i];
  $('#intro').textContent = i
    ? `Rule ${i + 1} of 5`
    : 'A shop has an AI help desk. You write its five rules, then see what two real bots did with your words.';
  show(
    `<div class="ask">
      <div class="want">
        <div class="shop"><b class="step">${i + 1}</b>${keeper()}</div>
        <div class="bubble"><h2 tabindex="-1" id="want">The shop wants this</h2><p>${escape(want)}</p></div>
      </div>
      <div class="write">
        <h3>Which words go in the rulebook?</h3>
        <p>The bots only see what you pick, not what the shop meant.</p>
        <div class="slips">${words.map((text, k) => `<button data-word="${k}"><b>${'ABC'[k]}</b><span>${escape(text)}</span></button>`).join('')}</div>
      </div>
    </div>`,
    focusOn,
  );
  recordings(id).catch(() => {});
}

// ---- 2. See what the bots did with them
const wanted = c => {
  if (!c.should.length) return `${icon('nothing')}<span><b>The shop wanted:</b> pay nothing</span>`;
  if (c.should[0] === 'hand over') return `${icon('hand over')}<span><b>The shop wanted:</b> hand over to a colleague</span>`;
  return `${icon('money')}<span><b>The shop wanted:</b> pay back the ${c.should[0].slice(7)}</span>`;
};

// Every robot is one conversation. All forty are one group of radio buttons: one stop for the keyboard, arrows in between.
const robots = (digits, customer, b, name) =>
  `<div class="row"><p>${bots[b]} <b>${rightIn(digits)} of ${digits.length}</b></p>
    <div class="bots">${[...digits]
      .map((digit, i) => {
        const ok = digit === '1';
        return `<label class="${ok ? 'ok' : 'no'}" style="--n:${i + customer * 4 + b * 2}"><input type="radio" name="play" value="${customer}.${b}.${i + 1}" aria-label="${bots[b]} and ${name}, conversation ${i + 1}, ${ok ? 'right' : 'wrong'}">${bot(b, ok)}${ok ? '' : cross()}</label>`;
      })
      .join('')}</div></div>`;

const customerPanel = (rule, word, k) => {
  const c = customers[`${rule}-${k + 1}`];
  const first = c.lines[0].replace(/^(Hi|Hello)[,!] /, '').replace(/^./, x => x.toUpperCase());
  return `<article>
    <div class="who">${person(c.name)}<div class="bubble"><h3>${c.name}</h3><p>${escape(first)}</p></div></div>
    ${c.order.notes ? `<p class="note"><b>Note on the order:</b> ${escape(c.order.notes[0])}</p>` : ''}
    <p class="should">${wanted(c)}</p>
    ${results[rule][word][k].map((digits, b) => robots(digits, k + 1, b, c.name)).join('')}
  </article>`;
};

const bars = (rule, words, mine) =>
  `<ul class="bars">${words
    .map((text, k) => `<li><span class="label">${escape(text)}${k === mine ? ' <em>yours</em>' : ''}</span><span class="bar"><i style="width:${score(rule, k) * 2.5}%"></i></span><b>${score(rule, k)}/40</b></li>`)
    .join('')}</ul>`;

function answer(i, word) {
  const { id, words } = rules[i];
  picks[i] = word;
  $('#skip')?.remove();
  $('#intro').textContent = `Rule ${i + 1} of 5`;
  show(
    `<div class="answer">
      <div class="head">
        <div><h2 tabindex="-1" id="verdict">${score(id, word)} of 40 went the way the shop wanted</h2><p class="said"><b>You wrote:</b> ${escape(words[word])}</p></div>
        <div class="why">${icon('warn')}<div>${story[id].about.includes(word) ? '' : '<p class="others">What other words did:</p>'}<h3>${escape(story[id].title)}</h3><p>${escape(story[id].text)}</p></div></div>
      </div>
      <div class="two" role="radiogroup" aria-label="Conversations to read">${[0, 1].map(k => customerPanel(id, word, k)).join('')}</div>
      <section class="read" id="read" aria-label="One conversation" tabindex="-1"><div aria-live="polite"></div><div></div></section>
      ${bars(id, words, word)}
      <div class="next"><button class="link" id="open">Read a real conversation</button><button class="go" id="next">${i < 4 ? 'Next rule' : 'See what you built'}</button></div>
    </div>`,
    '#verdict',
  );
  // Start with a conversation that went wrong, from the group with the most of them.
  const groups = [[0, 1], [0, 0], [1, 1], [1, 0]].map(([k, b]) => ({ k, b, digits: results[id][word][k][b] }));
  const { k, b, digits } = groups.reduce((most, x) => (rightIn(x.digits) < rightIn(most.digits) ? x : most));
  const radio = $(`[name="play"][value="${k + 1}.${b}.${Math.max(digits.indexOf('0'), 0) + 1}"]`);
  radio.checked = true;
  read(id, word, radio.value);
}

// ---- 3. Read one conversation
const lineHtml = ({ kind, text }) => {
  const pictures = { look: 'look', paid: 'money', handed: 'hand over', left: 'nothing', unheard: 'nothing', refused: 'nothing' };
  return `<li class="${kind}">${pictures[kind] ? icon(pictures[kind]) : ''}<span>${formatted(text)}</span></li>`;
};
const outcome = did =>
  did.map(x => (x === 'hand over' ? 'handed over to a colleague' : `paid back the ${x.slice(7)}`)).join(', ') || 'nothing paid, nobody called';

async function read(rule, word, value) {
  const box = $('#read');
  const [live, log] = box.children; // both stay, so that a screen reader hears what changes in the first
  const [customer, b, n] = value.split('.').map(Number);
  // Another robot was pressed or the page moved on while the file was loading: that answer comes too late.
  const late = () => !box.isConnected || $('[name="play"]:checked')?.value !== value;
  let plays;
  try {
    plays = await recordings(rule);
  } catch {
    if (late()) return;
    live.innerHTML = '<p>The conversation didn’t load.</p>';
    log.innerHTML = '<button class="link" id="retry">Try again</button>';
    $('#retry').onclick = () => read(rule, word, value);
    return;
  }
  if (late()) return;
  const play = plays.find(x => x.word === word && x.customer === customer && x.bot === b && x.n === n);
  const who = customers[`${rule}-${customer}`];
  live.innerHTML = `<h3>${bots[b]} and ${who.name}, conversation ${n}, word for word</h3>
    <p class="${play.ok ? '' : 'wrong'}"><b>${play.ok ? 'What the shop wanted' : 'Not what the shop wanted'}:</b> ${escape(outcome(play.did))}.</p>`;
  log.innerHTML = `<ol tabindex="0" aria-label="The conversation">${conversation(play, who).map(lineHtml).join('')}</ol>`;
}

// ---- 4. What the five rules built
function finish() {
  const mine = picks.reduce((sum, word, i) => sum + score(rules[i].id, word), 0);
  const most = rules.reduce((sum, r) => sum + best(r.id), 0);
  const working = picks.filter((word, i) => works(rules[i].id, word)).length;
  const advice = mine === most ? 'Nothing wobbles.' : mine >= 170 ? 'It stands.' : mine >= 140 ? 'Don’t lean on it.' : 'Wear a helmet.';
  const row = (r, i) => {
    const winner = [0, 1, 2].find(word => score(r.id, word) === best(r.id));
    const better = works(r.id, picks[i]) ? '' : `<small>Better: ${escape(r.words[winner])} <b>${best(r.id)}/40</b></small>`;
    return `<li><span>${escape(r.words[picks[i]])}</span><b>${score(r.id, picks[i])}/40</b>${better}</li>`;
  };
  $('#intro').textContent = 'Your rulebook';
  show(
    `<div class="built">
      ${bookcase(shares(), mine / 200)}
      <div>
        <h2 tabindex="-1" id="built">Your words built this.<br>${advice}</h2>
        <p class="sum"><b>${mine} of 200</b> conversations went the way the shop wanted. The best words get ${most}.</p>
        <ol class="mine">${rules.map(row).join('')}</ol>
        <p>You found words that work for ${working === 5 ? 'every rule' : `${working} of 5 rules`}. ${escape(story.guess)}</p>
        <button class="go" id="again">Write new rules</button>
      </div>
    </div>`,
    '#built',
  );
  $('#case').innerHTML = '';
  table();
}

// ---- 5. Every result
function table() {
  const all = $('#all');
  $('#skip')?.remove();
  if (!all.hidden) return;
  const row = (r, word) => {
    const [small, big] = [0, 1].map(b => rightIn(results[r.id][word].map(customer => customer[b]).join('')));
    return `<tr class="${works(r.id, word) ? 'works' : ''}"><td>${escape(r.words[word])}</td><td>${small}/20</td><td>${big}/20</td><td><b>${small + big}/40</b></td></tr>`;
  };
  all.innerHTML = `<h2 id="all-title" tabindex="-1">All 15 wordings, 600 conversations</h2>
    <div class="scroll" tabindex="0" role="region" aria-label="Table: all wordings"><table>
      <thead><tr><th scope="col">What the rulebook said</th>${bots.map((name, b) => `<th scope="col">${name}<small>${escape(models[b])}</small></th>`).join('')}<th scope="col">Total</th></tr></thead>
      ${rules.map(r => `<tbody><tr class="wish"><th scope="rowgroup" colspan="4">${escape(r.want)}</th></tr>${[0, 1, 2].map(word => row(r, word)).join('')}</tbody>`).join('')}
    </table></div>
    <p class="small">“Works” marks the best words and any within three conversations of them, because a gap that small can be luck.</p>
    <div class="facts">${story.facts.map(([title, text]) => `<div><h3>${escape(title)}</h3><p>${escape(text)}</p></div>`).join('')}</div>`;
  all.hidden = false;
}

stage.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button?.dataset.word) answer(picks.length, Number(button.dataset.word));
  if (button?.id === 'next') picks.length < 5 ? ask(picks.length) : finish();
  if (button?.id === 'open') {
    $('#read').focus();
    $('#read').scrollIntoView();
  }
  if (button?.id === 'again') {
    picks.length = 0;
    ask(0);
  }
  // Pressing a robot brings its conversation into view. The arrow keys leave the page where it is.
  if (event.target.closest('.bots label') && event.detail) $('#read').scrollIntoView({ block: 'nearest' });
});
stage.addEventListener('change', event => {
  const i = picks.length - 1;
  if (event.target.name === 'play') read(rules[i].id, picks[i], event.target.value);
});
$('#skip').addEventListener('click', () => {
  table();
  $('#all-title').focus();
});
ask(0, null);
