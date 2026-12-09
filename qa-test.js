/* SpendKit QA — headless jsdom, no external resources. */
/* Hand-verified seed expectations (Wed 9 Dec 2026, IST — seeds are relative
   to today, daysAgo 8..0, so these hold on any run date in Dec 2026):
   Expenses (23 total): Dec1 420+120+40=580 | Dec2 60+199+80=339 | Dec3 350+150+40=540
   Dec4 499+90=589 | Dec5 799+180=979 | Dec6 120+200+260=580 | Dec7 75+149=224
   Dec8 310+60+130=500 | Dec9 45+30=75.
   Variable spent = 580+339+540+589+979+580+224+500+75 = 4406.
   Categories: Food 120+60+150+90+180+200+75+130+45 = 1050 (35% of 3000 guide)
   Groceries 420+350+260+310 = 1340 (34% of 4000) | Travel 40+80+40+120+60+30 = 370 (25% of 1500)
   Fun 199+149 = 348 (23% of 1500) | Bills 499 (33% of 1500) | Shopping 799 (40% of 2000)
   Health 0 | Other 0. Sum check: 1050+1340+370+348+499+799 = 4406.
   Fixed: rent 5500 paid + mobile 299 paid + internet 499 paid + music 119 unpaid
   -> fixedTotal 6417, fixedPaid 6298, unpaid 119.
   Month spent = 4406+6298 = 10704 of budget 15000 -> 71%, left 4296,
   days left incl today = 23, per-day left = round(4296/23) = 187,
   daily avg = round(4406/9) = 490. Projected variable = 490*31 = 15190;
   variable budget after fixed = 15000-6417 = 8583; gap = 15190-8583 = 6607;
   trim/day = ceil(6607/23/10)*10 = 290. Biggest day Dec 5 = 979.
   Last 7 days (Dec 3..9): 540, 589, 979, 580, 224, 500, 75 = 3487.
   Streak = 9 consecutive logged days. No-spend days so far = 0.
*/
const fs = require('fs');
const { JSDOM, VirtualConsole } = require('/home/hatch/workspace/publish/washkit/node_modules/jsdom');

const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => {
  const msg = e.detail && e.detail.stack ? e.detail.stack.split('\n')[0] : e.message;
  if (/Could not load|getContext|Not implemented|scrollIntoView/.test(msg)) return;
  errors.push('jsdomError: ' + msg);
});
vc.on('error', e => errors.push('console.error: ' + (e && e.message ? e.message : e)));

let copied = null;
const dom = new JSDOM(html, {
  url: 'https://abhiramunni.github.io/spendkit/',
  runScripts: 'dangerously',
  virtualConsole: vc,
  beforeParse(window) {
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText: async (t) => { copied = t; } }
    });
  }
});
const { window } = dom;
const { document } = window;
const $ = id => document.getElementById(id);
const txt = el => (el ? el.textContent : '');

