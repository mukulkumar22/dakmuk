// The schedule's sky never holds still. Day one drifts from early afternoon at the Haldi through a
// golden evening at the Tilak, and the sun sets in the open stretch before the Sangeet's night. Dawn
// breaks on the way to day two, which runs from a blue morning through bright sun to a red sunset and the fire-lit Pheras.
// Runs instead of paintSkies() in site.js, for the days marked data-drift.
(function () {
  const days = document.querySelectorAll('.flow-day[data-drift]');
  if (!days.length) return;

  const DAWN = '#f3e6d0'; // where day one's sky ends and day two's begins, so there is no seam

  // Each sky is a list of [colour, where in px]. at(i, f) is a point f of the way down event i;
  // gap(i, f) is a point in the open stretch before event i; end(f) is the stretch after the last one.
  const skies = {
    one: function (at, gap, end) { return [
      ['#fbf0c4', 80],
      ['#faeab0', at(0, .2)], ['#f9e29d', at(0, .6)], ['#f7d990', at(0, 1)],            // afternoon
      ['#f6ce8a', at(1, .35)], ['#f4c088', at(1, .7)], ['#f0af82', at(1, 1)],           // golden hour
      ['#e6937a', gap(2, .18)], ['#d0757a', gap(2, .36)], ['#a65a7c', gap(2, .54)],     // sunset
      ['#744678', gap(2, .71)], ['#483364', gap(2, .86)], ['#2c2145', gap(2, 1)],       // dusk
      ['#221932', at(2, .35)], ['#221932', at(2, 1)],                                   // night
      ['#35284f', end(.08)], ['#5f4672', end(.19)], ['#9a6a88', end(.31)],              // first light
      ['#d2938c', end(.44)], ['#f0b48c', end(.57)], ['#f8d3a0', end(.7)],               // sunrise, behind the skyline
      ['#f3dcbb', end(.84)], [DAWN, end(1)]                                             // the river, running into day two
    ]; },
    two: function (at, gap, end) { return [
      [DAWN, 0], ['#eef0e8', 90],
      ['#d3e6ec', at(0, .2)], ['#d6e8ea', at(0, .6)], ['#eaeedd', at(0, 1)],            // 10 AM: clear blue morning
      ['#fbeebb', at(1, .25)], ['#fce39a', at(1, .6)], ['#fad681', at(1, 1)],           // afternoon: high, bright sun
      ['#f8c56c', at(2, .3)], ['#f4ac62', at(2, .7)], ['#ee9661', at(2, 1)],            // 5 PM: low golden sun
      ['#e5836a', gap(3, .2)], ['#d0615a', gap(3, .4)], ['#ab4450', gap(3, .6)],        // red sunset
      ['#833144', gap(3, .8)], ['#64233a', gap(3, 1)],                                  // sindoor dusk
      ['#5b1f33', at(3, .35)], ['#5b1f33', at(3, 1)],
      ['#74303f', end(.18)], ['#9d4f50', end(.38)], ['#c97f6c', end(.57)],              // the fire's glow fades home
      ['#e5b196', end(.74)], ['#f1d6bd', end(.88)]
    ]; }
  };

  function paint() {
    days.forEach(function (day) {
      const h = day.offsetHeight;
      if (!h) return;
      const beats = [].slice.call(day.querySelectorAll('.beat'));
      const at = function (i, f) { return beats[i].offsetTop + beats[i].offsetHeight * f; };
      const gap = function (i, f) { const a = at(i - 1, 1), b = beats[i].offsetTop + 70; return a + (b - a) * f; };
      const last = at(beats.length - 1, 1) + 20;
      const end = function (f) { return last + (h - last) * f; };
      const sky = skies[day.dataset.drift](at, gap, end);
      const stops = day.dataset.drift === 'one' ? [['transparent', 0]].concat(sky) : sky.concat([['transparent', h]]);
      day.style.background = 'linear-gradient(180deg, ' + stops.map(function (s) { return s[0] + ' ' + Math.round(s[1]) + 'px'; }).join(', ') + ')';
    });
  }
  paint();
  addEventListener('resize', paint);
  if (document.fonts) document.fonts.ready.then(paint);
})();
