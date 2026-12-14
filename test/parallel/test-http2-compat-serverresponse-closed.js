'use strict';

const common = require('../common');
if (!common.hasCrypto)
  common.skip('missing crypto');
const assert = require('node:assert');
const http2 = require('node:http2');
const { finished } = require('node:stream');

let client;
let clientRequest;
const server = http2.createServer(common.mustCall((request, response) => {
  assert.strictEqual(response.closed, false);
  assert.strictEqual(response.destroyed, false);

  response.once('close', common.mustCall(() => {
    assert.strictEqual(response.closed, true);
    process.nextTick(() => {
      finished(response, common.mustCall((err) => {
        assert.strictEqual(err?.code, 'ERR_STREAM_PREMATURE_CLOSE');
        client.close();
        server.close();
      }));
    });
  }));

  setImmediate(() => clientRequest.close(http2.constants.NGHTTP2_CANCEL));
}));

server.listen(0, common.mustCall(() => {
  client = http2.connect(`http://localhost:${server.address().port}`);
  clientRequest = client.request({ ':path': '/' });
  clientRequest.on('error', () => {});
  clientRequest.end();
}));
