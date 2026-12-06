const assert = require('assert')
const sinon = require('sinon')
const Http = require('presidium/Http')
const net = require('net')
const fs = require('fs')
const http = require('http')
const https = require('https')
const zlib = require('zlib')
const crypto = require('crypto')
const sleep = require('./_internal/sleep')
const encodeWebSocketFrame = require('./_internal/encodeWebSocketFrame')
const deflateRawWithFlush = require('./_internal/deflateRawWithFlush')
const WebSocket = require('.')

describe('WebSocket.Server, WebSocket', () => {
  it('WebSocket.Server handles HTTP with 200 OK by default', async () => {
    let didRequest = false

    const server = new WebSocket.Server()
    assert.equal(server._websocketHandler, null)
    assert.equal(server._httpHandler.name, 'defaultHttpHandler')
    server.listen(7357)
    server.on('request', () => {
      didRequest = true
    })

    const http = new Http('http://localhost:7357')
    const response = await http.get('/')

    assert(didRequest)
    assert.equal(response.status, 200)
    assert.equal(await response.text(), 'OK')
    server.close()

    // coverage
    const testHandler = () => {}
    const server2 = new WebSocket.Server(undefined, {
      httpHandler: testHandler
    })
    assert.equal(server2._websocketHandler, null)
    assert.equal(server2._httpHandler, testHandler)

    const server3 = new WebSocket.Server(undefined, {})
    assert.equal(server3._websocketHandler, null)
    assert.equal(server3._httpHandler.name, 'defaultHttpHandler')

    const server4 = new WebSocket.Server(null)
    assert.equal(server4._websocketHandler, null)
    assert.equal(server4._httpHandler.name, 'defaultHttpHandler')

    function x() {}
    const server5 = new WebSocket.Server(x, null)
    assert.equal(server5._websocketHandler, x)
    assert.equal(server5._httpHandler.name, 'defaultHttpHandler')

    await sleep(100)
  }).timeout(10000)

  it('WebSocket.SecureServer handles HTTPS with 200 OK by default', async () => {
    let didRequest = false

    const server = new WebSocket.SecureServer({
      cert: fs.readFileSync('./test/localhost.crt'),
      key: fs.readFileSync('./test/localhost.key')
    })
    assert.equal(server._websocketHandler, null)
    assert.equal(server._httpHandler.name, 'defaultHttpHandler')

    let resolve0
    const promise0 = new Promise(_resolve => {
      resolve0 = _resolve
    })
    server.listen(7357, () => {
      resolve0()
    })
    await promise0

    server.on('request', () => {
      didRequest = true
    })

    let resolve1
    const promise1 = new Promise(_resolve => {
      resolve1 = _resolve
    })

    const request = https.request({
      hostname: 'localhost',
      protocol: 'https:',
      port: 7357,
      path: '/',
      method: 'GET',
      rejectUnauthorized: false
    }, resolve1)
    request.end()

    const response = await promise1

    let resolve2
    const promise2 = new Promise(_resolve => {
      resolve2 = _resolve
    })

    const chunks = []
    response.on('data', chunk => {
      chunks.push(chunk)
    })
    response.on('end', () => {
      resolve2(chunks.map(chunk => chunk.toString('utf8')).join(''))
    })

    const responseBodyText = await promise2

    assert.equal(response.statusCode, 200)
    assert.equal(responseBodyText, 'OK')
    assert(didRequest)

    server.close()

    // coverage
    const testHandler = () => {}
    const server2 = new WebSocket.SecureServer(undefined, {
      httpHandler: testHandler,
      cert: fs.readFileSync('./test/localhost.crt'),
      key: fs.readFileSync('./test/localhost.key')
    })
    assert.equal(server2._websocketHandler, null)
    assert.equal(server2._httpHandler, testHandler)

    const server3 = new WebSocket.Server(undefined, {
      cert: fs.readFileSync('./test/localhost.crt'),
      key: fs.readFileSync('./test/localhost.key')
    })
    assert.equal(server3._websocketHandler, null)
    assert.equal(server3._httpHandler.name, 'defaultHttpHandler')

    await sleep(100)
  }).timeout(10000)

  it('WebSocket.SecureServer with encrypted private key handles HTTPS with 200 OK by default', async () => {
    let didRequest = false

    const server = new WebSocket.SecureServer({
      cert: fs.readFileSync('./test/localhost-encrypted.crt'),
      key: fs.readFileSync('./test/localhost-encrypted.key'),
      passphrase: 'passphrase'
    })
    assert.equal(server._websocketHandler, null)
    assert.equal(server._httpHandler.name, 'defaultHttpHandler')

    let resolve0
    const promise0 = new Promise(_resolve => {
      resolve0 = _resolve
    })
    server.listen(7357, () => {
      resolve0()
    })
    await promise0

    server.on('request', () => {
      didRequest = true
    })

    let resolve1
    const promise1 = new Promise(_resolve => {
      resolve1 = _resolve
    })

    const request = https.request({
      hostname: 'localhost',
      protocol: 'https:',
      port: 7357,
      path: '/',
      method: 'GET',
      rejectUnauthorized: false
    }, resolve1)
    request.end()

    const response = await promise1

    let resolve2
    const promise2 = new Promise(_resolve => {
      resolve2 = _resolve
    })

    const chunks = []
    response.on('data', chunk => {
      chunks.push(chunk)
    })
    response.on('end', () => {
      resolve2(chunks.map(chunk => chunk.toString('utf8')).join(''))
    })

    const responseBodyText = await promise2

    assert.equal(response.statusCode, 200)
    assert.equal(responseBodyText, 'OK')
    assert(didRequest)

    server.close()

    // coverage
    const testHandler = () => {}
    const server2 = new WebSocket.SecureServer(undefined, {
      httpHandler: testHandler,
      cert: fs.readFileSync('./test/localhost-encrypted.crt'),
      key: fs.readFileSync('./test/localhost-encrypted.key'),
      passphrase: 'passphrase'
    })
    assert.equal(server2._websocketHandler, null)
    assert.equal(server2._httpHandler, testHandler)

    const server3 = new WebSocket.Server(undefined, {
      cert: fs.readFileSync('./test/localhost-encrypted.crt'),
      key: fs.readFileSync('./test/localhost-encrypted.key'),
      passphrase: 'passphrase'
    })
    assert.equal(server3._websocketHandler, null)
    assert.equal(server3._httpHandler.name, 'defaultHttpHandler')

    await sleep(100)
  }).timeout(10000)

  it('WebSocket.Server handles HTTP with an optional httpHandler', async () => {
    let didRequest = false

    const server = new WebSocket.Server({
      httpHandler(request, response) {
        response.writeHead(426, {
          'Content-Type': 'text/plain',
        })
        response.end('Upgrade Required')
      }
    })
    server.listen(7357)

    const http = new Http('http://localhost:7357')
    const response = await http.get('/')

    assert.equal(response.status, 426)
    assert.equal(await response.text(), 'Upgrade Required')
    server.close()

    await sleep(100)
  })

  it('WebSocket.Server handles WSS with secure, key, and cert options', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    const server = new WebSocket.Server({
      secure: true,
      cert: fs.readFileSync('./test/localhost.crt'),
      key: fs.readFileSync('./test/localhost.key')
    })

    server.listen(7357)

    const messages = []

    server.on('connection', (websocket, request, head) => {
      assert.equal(typeof request, 'object')
      assert(Buffer.isBuffer(head))
      websocket.on('message', message => {
        messages.push(message.toString('utf8'))
        websocket.send('pong')
      })

      websocket.on('close', () => {
        server.close()
      })
    })

    const websocket = new WebSocket('wss://127.0.0.1:7357', {
      rejectUnauthorized: false
    })

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('open', () => {
      websocket.send('ping')
    })

    server.on('close', () => {
      resolve()
    })

    await promise
    assert.strictEqual(messages.length, 2)
    assert.strictEqual(messages[0].toString('utf8'), 'ping')
    assert.strictEqual(messages[1].toString('utf8'), 'pong')

    await sleep(100)
  })

  it('WebSocket.SecureServer handles WSS with key, and cert options', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    const server = new WebSocket.SecureServer({
      cert: fs.readFileSync('./test/localhost.crt'),
      key: fs.readFileSync('./test/localhost.key')
    })

    server.listen(7357)

    const messages = []

    server.on('connection', websocket => {
      websocket.on('message', message => {
        messages.push(message.toString('utf8'))
        websocket.send('pong')
      })

      websocket.on('close', () => {
        server.close()
      })
    })

    const websocket = new WebSocket('wss://127.0.0.1:7357', {
      rejectUnauthorized: false
    })

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('open', () => {
      websocket.send('ping')
    })

    server.on('close', () => {
      resolve()
    })

    await promise
    assert.strictEqual(messages.length, 2)
    assert.strictEqual(messages[0].toString('utf8'), 'ping')
    assert.strictEqual(messages[1].toString('utf8'), 'pong')

    // coverage
    const testHandler = () => {}

    const server2 = new WebSocket.SecureServer(testHandler, {
      cert: fs.readFileSync('./test/localhost.crt'),
      key: fs.readFileSync('./test/localhost.key')
    })
    assert.equal(server2._websocketHandler, testHandler)
    assert.equal(server2._httpHandler.name, 'defaultHttpHandler')

    const server3 = new WebSocket.SecureServer({
      websocketHandler: testHandler,
      cert: fs.readFileSync('./test/localhost.crt'),
      key: fs.readFileSync('./test/localhost.key')
    })
    assert.equal(server3._websocketHandler, testHandler)
    assert.equal(server3._httpHandler.name, 'defaultHttpHandler')

    await sleep(100)
  })

  it('WebSocket.Server bad options', async () => {
    assert.throws(
      () => new WebSocket.Server(1),
      new TypeError('bad options')
    )
  })

  it('WebSocket.SecureServer bad options', async () => {
    assert.throws(
      () => new WebSocket.SecureServer(),
      new TypeError('invalid key and cert options')
    )

    assert.throws(
      () => new WebSocket.SecureServer({}),
      new TypeError('invalid key and cert options')
    )

    assert.throws(
      () => new WebSocket.SecureServer({ key: '' }),
      new TypeError('invalid key and cert options')
    )
  })

  it('Bad WebSocket server', async () => {
    const server = http.createServer()

    server.on('upgrade', (request, socket, head) => {
      socket.end('HTTP/1.1 400 Bad Request\r\n\r\n')
    })
    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    websocket.on('error', error => {
      assert.strictEqual(websocket.readyState, 3)
      resolve()
    })

    await promise
    server.close()

    await sleep(100)
  }).timeout(10000)

  it('Bad WebSocket', async () => {
    const server = new WebSocket.Server()
    server.listen(7357)

    const socket = net.createConnection(7357, 'localhost', async () => {
      const headers = [
        `GET / HTTP/1.1`,
        `Host: localhost:7357`,
        'Upgrade: websocket',
        'Connection: Upgrade',
        // `Sec-WebSocket-Key: ${key}`, // no key
        'Sec-WebSocket-Version: 13'
      ]
      socket.write(headers.join('\r\n') + '\r\n\r\n')
    })

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    const chunks = []
    socket.on('data', chunk => {
      chunks.push(chunk)
    })
    socket.on('end', resolve)

    await promise
    assert.equal(Buffer.concat(chunks).toString('utf8'), 'HTTP/1.1 400 Bad Request\r\n\r\n')

    server.close()
    await sleep(100)
  })

  it('WebSocket port 80 with autoConnect false', async () => {
    const websocket = new WebSocket('ws://localhost/', { autoConnect: false })
    assert.equal(websocket.url.port, '80')
    assert.strictEqual(websocket.readyState, 3) // not yet connecting
  })

  it('WebSocket port 443 with autoConnect false', async () => {
    const websocket = new WebSocket('wss://localhost/', { autoConnect: false })
    assert.equal(websocket.url.port, '443')
    assert.strictEqual(websocket.readyState, 3) // not yet connecting
  })

  it('WebSocket send extra data with handshake', async () => {
    let resolve0
    const promise0 = new Promise(_resolve => {
      resolve0 = _resolve
    })

    const server = new WebSocket.Server()
    server.on('connection', (socket, request, head) => {
      assert.equal(head.toString('utf8'), extradata)
      resolve0()
    })
    server.listen(7357)
    const websocket = new WebSocket('wss://localhost:7357/', { autoConnect: false })

    let resolve1
    const promise1 = new Promise(_resolve => {
      resolve1 = _resolve
    })

    websocket._socket = net.connect({
      port: 7357,
      host: 'localhost',
    }, resolve1)

    await promise1

    const key = crypto.randomBytes(16).toString('base64')
    const extradata = 'extradata'

    websocket._socket.write(
      `GET / HTTP/1.1\r\nHost: localhost:7357\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Extensions: permessage-deflate; client_max_window_bits\r\n\r\n${extradata}`
    )

    websocket.readyState = 0
    websocket._handleDataFrames()

    await promise0
    server.close()

    await sleep(100)
  })

  it('WebSocket destroyed before handshake', async () => {
    const websocket = new WebSocket('ws://localhost/')
    assert.strictEqual(websocket.readyState, 0)
    websocket.destroy()
    assert.strictEqual(websocket.readyState, 3)
  }).timeout(1000)

  async function waitFor(eventname, websocket) {
    let resolve
    const promise = new Promise(_resolve => (resolve = _resolve))
    websocket.on(eventname, resolve)
    await promise
    websocket.off(eventname, resolve)
  }

  it('WebSocket reconnects', async () => {
    const server = new WebSocket.Server()
    server.listen(1337)

    const websocket = new WebSocket('ws://localhost:1337/')

    let reconnects = 0
    let socket = websocket._socket
    while (reconnects < 5) {
      websocket.connect()
      assert.notEqual(websocket._socket, socket)

      await waitFor('open', websocket)

      socket = websocket._socket
      reconnects += 1
    }

    server.close()
  }).timeout(5000)

  it('Server closes WebSocket immediately (websocket handler in constructor)', async () => {
    const server = new WebSocket.Server((websocket, request, head) => {
      websocket.close()
    })
    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357/')
    assert.strictEqual(websocket.readyState, 0) // CONNECTING

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })
    websocket.on('close', () => {
      server.close()
      resolve()
    })

    let didOpen = false
    websocket.on('open', () => {
      didOpen = true
    })
    await promise
    assert.strictEqual(websocket.readyState, 3)
    assert(didOpen)
  }).timeout(10000)

  it('Server closes WebSocket immediately (websocket handler in connection event)', async () => {
    const server = new WebSocket.Server()

    server.on('connection', (websocket, request, head) => {
      websocket.close()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357/')
    assert.strictEqual(websocket.readyState, 0) // CONNECTING

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })
    websocket.on('close', () => {
      server.close()
      resolve()
    })

    let didOpen = false
    websocket.on('open', () => {
      didOpen = true
    })
    await promise
    assert.strictEqual(websocket.readyState, 3)
    assert(didOpen)
  }).timeout(10000)

  it('WebSocket.Server sends messages to client', async () => {
    const server = new WebSocket.Server()

    server.on('connection', websocket => {
      websocket.on('open', () => {
        websocket.send('test1')
        websocket.send('test2')
        websocket.send('test3')
      })
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357/')
    const messages = []
    websocket.on('message', message => {
      messages.push(message.toString())
      if (messages.length === 3) {
        server.close()
      }
    })

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    server.on('close', resolve)

    await promise
    assert.equal(messages.length, 3)
  })

  it('WebSocket.Server and WebSocket text exchange', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []

    const server = new WebSocket.Server(websocket => {
      assert.strictEqual(websocket.readyState, 0) // CONNECTING
      websocket.on('open', () => {
        assert.strictEqual(websocket.readyState, 1) // OPEN
      })
      websocket.on('message', message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)
        websocket.send('pong')
      })

      websocket.on('close', () => {
        assert.strictEqual(websocket.readyState, 3)
        server.close()
      })
    })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')
    assert.strictEqual(websocket.readyState, 0)

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
      assert.strictEqual(websocket.readyState, 2)
    })

    websocket.on('open', () => {
      assert.strictEqual(websocket.readyState, 1)
      websocket.send('ping')
    })

    let resolve2
    const promise2 = new Promise(_resolve => {
      resolve2 = _resolve
    })

    websocket.on('close', () => {
      assert.strictEqual(websocket.readyState, 3)
      resolve2()
    })

    await promise
    await promise2
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 2)
    assert(Buffer.isBuffer(messages[0]))
    assert(Buffer.isBuffer(messages[1]))
    assert.equal(messages[0].toString('utf8'), 'ping')
    assert.equal(messages[1].toString('utf8'), 'pong')
    assert.equal(server.connections.length, 0)
    server.close()

    await sleep(100)
  }).timeout(10000)

  it('WebSocket.Server and WebSocket text exchange with supportPerMessageDeflate', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []

    const server = new WebSocket.Server(websocket => {
      assert.strictEqual(websocket._perMessageDeflate, true)
      assert.strictEqual(websocket.readyState, 0) // CONNECTING
      websocket.on('open', () => {
        assert.strictEqual(websocket.readyState, 1) // OPEN
      })
      websocket.on('message', message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)
        websocket.send('pong')
      })

      websocket.on('close', () => {
        assert.strictEqual(websocket.readyState, 3)
        server.close()
      })
    }, { supportPerMessageDeflate: true })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')
    assert.strictEqual(websocket.readyState, 0)

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
      assert.strictEqual(websocket.readyState, 2)
    })

    websocket.on('open', () => {
      assert.strictEqual(websocket._perMessageDeflate, true)
      assert.strictEqual(websocket.readyState, 1)
      websocket.send('ping')
    })

    let resolve2
    const promise2 = new Promise(_resolve => {
      resolve2 = _resolve
    })

    websocket.on('close', () => {
      assert.strictEqual(websocket.readyState, 3)
      resolve2()
    })

    await promise
    await promise2
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 2)
    assert(Buffer.isBuffer(messages[0]))
    assert(Buffer.isBuffer(messages[1]))
    assert.equal(messages[0].toString('utf8'), 'ping')
    assert.equal(messages[1].toString('utf8'), 'pong')
    assert.equal(server.connections.length, 0)
    server.close()

    await sleep(100)
  }).timeout(10000)

  it('WebSocket.Server and WebSocket text exchange with client compression extensions turned off via offerPerMessageDeflate', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []

    const server = new WebSocket.Server(websocket => {
      assert.equal(websocket._perMessageDeflate, null)
      assert.strictEqual(websocket.readyState, 0) // CONNECTING
      websocket.on('open', () => {
        assert.strictEqual(websocket.readyState, 1) // OPEN
      })
      websocket.on('message', message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)
        websocket.send('pong')
      })

      websocket.on('close', () => {
        assert.strictEqual(websocket.readyState, 3)
        server.close()
      })
    }, { supportPerMessageDeflate: true })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357', {
      offerPerMessageDeflate: false
    })
    assert.strictEqual(websocket.readyState, 0)

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
      assert.strictEqual(websocket.readyState, 2)
    })

    websocket.on('open', () => {
      assert.equal(websocket._perMessageDeflate, null)
      assert.strictEqual(websocket.readyState, 1)
      websocket.send('ping')
    })

    let resolve2
    const promise2 = new Promise(_resolve => {
      resolve2 = _resolve
    })

    websocket.on('close', () => {
      assert.strictEqual(websocket.readyState, 3)
      resolve2()
    })

    await promise
    await promise2
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 2)
    assert(Buffer.isBuffer(messages[0]))
    assert(Buffer.isBuffer(messages[1]))
    assert.equal(messages[0].toString('utf8'), 'ping')
    assert.equal(messages[1].toString('utf8'), 'pong')
    assert.equal(server.connections.length, 0)
    server.close()

    await sleep(100)
  }).timeout(10000)

  it('WebSocket.Server and WebSocket buffer exchange', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []

    const server = new WebSocket.Server(websocket => {
      websocket.on('message', message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)
        websocket.send(Buffer.from('pong'))
      })

      websocket.on('close', () => {
        server.close()
      })
    })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('open', () => {
      websocket.send(Buffer.from('ping'))
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 2)
    assert(Buffer.isBuffer(messages[0]))
    assert(Buffer.isBuffer(messages[1]))
    assert.equal(messages[0].toString('utf8'), 'ping')
    assert.equal(messages[1].toString('utf8'), 'pong')
    server.close()

    await sleep(100)
  }).timeout(5000)

  it('WebSocket.Server and WebSocket ping/pong exchange', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    const messages = []

    const pingPongResults = {
      serverGotPing: false,
      serverGotPong: false,
      clientGotPing: false,
      clientGotPong: false,
    }

    const server = new WebSocket.Server(websocket => {
      let npings = 0
      websocket.on('ping', message => {
        npings += 1
        if (npings === 1) { // discard initial ping from client
          return
        }
        assert.equal(message.toString('utf8'), 'test')
        pingPongResults.serverGotPing = true
        websocket.sendPing('test')
      })

      websocket.on('pong', message => {
        assert.equal(message.toString('utf8'), 'test')
        pingPongResults.serverGotPong = true
      })

      websocket.on('close', () => {
        server.close()
      })
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('ping', message => {
      assert.equal(message.toString('utf8'), 'test')
      pingPongResults.clientGotPing = true
    })

    let npongs = 0
    websocket.on('pong', message => {
      npongs += 1
      if (npongs === 1) { // discard initial pong from server
        return
      }
      assert.equal(message.toString('utf8'), 'test')
      pingPongResults.clientGotPong = true
      websocket.close()
    })

    websocket.on('open', () => {
      websocket.sendPing('test')
    })

    await promise
    assert(pingPongResults.clientGotPing)
    assert(pingPongResults.clientGotPong)
    assert(pingPongResults.serverGotPing)
    assert(pingPongResults.serverGotPong)
    server.close()

    await sleep(100)
  }).timeout(5000)

  it('WebSocket.Server and WebSocket 100 byte buffer exchange with 10 byte maxMessageLength and 10 byte socketBufferLength', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []

    const server = new WebSocket.Server(websocket => {
      assert.equal(websocket._maxMessageLength, 10)
      assert.equal(websocket._socketBufferLength, 10)

      websocket.on('message', message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)
        websocket.send(Buffer.alloc(100))
      })

      websocket.on('close', () => {
        server.close()
      })
    }, {
      maxMessageLength: 10,
      socketBufferLength: 10
    })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357', {
      maxMessageLength: 10,
      socketBufferLength: 10
    })
    assert.equal(websocket._maxMessageLength, 10)
    assert.equal(websocket._socketBufferLength, 10)

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('open', () => {
      websocket.send(Buffer.alloc(100))
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 2)
    assert(Buffer.isBuffer(messages[0]))
    assert(Buffer.isBuffer(messages[1]))
    assert.equal(messages[0].length, 100)
    assert.equal(messages[1].length, 100)
    server.close()

    await sleep(100)
  }).timeout(5000)

  it('WebSocket.Server and WebSocket 3MB buffer exchange with 1MB maxMessageLength and 1MB socketBufferLength', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []

    const server = new WebSocket.Server(websocket => {
      assert.equal(websocket._maxMessageLength, 1024 * 1024)
      assert.equal(websocket._socketBufferLength, 1024 * 1024)

      websocket.on('message', message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)
        websocket.send(Buffer.alloc(3 * 1024 * 1024))
      })

      websocket.on('close', () => {
        server.close()
      })
    }, {
      maxMessageLength: 1024 * 1024,
      socketBufferLength: 1024 * 1024
    })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357', {
      maxMessageLength: 1024 * 1024,
      socketBufferLength: 1024 * 1024
    })
    assert.equal(websocket._maxMessageLength, 1024 * 1024)
    assert.equal(websocket._socketBufferLength, 1024 * 1024)

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('open', () => {
      websocket.send(Buffer.alloc(3 * 1024 * 1024))
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 2)
    assert(Buffer.isBuffer(messages[0]))
    assert(Buffer.isBuffer(messages[1]))
    assert.equal(messages[0].length, 3 * 1024 * 1024)
    assert.equal(messages[1].length, 3 * 1024 * 1024)
    server.close()

    await sleep(100)
  }).timeout(5000)

  it('WebSocket.Server and WebSocket 127 bytes buffer exchange', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []

    const server = new WebSocket.Server(websocket => {
      websocket.on('message', message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)
        websocket.send(Buffer.alloc(127))
      })

      websocket.on('close', () => {
        server.close()
      })
    })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('open', () => {
      websocket.send(Buffer.alloc(127))
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 2)
    assert(Buffer.isBuffer(messages[0]))
    assert(Buffer.isBuffer(messages[1]))
    assert.equal(messages[0].length, 127)
    assert.equal(messages[1].length, 127)
    server.close()

    await sleep(100)
  }).timeout(5000)

  it('WebSocket.Server and WebSocket 3MB buffer exchange with 3MB maxMessageLength', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []

    const server = new WebSocket.Server(websocket => {
      assert.equal(websocket._maxMessageLength, 3 * 1024 * 1024)

      websocket.on('message', message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)
        websocket.send(Buffer.alloc(3 * 1024 * 1024))
      })

      websocket.on('close', () => {
        server.close()
      })
    }, {
      maxMessageLength: 3 * 1024 * 1024,
      socketBufferLength: 3 * 1024 * 1024
    })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357', {
      maxMessageLength: 1024 * 1024,
      socketBufferLength: 3 * 1024 * 1024
    })
    assert.equal(websocket._maxMessageLength, 1024 * 1024)

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('open', () => {
      websocket.send(Buffer.alloc(3 * 1024 * 1024))
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 2)
    assert(Buffer.isBuffer(messages[0]))
    assert(Buffer.isBuffer(messages[1]))
    assert.equal(messages[0].length, 3 * 1024 * 1024)
    assert.equal(messages[1].length, 3 * 1024 * 1024)
    server.close()

    await sleep(100)
  }).timeout(5000)

  it('WebSocket.Server and WebSocket 3MB buffer exchange with 3MB maxMessageLength using zlib.createDeflateRaw with deflate.flush', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []

    const server = new WebSocket.Server(websocket => {
      assert.equal(websocket._maxMessageLength, 3 * 1024 * 1024)

      websocket.on('message', async message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)

        const payload = Buffer.alloc(3 * 1024 * 1024)
        const compressed = await deflateRawWithFlush(payload)
        websocket._socket.write(encodeWebSocketFrame(
          compressed,
          0x1, // text
          false, // mask
          true, // fin
          true, // compressed
        ))

      })

      websocket.on('close', () => {
        server.close()
      })
    }, {
      maxMessageLength: 3 * 1024 * 1024,
      socketBufferLength: 3 * 1024 * 1024,
      supportPerMessageDeflate: true,
    })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357', {
      maxMessageLength: 1024 * 1024,
      socketBufferLength: 3 * 1024 * 1024
    })
    assert.equal(websocket._maxMessageLength, 1024 * 1024)

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('open', async () => {
      const payload = Buffer.alloc(3 * 1024 * 1024)
      const compressed = await deflateRawWithFlush(payload)
      websocket._socket.write(encodeWebSocketFrame(
        compressed,
        0x1, // text
        true, // mask
        true, // fin
        true, // compressed
      ))
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 2)
    assert(Buffer.isBuffer(messages[0]))
    assert(Buffer.isBuffer(messages[1]))
    assert.equal(messages[0].length, 3 * 1024 * 1024)
    assert.equal(messages[1].length, 3 * 1024 * 1024)
    server.close()

    await sleep(100)
  }).timeout(5000)

  it('WebSocket.Server and WebSocket 3MB buffer exchange with supportPerMessageDeflate', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []

    const server = new WebSocket.Server(websocket => {
      assert.strictEqual(websocket._perMessageDeflate, true)
      websocket.on('message', message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)
        websocket.send(Buffer.alloc(3 * 1024 * 1024))
      })

      websocket.on('close', () => {
        server.close()
      })
    }, { supportPerMessageDeflate: true })

    assert.strictEqual(server._supportPerMessageDeflate, true)

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('open', () => {
      assert.strictEqual(websocket._perMessageDeflate, true)
      websocket.send(Buffer.alloc(3 * 1024 * 1024))
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 2)
    assert(Buffer.isBuffer(messages[0]))
    assert(Buffer.isBuffer(messages[1]))
    assert.equal(messages[0].length, 3 * 1024 * 1024)
    assert.equal(messages[1].length, 3 * 1024 * 1024)
    server.close()

    await sleep(100)
  }).timeout(5000)

  it('WebSocket.Server with supportPerMessageDeflate and WebSocket, stub zlib for tail end 0x00, 0x00, 0xff, 0xff', async () => {
    const originalZlibDeflateRawSync = zlib.deflateRawSync

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []

    const server = new WebSocket.Server(websocket => {
      assert.strictEqual(websocket._perMessageDeflate, true)
      assert.strictEqual(websocket._socket._perMessageDeflate, true)
      websocket.on('message', message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)
        websocket.send(Buffer.from([0x00, 0x00, 0xff, 0xff]))
      })

      websocket.on('close', () => {
        server.close()
      })
    }, { supportPerMessageDeflate: true })

    assert.strictEqual(server._supportPerMessageDeflate, true)

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('open', () => {
      assert.strictEqual(websocket._perMessageDeflate, true)
      assert.strictEqual(websocket._socket._perMessageDeflate, true)

      zlib.deflateRawSync = () => Buffer.from([0x00, 0x00, 0xff, 0xff])

      websocket.send(Buffer.from([0x00, 0x00, 0xff, 0xff]))
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 2)
    assert(Buffer.isBuffer(messages[0]))
    assert(Buffer.isBuffer(messages[1]))
    server.close()
    zlib.deflateRawSync = originalZlibDeflateRawSync

    await sleep(100)
  }).timeout(5000)

  it('WebSocket.Server with supportPerMessageDeflate and WebSocket send compressed payload using zlib.createDeflateRaw with deflate.flush', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []

    const server = new WebSocket.Server(websocket => {
      websocket.on('message', message => {
        messages.push(message)
        websocket.send(message)
      })

      websocket.on('close', () => {
        server.close()
      })
    }, { supportPerMessageDeflate: true })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('open', async () => {
      const payload = Buffer.from('test', 'utf8')
      const compressed = await deflateRawWithFlush(payload)
      websocket._socket.write(encodeWebSocketFrame(
        compressed,
        0x1, // text
        true, // mask
        true, // fin
        true, // compressed
      ))
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 2)
    assert(Buffer.isBuffer(messages[0]))
    assert(Buffer.isBuffer(messages[1]))
    assert.equal(messages[0].toString('utf8'), 'test')
    assert.equal(messages[1].toString('utf8'), 'test')
    server.close()

    await sleep(100)
  }).timeout(5000)

  it('WebSocket.Server with supportPerMessageDeflate and WebSocket send compressed payload using zlib.createDeflateRaw with deflate.flush multiple', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []

    const server = new WebSocket.Server(websocket => {
      websocket.on('message', message => {
        messages.push(message)
        websocket.send(message)
      })

      websocket.on('close', () => {
        server.close()
      })
    }, { supportPerMessageDeflate: true })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('message', message => {
      messages.push(message)
      if (message.toString('utf8') == 'test2') {
        websocket.close()
      }
    })

    websocket.on('open', async () => {

      for (let i = 0; i < 3; i++) {
        const payload = Buffer.from(`test${i}`, 'utf8')
        const compressed = await deflateRawWithFlush(payload)
        websocket._socket.write(encodeWebSocketFrame(
          compressed,
          0x1, // text
          true, // mask
          true, // fin
          true, // compressed
        ))
      }
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 6)
    assert(Buffer.isBuffer(messages[0]))
    assert(Buffer.isBuffer(messages[1]))
    assert(Buffer.isBuffer(messages[2]))
    assert(Buffer.isBuffer(messages[3]))
    assert(Buffer.isBuffer(messages[4]))
    assert(Buffer.isBuffer(messages[5]))
    assert.equal(messages[0].toString('utf8'), 'test0')
    assert.equal(messages[1].toString('utf8'), 'test0')
    assert.equal(messages[2].toString('utf8'), 'test1')
    assert.equal(messages[3].toString('utf8'), 'test1')
    assert.equal(messages[4].toString('utf8'), 'test2')
    assert.equal(messages[5].toString('utf8'), 'test2')
    server.close()

    await sleep(100)
  }).timeout(5000)

  it('WebSocket.Server with supportPerMessageDeflate and WebSocket send compressed payload using zlib.createDeflateRaw with deflate.flush but zlib.createInflateRaw throws error', async () => {
    const stub = sinon.stub(zlib, 'createInflateRaw')
    stub.throws(new Error('test'))

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []
    const errors = []

    const server = new WebSocket.Server(websocket => {
      websocket.on('message', message => {
        messages.push(message)
        websocket.send(message)
      })

      websocket.on('error', error => {
        errors.push(error)
      })

      websocket.on('close', () => {
        server.close()
      })
    }, { supportPerMessageDeflate: true })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('open', async () => {
      const payload = Buffer.from('test', 'utf8')
      const compressed = await deflateRawWithFlush(payload)
      websocket._socket.write(encodeWebSocketFrame(
        compressed,
        0x1, // text
        true, // mask
        true, // fin
        true, // compressed
      ))
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 0)
    assert.equal(errors.length, 1)
    assert.equal(errors[0].name, 'AggregateError')
    assert.equal(errors[0].errors[0].message, 'unexpected end of file')
    assert.equal(errors[0].errors[1].message, 'test')
    server.close()
    stub.restore()

    await sleep(100)
  }).timeout(5000)

  it('WebSocket.Server and WebSocket zlib.deflateRawSync and zlib.createDeflateRaw throws error on client', async () => {
    const originalZlibDeflateRawSync = zlib.deflateRawSync
    zlib.deflateRawSync = () => {
      throw new Error('deflate')
    }

    const server = new WebSocket.Server({ supportPerMessageDeflate: true })
    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    const errors = []
    websocket.on('error', error => {
      errors.push(error)
      resolve()
    })

    websocket.on('open', () => {
      websocket.send('test')
    })

    await promise
    assert.equal(errors.length, 1)
    assert.equal(errors[0].message, 'deflate')
    server.close()
    zlib.deflateRawSync = originalZlibDeflateRawSync

    await sleep(100)
  })

  it('WebSocket.Server and WebSocket zlib.deflateRawSync throws error on server', async () => {
    const originalZlibDeflateRawSync = zlib.deflateRawSync

    const server = new WebSocket.Server({ supportPerMessageDeflate: true })

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    const errors = []

    server.on('connection', websocket => {
      websocket.on('open', () => {
        zlib.deflateRawSync = () => {
          throw new Error('deflate')
        }
        websocket.send('test')
      })

      websocket.on('error', error => {
        errors.push(error)
        resolve()
      })
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    await promise
    assert.equal(errors.length, 1)
    assert.equal(errors[0].message, 'deflate')
    server.close()
    zlib.deflateRawSync = originalZlibDeflateRawSync

    await sleep(100)
  })

  it('WebSocket.Server and WebSocket 3MB string exchange with supportPerMessageDeflate', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []

    const server = new WebSocket.Server(websocket => {
      websocket.on('message', message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)
        websocket.send('/'.repeat(3 * 1024 * 1024))
      })

      websocket.on('close', () => {
        server.close()
      })
    }, { supportPerMessageDeflate: true })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('open', () => {
      websocket.send('/'.repeat(3 * 1024 * 1024))
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 2)
    assert(Buffer.isBuffer(messages[0]))
    assert(Buffer.isBuffer(messages[1]))
    assert.equal(messages[0].length, 3 * 1024 * 1024)
    assert.equal(messages[1].length, 3 * 1024 * 1024)
    server.close()

    await sleep(100)
  }).timeout(5000)

  it('WebSocket.Server and WebSocket 65535 byte buffer exchange', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []

    const server = new WebSocket.Server(websocket => {
      websocket.on('message', message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)
        websocket.send(Buffer.alloc(65535))
      })

      websocket.on('close', () => {
        server.close()
      })
    })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('open', () => {
      websocket.send(Buffer.alloc(65535))
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 2)
    assert(Buffer.isBuffer(messages[0]))
    assert(Buffer.isBuffer(messages[1]))
    assert.equal(messages[0].length, 65535)
    assert.equal(messages[1].length, 65535)
    server.close()

    await sleep(100)
  }).timeout(5000)

  it('WebSocket.Server and WebSocket uint8Array exchange', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []

    const server = new WebSocket.Server(websocket => {
      websocket.on('message', message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)
        websocket.send(new Uint8Array([4, 5, 6]))
      })

      websocket.on('close', () => {
        server.close()
      })
    })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('open', () => {
      websocket.send(new Uint8Array([1, 2, 3]))
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 2)
    assert(Buffer.isBuffer(messages[0]))
    assert(Buffer.isBuffer(messages[1]))
    assert.equal(messages[0][0], 1)
    assert.equal(messages[0][1], 2)
    assert.equal(messages[0][2], 3)
    assert.equal(messages[1][0], 4)
    assert.equal(messages[1][1], 5)
    assert.equal(messages[1][2], 6)
    server.close()

    await sleep(100)
  }).timeout(5000)

  it('WebSocket error: Send can only process binary or text frames', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []
    const errors = []

    const server = new WebSocket.Server(websocket => {
      websocket.on('message', message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)
        websocket.send(new Uint8Array([4, 5, 6]))
      })

      websocket.on('close', () => {
        server.close()
      })
    })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('error', error => {
      errors.push(error)
      resolve()
    })

    websocket.on('open', () => {
      websocket.send(1)
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 0)
    assert.equal(errors.length, 1)
    assert.deepEqual(errors[0], new TypeError('send can only process binary or text frames'))
    server.close()

    await sleep(100)
  }).timeout(5000)

  it('Server WebSocket error: Send can only process binary or text frames', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []
    const errors = []

    const server = new WebSocket.Server(websocket => {
      websocket.on('message', message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)
        websocket.send(1)
      })

      websocket.on('error', error => {
        errors.push(error)
        resolve()
      })

      websocket.on('close', () => {
        server.close()
      })
    })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('error', error => {
      errors.push(error)
      resolve()
    })

    websocket.on('open', () => {
      websocket.send('abc')
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 1)
    assert.equal(messages[0].toString('utf8'), 'abc')
    assert.equal(errors.length, 1)
    assert.deepEqual(errors[0], new TypeError('send can only process binary or text frames'))
    server.close()

    await sleep(100)
  }).timeout(5000)

  it('Server WebSocket error: Server WebSocket instances cannot call the connect method', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    let didRequest = false
    let didUpgrade = false
    const messages = []
    const errors = []

    const server = new WebSocket.Server(websocket => {
      websocket.on('message', message => {
        assert.equal(server.connections.length, 1)
        messages.push(message)
        websocket.connect()
      })

      websocket.on('error', error => {
        errors.push(error)
        resolve()
      })

      websocket.on('close', () => {
        server.close()
      })
    })

    server.on('request', () => {
      didRequest = true
    })

    server.on('upgrade', () => {
      didUpgrade = true
    })

    server.on('close', () => {
      resolve()
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('message', message => {
      messages.push(message)
      websocket.close()
    })

    websocket.on('error', error => {
      errors.push(error)
      resolve()
    })

    websocket.on('open', () => {
      websocket.send('abc')
    })

    await promise
    assert(!didRequest)
    assert(didUpgrade)
    assert.equal(messages.length, 1)
    assert.equal(messages[0].toString('utf8'), 'abc')
    assert.equal(errors.length, 1)
    assert.deepEqual(errors[0], new Error('server WebSocket instances cannot call the connect method'))
    server.close()

    await sleep(100)
  }).timeout(5000)

  it('WebSocket catches errors emitted on underlying socket', async () => {
    const server = new WebSocket.Server(websocket => {
      websocket.on('close', () => {
        server.close()
      })
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    const errors = []
    websocket.on('error', error => {
      assert.strictEqual(websocket.readyState, 3)
      errors.push(error)
      websocket.close()
      server.close()
      resolve()
    })

    websocket.on('open', () => {
      websocket._socket.emit('error', new Error('test'))
    })

    await promise

    assert.equal(errors.length, 1)
    assert.deepEqual(errors[0], new Error('test'))

    await sleep(100)
  })

  it('WebSocket closes after close event emitted on underlying socket', async () => {
    const server = new WebSocket.Server(websocket => {
      websocket.on('close', () => {
        server.close()
      })
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    websocket.on('close', () => {
      assert.strictEqual(websocket.readyState, 3)
      server.close()
      resolve()
    })

    websocket.on('open', () => {
      websocket._socket.destroy()
    })

    await promise

    assert.equal(websocket.readyState, 3)
    assert(websocket.closed)

    await sleep(100)
  })

  it('WebSocket closes after drop event emitted on underlying socket', async () => {
    const server = new WebSocket.Server(websocket => {
      websocket.on('close', () => {
        server.close()
        assert(websocket.readyState >= 2)
      })
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    websocket.on('close', () => {
      assert.strictEqual(websocket.readyState, 3)
      server.close()
      resolve()
    })

    websocket.on('open', () => {
      websocket._socket.emit('drop')
    })

    await promise

    assert.equal(websocket.readyState, 3)
    assert(websocket.closed)

    await sleep(100)
  })

  it('Server WebSocket closes after close event emitted on underlying socket', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    const server = new WebSocket.Server(websocket => {
      websocket.on('close', () => {
        assert.equal(websocket.readyState, 3)
        server.close()
        resolve()
      })

      websocket._socket.emit('close')
    })

    assert(server.closed)
    server.listen(7357)
    assert(!server.closed)

    const websocket = new WebSocket('ws://localhost:7357')

    await promise
    assert(server.closed)

    websocket.close()

    await sleep(100)
  })

  it('Server WebSocket closes after drop event emitted on underlying socket', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    const server = new WebSocket.Server(websocket => {
      websocket.on('close', () => {
        assert.equal(websocket.readyState, 3)
        server.close()
        resolve()
      })

      websocket._socket.emit('drop')
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    await promise

    websocket.close()

    await sleep(100)
  })

  it('WebSocket.Server WebSocket catches errors emitted on underlying socket', async () => {
    const errors = []

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    const server = new WebSocket.Server(websocket => {
      let npings = 0
      websocket.on('ping', () => {
        npings += 1
        if (npings === 1) { // discard initial ping from client
          return
        }
        websocket._socket.emit('error', new Error('test2'))
      })

      websocket.on('error', error => {
        errors.push(error)
        websocket.close()
      })

      websocket.on('close', () => {
        server.close()
        resolve()
      })
    })

    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('close', () => {
      resolve()
    })

    websocket.on('open', () => {
      websocket.sendPing()
    })

    await promise

    assert.equal(errors.length, 1)
    assert.deepEqual(errors[0], new Error('test2'))

    await sleep(100)
  })

  it('WebSocket error when wrong protocol', async () => {
    assert.throws(
      () => new WebSocket('http://localhost:4507/'),
      new TypeError('URL protocol must be "ws" or "wss"')
    )
  })

  it('The server closes the connection upon receiving a frame that is not masked', async () => {
    let resolve0
    const promise0 = new Promise(_resolve => {
      resolve0 = _resolve
    })

    const server = new WebSocket.Server()
    server.on('connection', websocket => {
      websocket.on('close', () => {
        resolve0()
      })
    })
    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('open', () => {
      websocket._socket.write(encodeWebSocketFrame(
        Buffer.from('willclose'),
        0x1,
        false, // mask
        true, // fin
        false, // permessage-deflate
      ))
    })

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    websocket.on('error', error => {
      console.error('websocket error', error)
    })

    websocket.on('close', message => {
      assert.equal(message.toString('utf8'), 'unmasked frame')
      resolve()
    })

    await promise
    await promise0
    server.close()
  }).timeout(1000)

  it('RSV1 is not set for continuation frames on server', async () => {
    let resolve0
    const promise0 = new Promise(_resolve => {
      resolve0 = _resolve
    })

    const server = new WebSocket.Server()

    const errors = []

    server.on('connection', websocket => {
      websocket.on('error', error => {
        errors.push(error)
      })
      websocket.on('close', () => {
        resolve0()
      })
    })
    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    // opcode=0x00, mask true, fin false, compressed true
    const b = Buffer.from([0x40, 0x81, 0x0e, 0xfe, 0xb8, 0x0a, 0x3f])

    websocket.on('open', () => {
      websocket._socket.write(b)
    })

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    websocket.on('close', message => {
      assert.equal(message.toString('utf8'), 'RSV1 must not be set for continuation frames')
      resolve()
    })

    await promise0
    await promise

    assert.equal(errors.length, 1)
    assert.equal(errors[0].message, 'RSV1 must not be set for continuation frames')

    server.close()
  })

  it('RSV1 is not set for continuation frames on server', async () => {
    let resolve0
    const promise0 = new Promise(_resolve => {
      resolve0 = _resolve
    })

    const server = new WebSocket.Server()

    const errors = []

    server.on('connection', websocket => {
      // opcode=0x00, mask true, fin false, compressed true
      const b = Buffer.from([0x40, 0x81, 0x0e, 0xfe, 0xb8, 0x0a, 0x3f])

      websocket.on('open', () => {
        websocket._socket.write(b)
      })

      websocket.on('close', message => {
        assert.equal(message.toString('utf8'), 'RSV1 must not be set for continuation frames')
        resolve0()
      })
    })
    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    websocket.on('error', error => {
      errors.push(error)
    })


    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    websocket.on('close', () => {
      resolve()
    })

    await promise0
    await promise

    assert.equal(errors.length, 1)
    assert.equal(errors[0].message, 'RSV1 must not be set for continuation frames')

    server.close()
  })

  it('The client closes the connection upon receiving a frame that is masked', async () => {
    let resolve0
    const promise0 = new Promise(_resolve => {
      resolve0 = _resolve
    })

    const server = new WebSocket.Server()
    server.on('connection', websocket => {
      websocket._socket.write(encodeWebSocketFrame(
        Buffer.from('willclose'),
        0x1,
        true, // mask
        true, // fin
        false, // permessage-deflate
      ))

      websocket.on('close', message => {
        assert.equal(message.toString('utf8'), 'masked frame')
        resolve0()
      })
    })
    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    websocket.on('close', () => {
      resolve()
    })

    await promise0
    await promise
    server.close()
  })

  it('WebSocket sends unsolicited pong', async () => {
    const pongMessages = []
    const server = new WebSocket.Server()
    server.on('connection', websocket => {
      websocket.on('pong', message => {
        pongMessages.push(message)
        websocket.close()
      })
    })
    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')
    websocket.on('open', () => {
      websocket.sendPong('pong-message')
      websocket.sendPong()
    })

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    websocket.on('close', resolve)

    await promise
    assert.equal(pongMessages.length, 2)
    assert(pongMessages.map(m => m.toString('utf8')).includes('pong-message'))
    assert(pongMessages.map(m => m.toString('utf8')).includes(''))
    server.close()

    await sleep(100)
  })

  it('WebSocket.Server sends unsolicited pong', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    const server = new WebSocket.Server()
    server.on('connection', websocket => {
      websocket.on('open', () => {
        websocket.sendPong('pong-message')
        websocket.sendPong()
      })

      websocket.on('close', resolve)
    })
    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    const pongMessages = []
    websocket.on('pong', message => {
      pongMessages.push(message)
      if (pongMessages.length == 2) {
        websocket.close()
      }
    })

    await promise
    assert.equal(pongMessages.length, 3) // one pong from server responding initial client ping
    assert(pongMessages.map(m => m.toString('utf8')).includes('pong-message'))
    assert(pongMessages.map(m => m.toString('utf8')).includes(''))
    server.close()

    await sleep(100)
  })

  it('WebSocket.Server sends ping', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    const server = new WebSocket.Server()
    server.on('connection', websocket => {
      websocket.on('open', () => {
        websocket.sendPing('ping-message')
        websocket.sendPing()
      })

      websocket.on('close', resolve)
    })
    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    const pingMessages = []
    websocket.on('ping', message => {
      pingMessages.push(message)
      if (pingMessages.length == 2) {
        websocket.close()
      }
    })

    await promise
    assert.equal(pingMessages.length, 2)
    assert(pingMessages.map(m => m.toString('utf8')).includes('ping-message'))
    assert(pingMessages.map(m => m.toString('utf8')).includes(''))
    server.close()

    await sleep(100)
  })

  it('WebSocket.Server sends close (1)', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    const server = new WebSocket.Server()
    server.on('connection', websocket => {
      websocket.on('open', () => {
        websocket.sendClose()
      })

      websocket.on('close', resolve)
    })
    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    const closeMessages = []
    websocket.on('close', message => {
      closeMessages.push(message)
      if (closeMessages.length == 1) {
        websocket.close()
      }
    })

    await promise
    assert.equal(closeMessages.length, 1)
    assert(closeMessages.map(m => m.toString('utf8')).includes(''))
    server.close()

    await sleep(100)
  })

  it('WebSocket.Server sends close (2)', async () => {
    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    const server = new WebSocket.Server()
    server.on('connection', websocket => {
      websocket.on('open', () => {
        websocket.sendClose('close-message')
      })

      websocket.on('close', resolve)
    })
    server.listen(7357)

    const websocket = new WebSocket('ws://localhost:7357')

    const closeMessages = []
    websocket.on('close', message => {
      closeMessages.push(message)
      if (closeMessages.length == 1) {
        websocket.close()
      }
    })

    await promise
    assert.equal(closeMessages.length, 1)
    assert(closeMessages.map(m => m.toString('utf8')).includes('close-message'))
    server.close()

    await sleep(100)
  })

  it('WebSocket connects to WebSocketServer at a path with query parameters and hash', async () => {
    let didConnect = false
    const server = new WebSocket.Server()
    server.on('connection', (websocket, request) => {
      assert.equal(request.url, '/test-path?a=1&b=%202#anchor')
      didConnect = true
      websocket.close()
    })
    server.listen(7357)

    let resolve
    const promise = new Promise(_resolve => {
      resolve = _resolve
    })

    const websocket = new WebSocket('ws://localhost:7357/test-path?a=1&b=%202#anchor')

    websocket.on('close', () => {
      resolve()
    })

    await promise

    assert(didConnect)
    server.close()

    await sleep(100)
  })
})
