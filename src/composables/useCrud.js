// useCrud:封装列表查询 + 分页 + 增删改的通用逻辑
// 业务页只需提供 resource 名,即可获得完整 CRUD 能力
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/api/request'

export function useCrud(resource, options = {}) {
  const list = ref([])
  const loading = ref(false)
  const total = ref(0)
  const page = ref(1)
  const pageSize = ref(options.pageSize || 10)
  const query = reactive({ ...(options.defaultQuery || {}) })
  const selection = ref([])

  // 关键词模糊匹配字段(传给 mock)
  const keywordFields = options.keywordFields || []

  async function fetchList() {
    loading.value = true
    try {
      const params = {
        page: page.value,
        pageSize: pageSize.value,
        ...query
      }
      if (keywordFields.length) params._keywordFields = keywordFields.join(',')
      const data = await request.get('/' + resource, { params })
      list.value = data.rows || []
      total.value = data.total || 0
    } catch (e) {
      list.value = []
      total.value = 0
    } finally {
      loading.value = false
    }
  }

  function search() {
    page.value = 1
    fetchList()
  }

  function onPageChange(p) {
    page.value = p
    fetchList()
  }
  function onPageSizeChange(s) {
    pageSize.value = s
    page.value = 1
    fetchList()
  }

  async function create(payload) {
    await request.post('/' + resource, payload)
    ElMessage.success('新增成功')
    fetchList()
  }

  async function update(id, payload) {
    await request.put('/' + resource + '/' + id, payload)
    ElMessage.success('保存成功')
    fetchList()
  }

  // 保存:有 id 走更新,无 id 走新增
  async function save(payload) {
    if (payload.id) await update(payload.id, payload)
    else await create(payload)
  }

  async function remove(id, name = '该记录') {
    await ElMessageBox.confirm('确认删除「' + name + '」?此操作不可恢复。', '删除确认', {
      type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消'
    })
    await request.delete('/' + resource + '/' + id)
    ElMessage.success('删除成功')
    // 删除当前页最后一条时回退一页
    if (list.value.length === 1 && page.value > 1) page.value--
    fetchList()
  }

  async function batchRemove() {
    if (!selection.value.length) {
      ElMessage.warning('请先选择要删除的记录')
      return
    }
    await ElMessageBox.confirm('确认删除选中的 ' + selection.value.length + ' 条记录?', '批量删除', {
      type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消'
    })
    await request.post('/' + resource + '/batch-delete', { ids: selection.value.map((r) => r.id) })
    ElMessage.success('批量删除成功')
    selection.value = []
    fetchList()
  }

  function onSelectionChange(rows) {
    selection.value = rows
  }

  if (options.immediate !== false) onMounted(fetchList)

  return {
    list, loading, total, page, pageSize, query, selection,
    fetchList, search, onPageChange, onPageSizeChange,
    create, update, save, remove, batchRemove, onSelectionChange
  }
}
