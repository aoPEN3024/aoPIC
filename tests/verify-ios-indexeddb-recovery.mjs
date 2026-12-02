import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");

assert.match(html, /DB_OPEN_RETRY_DELAYS=\[0,300,1200\]/);
assert.match(html, /function isRetryableDBError\(/);
assert.match(html, /safeError\.code='IDB_OPEN_FAILED'/);
assert.match(html, /openCursor\(\)/);
assert.doesNotMatch(html, /objectStore\(STORE\)\.getAll\(\)/);
assert.match(html, /safeError\.code='IDB_READ_FAILED'/);
assert.match(html, /保存済み写真を読み込めませんでした/);
assert.match(html, /写真を守るため、aoPICの削除やWebサイトデータの消去はしないでください/);
assert.match(html, /id="startupRetry"/);
assert.doesNotMatch(html, /起動エラー:\s*'\+e\.message/);

const dbCode = html.slice(html.indexOf("const DB_NAME="), html.indexOf("const UUID_RE="));

async function exerciseOpenDB(failuresBeforeSuccess) {
  let attempts = 0;
  const database = { close() {} };
  const context = {
    setTimeout: callback => callback(),
    indexedDB: {
      open() {
        attempts += 1;
        const request = {};
        queueMicrotask(() => {
          if (attempts <= failuresBeforeSuccess) {
            request.error = Object.assign(
              new Error("An internal error was encountered in the Indexed Database server"),
              { name: "UnknownError" },
            );
            request.onerror();
          } else {
            request.result = database;
            request.onsuccess({ target: request });
          }
        });
        return request;
      },
    },
  };
  vm.runInNewContext(`${dbCode};globalThis.testOpenDB=openDB`, context);
  const opened = await context.testOpenDB();
  return { attempts, opened };
}

const recovered = await exerciseOpenDB(1);
assert.equal(recovered.attempts, 2);
assert.equal(typeof recovered.opened.close, "function");

await assert.rejects(
  () => exerciseOpenDB(3),
  error => error.code === "IDB_OPEN_FAILED" && error.message === "写真の保存領域を開けませんでした",
);

const cursorValues = [{ id: 1 }, { id: 2 }, { id: 3 }];
const cursorContext = { setTimeout: callback => callback(), indexedDB: { open() {} } };
vm.runInNewContext(
  `${dbCode};globalThis.testDbGetAll=dbGetAll;globalThis.setTestDb=value=>{db=value}`,
  cursorContext,
);
cursorContext.setTestDb({
  transaction() {
    return {
      objectStore() {
        return {
          openCursor() {
            const request = {};
            let index = 0;
            const advance = () => queueMicrotask(() => {
              request.result = index < cursorValues.length
                ? { value: cursorValues[index++], continue: advance }
                : null;
              request.onsuccess();
            });
            advance();
            return request;
          },
        };
      },
    };
  },
});
assert.deepEqual(
  JSON.parse(JSON.stringify(await cursorContext.testDbGetAll())),
  cursorValues,
);

console.log("iOS IndexedDB startup recovery: OK");
