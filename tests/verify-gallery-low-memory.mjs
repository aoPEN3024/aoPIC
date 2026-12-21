import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const source=await readFile(new URL('../index.html',import.meta.url),'utf8');

assert.match(source,/const GALLERY_PAGE_SIZE=20;let galleryPage=0/);
assert.match(source,/detailList\.slice\(start,end\)\.forEach/);
assert.doesNotMatch(source,/detailList\.forEach\(\(p,index\)=>/);
assert.match(source,/img\.loading='lazy';img\.decoding='async'/);
assert.match(source,/img\.src=p\.dataUrl/);
assert.doesNotMatch(source,/<img class="photo-thumb" src="\$\{p\.dataUrl\}"/);
assert.match(source,/clearGalleryImages\(\);grid\.replaceChildren\(\)/);
assert.match(source,/document\.getElementById\('galleryPrevPage'\)/);
assert.match(source,/document\.getElementById\('galleryNextPage'\)/);
assert.match(source,/function closeDetail\(\).*removeAttribute\('src'\)/);

console.log('gallery low-memory verification passed');
