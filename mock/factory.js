// 通用 CRUD handler 工厂
// 为一个集合生成标准 REST 接口:
//   GET    /api/{resource}          列表(分页 + 关键词 + 字段筛选 + 排序)
//   GET    /api/{resource}/:id      详情
//   POST   /api/{resource}          新增
//   PUT    /api/{resource}/:id      更新
//   DELETE /api/{resource}/:id      删除
//   POST   /api/{resource}/batch-delete   批量删除
import { http, HttpResponse, delay } from 'msw'
import { collection, persist } from './db'

const BASE = '/api'

// 统一响应包装
function ok(data) {
  return HttpResponse.json({ code: 0, msg: 'ok', data })
}
function fail(msg, code = 1) {
  return HttpResponse.json({ code, msg, data: null })
}

function nextId(list) {
  return list.reduce((max, it) => Math.max(max, Number(it.id) || 0), 0) + 1
}

// 列表查询:支持 page/pageSize/keyword/排序/任意字段精确筛选
function queryList(list, url) {
  const params = url.searchParams
  const page = Number(params.get('page')) || 1
  const pageSize = Number(params.get('pageSize')) || 10
  const keyword = (params.get('keyword') || '').trim().toLowerCase()
  const sortBy = params.get('sortBy') || ''
  const sortOrder = params.get('sortOrder') === 'asc' ? 1 : -1

  // 保留字,不作为字段筛选
  const reserved = new Set(['page', 'pageSize', 'keyword', 'sortBy', 'sortOrder', '_keywordFields'])
  let result = list.slice()

  // 关键词模糊匹配(指定字段或全字段)
  if (keyword) {
    const kwFields = (params.get('_keywordFields') || '').split(',').filter(Boolean)
    result = result.filter((item) => {
      const fields = kwFields.length ? kwFields : Object.keys(item)
      return fields.some((f) => String(item[f] ?? '').toLowerCase().includes(keyword))
    })
  }

  // 字段精确筛选(支持逗号多值 = OR)
  for (const [key, value] of params.entries()) {
    if (reserved.has(key) || value === '' || value === 'all') continue
    const candidates = value.split(',')
    result = result.filter((item) => candidates.includes(String(item[key])))
  }

  // 排序
  if (sortBy) {
    result.sort((a, b) => {
      const av = a[sortBy], bv = b[sortBy]
      if (av === bv) return 0
      return (av > bv ? 1 : -1) * sortOrder
    })
  }

  const total = result.length
  const start = (page - 1) * pageSize
  const rows = result.slice(start, start + pageSize)
  return { rows, total, page, pageSize }
}

// 为单个资源生成 5 个 handler
export function crudHandlers(resource, options = {}) {
  const path = `${BASE}/${resource}`
  const onCreate = options.onCreate || ((body) => body)
  const onUpdate = options.onUpdate || ((body) => body)

  return [
    // 列表
    http.get(path, async ({ request }) => {
      await delay(150)
      const list = collection(resource)
      return ok(queryList(list, new URL(request.url)))
    }),

    // 详情
    http.get(`${path}/:id`, async ({ params }) => {
      await delay(100)
      const list = collection(resource)
      const item = list.find((it) => String(it.id) === String(params.id))
      return item ? ok(item) : fail('记录不存在', 404)
    }),

    // 新增
    http.post(path, async ({ request }) => {
      await delay(200)
      const list = collection(resource)
      const body = await request.json()
      const item = { ...onCreate(body), id: nextId(list), createTime: nowStr() }
      list.unshift(item)
      persist()
      return ok(item)
    }),

    // 更新
    http.put(`${path}/:id`, async ({ request, params }) => {
      await delay(200)
      const list = collection(resource)
      const idx = list.findIndex((it) => String(it.id) === String(params.id))
      if (idx < 0) return fail('记录不存在', 404)
      const body = await request.json()
      list[idx] = { ...list[idx], ...onUpdate(body), id: list[idx].id }
      persist()
      return ok(list[idx])
    }),

    // 删除
    http.delete(`${path}/:id`, async ({ params }) => {
      await delay(150)
      const list = collection(resource)
      const idx = list.findIndex((it) => String(it.id) === String(params.id))
      if (idx < 0) return fail('记录不存在', 404)
      const [removed] = list.splice(idx, 1)
      persist()
      return ok(removed)
    }),

    // 批量删除
    http.post(`${path}/batch-delete`, async ({ request }) => {
      await delay(200)
      const list = collection(resource)
      const { ids } = await request.json()
      const idSet = new Set((ids || []).map(String))
      const before = list.length
      for (let i = list.length - 1; i >= 0; i--) {
        if (idSet.has(String(list[i].id))) list.splice(i, 1)
      }
      persist()
      return ok({ deleted: before - list.length })
    })
  ]
}

function pad(n) { return n < 10 ? '0' + n : '' + n }
function nowStr() {
  const d = new Date()
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
    ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds())
}

export { ok, fail, BASE }
