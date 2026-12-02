import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const start=source.indexOf('function getFilteredPhotos(){');
const end=source.indexOf('function chip(',start);
assert.ok(start>=0&&end>start,'getFilteredPhotos must exist');

const photos=[
  {id:1,koujiId:'p1',koushu:'塗装',date:'2026-12-01T01:00:00Z'},
  {id:2,koujiId:'p1',koushu:'足場',date:'2026-12-02T01:00:00Z'},
  {id:3,koujiId:'p2',koushu:'塗装',date:'2026-12-02T02:00:00Z'},
  {id:4,koujiId:'',koushu:'塗装',date:'2026-12-03T01:00:00Z'},
];
const context={
  photos,
  filterKouji:'p1',
  filterMode:'koushu',
  filterKoushu:'塗装',
  dateFrom:'',
  dateTo:'',
  syncFilter:'all',
  findKouji:id=>id==='p1'||id==='p2'?{id}:null,
  pendingSyncState:()=>false,
  photoSyncState:()=>null,
};
vm.runInNewContext(`${source.slice(start,end)};globalThis.getFilteredPhotosForTest=getFilteredPhotos`,context);

assert.deepEqual(context.getFilteredPhotosForTest().map(p=>p.id),[1]);

context.filterMode='date';context.dateFrom='2026-12-02';context.dateTo='2026-12-02';
assert.deepEqual(context.getFilteredPhotosForTest().map(p=>p.id),[2]);

context.filterKouji='all';context.filterMode='koushu';context.filterKoushu='塗装';
assert.deepEqual(context.getFilteredPhotosForTest().map(p=>p.id),[1,3,4]);

context.filterKouji='__unassigned__';
assert.deepEqual(context.getFilteredPhotosForTest().map(p=>p.id),[4]);

console.log('project secondary filters verification passed');
