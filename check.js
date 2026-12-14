// Data check: node check.js
const fs = require('fs'), vm = require('vm');
const files = [...fs.readFileSync('index.html', 'utf8').matchAll(/src="([\w-]+\.js)\?/g)].map(m => m[1]).filter(f => f !== 'app.js');
const out = vm.runInNewContext(files.map(f => fs.readFileSync(f, 'utf8')).join('\n') + ';({ITEM_GROUPS,TYPES,ACTIVITIES,DIAGRAMS,drawDiagram})', {});
const { ITEM_GROUPS, TYPES, ACTIVITIES, DIAGRAMS, drawDiagram } = out;
const items = new Set(Object.values(ITEM_GROUPS).flat()), bad = [], ids = new Set(), names = new Set(), count = {};
for (const x of ACTIVITIES) {
  if (ids.has(x.id) || names.has(x.name)) bad.push('duplicate ' + x.id);
  ids.add(x.id); names.add(x.name);
  count[x.type] = (count[x.type] || 0) + 1;
  if (!TYPES[x.type]) bad.push(x.id + ': type');
  for (const i of x.items) if (!items.has(i.item)) bad.push(`${x.id}: unknown item ${i.item}`);
  const ok = x.age[0] >= 6 && x.age[1] <= 14 && x.age[0] <= x.age[1] && [1, 2, 3].includes(x.level) && [1, 2, 3].includes(x.mess)
    && x.time > 0 && x.players[0] <= x.players[1] && x.steps.length >= 3 && x.easier && x.harder && typeof x.adult === 'boolean';
  if (!ok) bad.push(x.id + ': fields');
}
for (const id of Object.keys(DIAGRAMS)) {
  if (!ACTIVITIES.some(x => x.id === id)) bad.push('diagram for unknown activity ' + id);
  try { if (/NaN|undefined/.test(drawDiagram(id))) bad.push(id + ': diagram has a bad number'); }
  catch (e) { bad.push(id + ': ' + e.message); }
}
console.log('picture guides:', Object.keys(DIAGRAMS).length);
for (const t of ['craft', 'build', 'science']) console.log(t, 'without a guide:', ACTIVITIES.filter(x => x.type === t && !DIAGRAMS[x.id]).map(x => x.id));
const unused = [...items].filter(i => !ACTIVITIES.some(x => x.items.some(y => y.item === i)));
console.log(ACTIVITIES.length, 'activities', count, '\nunused items:', unused, '\nproblems:', bad);
process.exit(bad.length ? 1 : 0);
