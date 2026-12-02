import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const source=await readFile(new URL('../index.html',import.meta.url),'utf8');

assert.match(source,/data-mode="kouji">工事で絞る/);
assert.match(source,/id="koujiChips"/);
assert.match(source,/filterKouji==='__unassigned__'/);
assert.match(source,/photos\.filter\(p=>p\.koujiId===filterKouji\)/);
assert.match(source,/filterMode==='koushu'&&filterKoushu!=='all'/);
assert.match(source,/list=list\.filter\(p=>p\.koushu===filterKoushu\)/);
assert.match(source,/else if\(filterMode==='date'\)list=list\.filter/);
assert.match(source,/projectModeButton\.textContent=selectedProject\?`工事：\$\{selectedProject\.name\}`/);
assert.match(source,/const target=getFilteredPhotos\(\)/);
assert.match(source,/gallerySelectAll.*getFilteredPhotos\(\)/s);

console.log('project gallery filter verification passed');
