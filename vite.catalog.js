import fs from 'node:fs'
import path from 'node:path'
function readProducts(file) {
  const products = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (!Array.isArray(products)) throw new Error('Invalid product catalog')
  return products
}

// Keep each read-modify-write synchronous for this small, single-process catalog.
function saveProducts(file, products) {
  const temp = file + '.tmp'
  fs.writeFileSync(temp, JSON.stringify(products, null, 2) + '\n')
  fs.renameSync(temp, file)
}

function normalize(input) {
  const { title, price, type, url, sizes, oldPrice = null, desc = '' } = input
  if (
    typeof title !== 'string' ||
    !title.trim() ||
    typeof desc !== 'string' ||
    !Number.isFinite(price) ||
    price < 0 ||
    (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice < 0)) ||
    !['coat', 'sweatshot', 'swimwear', 'tshirt'].includes(type) ||
    typeof url !== 'string' ||
    !/^[^/\\:]+\.(webp|jpe?g|png|avif)$/i.test(url) ||
    !Array.isArray(sizes) ||
    !sizes.length ||
    !sizes.every(
      (s) =>
        typeof s?.seze === 'string' &&
        s.seze.trim() &&
        Number.isSafeInteger(s.quantity) &&
        s.quantity > 0
    )
  )
    return null
  return { title: title.trim(), price, oldPrice, type, url, sizes, desc }
}

async function readBody(req) {
  const chunks = []
  let length = 0
  for await (const chunk of req) {
    length += chunk.length
    if (length > 102400) throw new Error('Body too large')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString())
}

function mountCatalog(server) {
  const file = path.join(server.config.publicDir, 'products.json')
  server.middlewares.use(async (req, res, next) => {
    const pathname = req.url.split('?')[0]
    const catalog = pathname === server.config.base + 'products.json'
    const route = /^\/api\/products(?:\/(\d+))?$/.exec(pathname)
    if (!route && !catalog) return next()

    function send(status, data) {
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      })
      res.end(JSON.stringify(data))
    }

    const { method, headers } = req
    if (
      !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) ||
      !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(headers.host) ||
      (headers.origin && headers.origin !== 'http://' + headers.host)
    )
      return send(403)

    const id = route?.[1]
    const allowed = id ? ['PUT', 'DELETE'] : catalog ? ['GET', 'HEAD'] : ['GET', 'HEAD', 'POST']
    if (!allowed.includes(method)) return send(405)
    let body
    if (method === 'POST' || method === 'PUT') {
      if (headers['content-type']?.split(';')[0] !== 'application/json') return send(415)
      try {
        body = await readBody(req)
        if (!body || typeof body !== 'object' || Array.isArray(body)) return send(400)
      } catch {
        return send(400)
      }
    }

    try {
      const products = readProducts(file)
      if (!id && method !== 'POST') return send(200, products)
      const index = products.findIndex((p) => p.id === Number(id))
      if (id && index < 0) return send(404)
      if (method === 'DELETE') {
        products.splice(index, 1)
        saveProducts(file, products)
        return send(204)
      }
      const data = normalize({ ...products[index], ...body })
      if (!data) return send(400, { error: 'Проверьте данные товара' })
      const product = {
        id: id ? Number(id) : Math.max(Date.now(), ...products.map((p) => p.id + 1)),
        ...data
      }
      if (id) products[index] = product
      else products.push(product)
      saveProducts(file, products)
      send(id ? 200 : 201, product)
    } catch (error) {
      server.config.logger.error(error.message)
      send(500, { error: 'Не удалось прочитать или сохранить каталог' })
    }
  })
}

export default {
  name: 'local-catalog',
  configureServer: mountCatalog,
  configurePreviewServer: mountCatalog
}
