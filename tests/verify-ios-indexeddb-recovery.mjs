import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");

assert.match(html, /DB_OPEN_RETRY_DELAYS=\[0,300,1200\]/);
assert.match(html, /function isRetryableDBOpenError\(/);
assert.match(html, /safeError\.code='IDB_OPEN_FAILED'/);
assert.match(html, /写真を守るため、aoPICの削除やWebサイトデータの消去はしないでください/);
assert.match(html, /id="startupRetry"/);
assert.doesNotMatch(html, /起動エラー:\s*'\+e\.message/);

const dbCode = html.slice(html.indexOf("const DB_NAME="), html.indexOf("function dbAdd("));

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

console.log("iOS IndexedDB startup recovery: OK");
