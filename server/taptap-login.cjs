'use strict'
// 本地启动前通过服务端进程环境提供 TAP_MINIAPP_ID、TAP_MINIAPP_SECRET。
// node server/taptap-login.cjs 仅监听 127.0.0.1:8787。测试通过函数参数替换平台请求。
const http = require('node:http')
const { randomBytes, createHmac } = require('node:crypto')

const api = 'https://cloud-miniapp.tapapis.cn/auth/v1/'
const notBlank = value => typeof value === 'string' && value.trim().length > 0

function createLoginServer({ appid, secret, request = fetch, now = Date.now }) {
  if (!notBlank(appid) || !notBlank(secret)) throw new Error('缺少 TapTap 服务端配置')
  const sessions = new Map()
  let access, refreshing

  async function platform(path, options = {}) {
    const response = await request(api + path, {
      ...options, redirect: 'error', signal: AbortSignal.timeout(3000),
    })
    if (!response.ok) throw new Error('platform')
    const result = await response.json()
    if (!Number.isInteger(result?.errcode)) throw new Error('response')
    return result
  }

  // 游戏级调用凭据共享并提前刷新，避免每次查会话都向平台申请。
  async function accessToken() {
    if (access && access.until > now()) return access.token
    if (!refreshing) {
      refreshing = platform('stable-token', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ appid, secret, grant_type: 'client_credential', force_refresh: false }),
      }).then(data => {
        if (data.errcode !== 0 || !notBlank(data.access_token) || !(data.expires_in > 0)) throw new Error('token')
        access = { token: data.access_token, until: now() + (data.expires_in - 60) * 1000 }
        return access.token
      }).finally(() => { refreshing = undefined })
    }
    return refreshing
  }

  async function login(code, send) {
    if (!notBlank(code) || code.length > 1024 || /\s/.test(code)) return send(400)
    const query = new URLSearchParams({ appid, secret, js_code: code, grant_type: 'authorization_code' })
    const data = await platform('jscode2session?' + query)
    if (data.errcode === 1040029) return send(401)
    if (data.errcode !== 0 || !notBlank(data.openid) || !notBlank(data.session_key)) return send(502)
    const time = now()
    for (const [key, value] of sessions) {
      if (value.until <= time || value.openid === data.openid) sessions.delete(key)
    }
    if (sessions.size >= 1024) return send(503)
    const token = randomBytes(32).toString('hex')
    sessions.set(token, { openid: data.openid, key: data.session_key, until: time + 3600000 })
    send(200, { token })
  }

  async function check(token, send) {
    const session = sessions.get(token)
    if (!session || session.until <= now()) {
      sessions.delete(token)
      return send(401)
    }
    // checksession 是无请求体 GET，签名原文为空。
    const query = new URLSearchParams({
      openid: session.openid, access_token: await accessToken(), sig_method: 'hmac_sha256',
      signature: createHmac('sha256', session.key).update('').digest('hex'),
    })
    const data = await platform('checksession?' + query)
    if (data.errcode === 1040001) access = undefined
    if (data.errcode === 1087009 || sessions.get(token) !== session || session.until <= now()) {
      sessions.delete(token)
      return send(401)
    }
    if (data.errcode !== 0) return send(502)
    send(200, { valid: true })
  }

  return http.createServer({ requestTimeout: 10000 }, async (req, res) => {
    function send(status, body = { valid: false }) {
      res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
      res.end(JSON.stringify(body))
    }
    try {
      if (req.method !== 'POST') return send(405)
      if (req.url === '/taptap/session') {
        const token = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || '')?.[1]
        return await check(token, send)
      }
      if (req.url !== '/taptap/login') return send(404)
      if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return send(415)
      let raw = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        raw += chunk
        if (raw.length > 4096) return send(413)
      }
      let body
      try { body = JSON.parse(raw) } catch { return send(400) }
      await login(body?.code, send)
    } catch {
      // 不透传平台错误、请求地址、登录凭证或密钥。
      send(502)
    }
  })
}

module.exports = { createLoginServer }

if (require.main === module) {
  const server = createLoginServer({ appid: process.env.TAP_MINIAPP_ID, secret: process.env.TAP_MINIAPP_SECRET })
  server.listen(8787, '127.0.0.1', () => console.log('TapTap login http://127.0.0.1:8787'))
}
