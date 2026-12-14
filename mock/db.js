// lowdb 浏览器端封装:用 localStorage 持久化 mock 数据
// 首次加载用 seed 初始化,之后所有 CRUD 写回 localStorage,刷新不丢
import { LowSync } from 'lowdb'
import { LocalStorage } from 'lowdb/browser'
import { buildSeed, SEED_VERSION } from './seed'

const STORAGE_KEY = 'legal-admin.mockdb.v1'

let db = null

export function getDb() {
  if (db) return db
  const adapter = new LocalStorage(STORAGE_KEY)
  db = new LowSync(adapter, {})
  db.read()
  // 空库,或持久化的种子版本低于当前 SEED_VERSION → 重新灌入种子
  // (后者保证 seed 数据更新后,老用户浏览器里的旧数据自动刷新,无需手动清缓存)
  const needSeed = !db.data || !db.data.__seeded || (db.data.__seedVersion || 0) < SEED_VERSION
  if (needSeed) {
    db.data = { ...buildSeed(), __seeded: true, __seedVersion: SEED_VERSION }
    db.write()
  }
  return db
}

// 重置数据库(供"恢复演示数据"按钮使用)
export function resetDb() {
  const d = getDb()
  d.data = { ...buildSeed(), __seeded: true, __seedVersion: SEED_VERSION }
  d.write()
  return d.data
}

// 取某集合(返回引用,改后需 persist)
export function collection(name) {
  const d = getDb()
  if (!Array.isArray(d.data[name])) d.data[name] = []
  return d.data[name]
}

export function persist() {
  getDb().write()
}