let pass = 0, fail = 0;
const results = [];
function check(label, cond, extra) {
  if (cond) { pass++; results.push('PASS ' + label); }
  else { fail++; results.push('FAIL ' + label + (extra !== undefined ? ' :: ' + extra : '')); }
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

(async () => {
  await sleep(50);
  // --- intro + coach ---
  check('intro overlay present', !!$('intro'));
  check('intro coin shows rupee sign', txt(document.querySelector('#intro .coin')) === '₹');
  check('date pill shows Dec 2026', /Dec 2026/.test(txt($('datePill'))));
  check('intro visible at boot', !$('intro').classList.contains('hide'));
  $('introSkip').click();
  await sleep(30);
  check('intro hides on skip', $('intro').classList.contains('hide'));
  check('coach appears after intro (first visit)', $('coach').classList.contains('show'));
  check('coach step 1 title', txt($('coachTitle')) === 'Log a spend in 5 seconds');
  $('coachNext').click();
  check('coach step 2 title', txt($('coachTitle')) === 'Watch the month, not just today');
  $('coachNext').click();
  check('coach step 3 title', txt($('coachTitle')) === 'Fixed costs count too');
  check('coach final button says Start tracking', txt($('coachNext')) === 'Start tracking');
  $('coachNext').click();
  await sleep(20);
  check('coach hides after finish', !$('coach').classList.contains('show'));

  // --- hero / ledger totals (hand-verified) ---
  check('ring shows 71%', txt($('ringPct')) === '71%');
  check('month spent is ₹10,704', txt($('statSpent')) === '₹10,704', txt($('statSpent')));
  check('left is ₹4,296', txt($('statLeft')) === '₹4,296', txt($('statLeft')));
  check('per-day left is ₹187', txt($('statDay')) === '₹187', txt($('statDay')));
  check('daily average is ₹490', txt($('statAvg')) === '₹490', txt($('statAvg')));
  check('ledger line mentions ₹4,296 and 23 days', /₹4,296/.test(txt($('ledgerLine'))) && /23 days/.test(txt($('ledgerLine'))), txt($('ledgerLine')));
  check('budget input is 15000', $('budgetInput').value === '15000');

  // --- budget edit: invalid then valid, then restore ---
  $('budgetInput').value = '500';
  $('budgetSave').click();
  check('budget below 1000 rejected', /at least/.test(txt($('budgetMsg'))) && txt($('ringPct')) === '71%');
  $('budgetInput').value = '16000';
  $('budgetSave').click();
  check('budget 16000 accepted, ring 67%', txt($('ringPct')) === '67%', txt($('ringPct')));
  check('left updates to ₹5,296', txt($('statLeft')) === '₹5,296', txt($('statLeft')));
  $('budgetInput').value = '15000';
  $('budgetSave').click();
  check('budget restored to 15000, ring back to 71%', txt($('ringPct')) === '71%');

  // --- quick add: validation then real add + delete ---
  const beforeCount = document.querySelectorAll('.exp-row').length;
  check('seed ledger has 23 expense rows', beforeCount === 23, 'got ' + beforeCount);
  $('qaAmount').value = '';
  $('qaAdd').click();
  check('empty amount refused with message', /Enter an amount/.test(txt($('qaMsg'))) && document.querySelectorAll('.exp-row').length === 23);
  $('qaAmount').value = '120';
  $('qaNote').value = 'Test lunch';
  // select Groceries chip (2nd chip)
  document.querySelectorAll('#catChips .chip')[1].click();
  $('qaAdd').click();
  await sleep(20);
  check('add updates month spent to ₹10,824', txt($('statSpent')) === '₹10,824', txt($('statSpent')));
  check('added row appears in ledger', txt($('ledgerList')).includes('Test lunch'));
  check('groceries total now ₹1,460', txt($('catList')).includes('₹1,460'));
  const stored = JSON.parse(window.localStorage.getItem('spendkit-v1'));
  check('added spend persisted to localStorage', stored.expenses.some(e => e.note === 'Test lunch' && e.amt === 120 && e.cat === 'groceries'));
  // delete it via its row button
  const rows = document.querySelectorAll('.exp-row');
  let delBtn = null;
  rows.forEach(r => { if (r.textContent.includes('Test lunch')) delBtn = r.querySelector('[data-del]'); });
  check('delete button found on new row', !!delBtn);
  if (delBtn) delBtn.click();
  await sleep(20);
  check('delete restores month spent to ₹10,704', txt($('statSpent')) === '₹10,704', txt($('statSpent')));
  check('groceries back to ₹1,340', txt($('catList')).includes('₹1,340'));

  // --- quick amounts ---
  document.querySelector('[data-amt="50"]').click();
  check('quick amount ₹50 fills input', $('qaAmount').value === '50');
  $('qaAmount').value = '';

  // --- day strip + filter ---
  const stripCards = document.querySelectorAll('.day-card');
  check('day strip has 7 cards', stripCards.length === 7, 'got ' + stripCards.length);
  let dec5 = null;
  stripCards.forEach(c => { if (c.textContent.includes('₹979')) dec5 = c; });
  check('biggest day card shows ₹979', !!dec5);
  if (dec5) dec5.click();
  await sleep(20);
  check('filter bar shows for Dec 5', $('filterBar').classList.contains('show') && /₹979/.test(txt($('filterText'))));
  check('filtered ledger has 2 rows', document.querySelectorAll('.exp-row').length === 2, 'got ' + document.querySelectorAll('.exp-row').length);
  check('filtered ledger shows T-shirt', txt($('ledgerList')).includes('T-shirt'));
  $('filterClear').click();
  await sleep(20);
  check('clear filter restores 23 rows', document.querySelectorAll('.exp-row').length === 23);

  // --- category bars (hand-verified) ---
  const catTxt = txt($('catList'));
  check('Food ₹1,050 at 35%', catTxt.includes('₹1,050') && catTxt.includes('35% of guide'));
  check('Groceries ₹1,340 at 34%', catTxt.includes('₹1,340') && catTxt.includes('34% of guide'));
  check('Travel ₹370 at 25%', catTxt.includes('₹370') && catTxt.includes('25% of guide'));
  check('Fun ₹348 at 23%', catTxt.includes('₹348') && catTxt.includes('23% of guide'));
  check('Bills ₹499 at 33%', catTxt.includes('₹499') && catTxt.includes('33% of guide'));
  check('Shopping ₹799 at 40%', catTxt.includes('₹799') && catTxt.includes('40% of guide'));
  check('Health ₹0 present', /Health/.test(catTxt) && catTxt.includes('₹0'));

  // --- calendar ---
  const calDays = document.querySelectorAll('.cal-day[data-day]');
  check('calendar has 31 day buttons', calDays.length === 31, 'got ' + calDays.length);
  let h4 = null, todayBtn = null;
  calDays.forEach(d => { if (d.classList.contains('h4')) h4 = d; if (d.classList.contains('today')) todayBtn = d; });
  check('biggest day (Dec 5) is darkest heat class', !!h4 && h4.textContent.includes('5'));
  check('today is marked', !!todayBtn);
  check('future days are dashed', document.querySelectorAll('.cal-day.future').length === 31 - new Date().getDate());
  // click a calendar day to filter
  if (h4) h4.click();
  await sleep(20);
  check('calendar click filters ledger to 2 rows', document.querySelectorAll('.exp-row').length === 2);
  $('filterClear').click();

  // --- insights (hand-verified) ---
  check('insight top category Groceries ₹1,340', txt($('insTopCat')) === 'Groceries · ₹1,340', txt($('insTopCat')));
  check('insight biggest day ₹979', txt($('insBigDay')) === '₹979', txt($('insBigDay')));
  check('insight streak 9 days', txt($('insStreak')) === '9 days', txt($('insStreak')));
  check('insight no-spend days 0', txt($('insNoSpend')) === '0', txt($('insNoSpend')));
  const insTxt = txt($('insightLines'));
  check('insight projects ₹15,190', insTxt.includes('₹15,190'), insTxt.slice(0, 200));
  check('insight gap ₹6,607', insTxt.includes('₹6,607'));
  check('insight trim ₹290 a day', insTxt.includes('₹290'));
  check('insight mentions unpaid music app', insTxt.includes('Music app'));

  // --- fixed costs ---
  const fixedRows = document.querySelectorAll('.fixed-row');
  check('4 fixed cost rows', fixedRows.length === 4);
  check('fixed total line: ₹6,417 total, ₹6,298 paid, ₹119 to pay',
    txt($('fixedTotalLine')).includes('₹6,417') && txt($('fixedTotalLine')).includes('₹6,298') && txt($('fixedTotalLine')).includes('₹119'),
    txt($('fixedTotalLine')));
  const toggles = document.querySelectorAll('.toggle');
  check('music toggle starts off (unpaid)', !toggles[3].classList.contains('on'));
  toggles[3].click(); // pay music
  await sleep(20);
  check('paying music raises month spent to ₹10,823', txt($('statSpent')) === '₹10,823', txt($('statSpent')));
  toggles[3].click(); // unpay again
  await sleep(20);
  check('unpaying music restores ₹10,704', txt($('statSpent')) === '₹10,704');

  // --- guides + images ---
  check('6 guides rendered', document.querySelectorAll('.guide').length === 6);
  check('guide 1 is 50/30/20 rule', txt($('guides')).includes('50 / 30 / 20'));
  check('hero image referenced', document.querySelector('.hero img').getAttribute('src') === 'spendkit-hero.webp');
  check('flat-lay image referenced', document.querySelector('.flatlay img').getAttribute('src') === 'spendkit-flatlay.webp');
  check('footer inflation note present', txt(document.querySelector('.foot')).includes('10%'));

  // --- copy summary ---
  $('copyBtn').click();
  await sleep(50);
  check('copy summary captured', copied !== null && copied.includes('₹10,704') && copied.includes('Groceries: ₹1,340') && copied.includes('9 days') , copied ? copied.slice(0, 120) : 'null');

  // --- no stray undefined, no uncaught errors ---
  check('no "undefined" in page text', !document.body.textContent.includes('undefined'));
  check('zero uncaught JS errors', errors.length === 0, errors.join(' | '));

  // --- remove samples (last: wipes state) ---
  $('sampleBtn').click();
  await sleep(20);
  check('remove samples empties ledger', document.querySelectorAll('.exp-row').length === 0);
  check('remove samples shows empty state', txt($('ledgerList')).includes('Nothing here yet'));
  check('month spent is ₹0 after samples removed', txt($('statSpent')) === '₹0', txt($('statSpent')));
  check('fixed list empty after samples removed', document.querySelectorAll('.fixed-row').length === 0);

  // --- erase-all two-tap (restores fresh seed) ---
  $('eraseBtn').click();
  check('erase arms on first tap', txt($('eraseBtn')).includes('Tap again'));
  $('eraseBtn').click();
  await sleep(20);
  check('erase restores fresh sample month', txt($('statSpent')) === '₹10,704', txt($('statSpent')));
  check('erase restores 23 rows', document.querySelectorAll('.exp-row').length === 23);

  console.log(results.join('\n'));
  console.log(`\nQA: ${pass} passed, ${fail} failed, ${pass + fail} total`);
  process.exit(fail === 0 && errors.length === 0 ? 0 : 1);
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });
