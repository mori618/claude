// headless physics test: node tools/simtest.js <course> <balls> <seconds>
const C = require('cannon-es'); const build = require('../src/sim.js');
const [course = 'star', n = 3, sec = 40] = process.argv.slice(2);
const S = build(C, +n, course);
for (let t = 0; t < sec * 60; t++) { S.step(1 / 60); S.events.length = 0; }
console.log(course, 'laps', S.laps, 'resets', S.resets);
