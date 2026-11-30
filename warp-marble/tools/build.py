# index.html = src/head.html + src/sim.js (without module.exports) + src/tail.html
import pathlib
r = pathlib.Path(__file__).resolve().parent.parent / 'src'
sim = (r / 'sim.js').read_text().replace("if (typeof module !== 'undefined') module.exports = buildSim;", "")
(r.parent / 'index.html').write_text((r / 'head.html').read_text() + sim + (r / 'tail.html').read_text())
print('built index.html')
