// 路由模块定义:单一来源,菜单/路由/权限都从这里派生
// 每条路由的 meta:
//   title:菜单与 tab 标题
//   icon:Element 图标组件名
//   perm:权限 key(后期 v-perm 与 store 一致)
//   group:一级模块分组 key
import Layout from '@/layouts/default/index.vue'

// 各模块路由按 group 划分,便于按角色分组下发菜单
export const moduleRoutes = [
  {
    path: '/dashboard',
    component: Layout,
    redirect: '/dashboard/index',
    meta: { group: 'dashboard', title: '工作台', icon: 'Odometer', alwaysShow: false },
    children: [
      { path: 'index', name: 'Dashboard', component: () => import('@/views/dashboard/Index.vue'),
        meta: { title: '工作台', icon: 'Odometer', perm: 'dashboard:view' } }
    ]
  },
  {
    path: '/operation',
    component: Layout,
    meta: { group: 'operation', title: '运营管理', icon: 'Promotion' },
    children: [
      { path: 'news', name: 'OperationNews', component: () => import('@/views/operation/News.vue'),
        meta: { title: '新闻资讯', icon: 'Document', perm: 'operation:news' } },
      { path: 'notice', name: 'OperationNotice', component: () => import('@/views/operation/Notice.vue'),
        meta: { title: '通知公告', icon: 'Bell', perm: 'operation:notice' } },
      { path: 'activity', name: 'OperationActivity', component: () => import('@/views/operation/Activity.vue'),
        meta: { title: '活动预约', icon: 'Calendar', perm: 'operation:activity' } },
      { path: 'banner', name: 'OperationBanner', component: () => import('@/views/operation/Banner.vue'),
        meta: { title: '信息管理', icon: 'Picture', perm: 'operation:banner' } },
      { path: 'message', name: 'OperationMessage', component: () => import('@/views/operation/Message.vue'),
        meta: { title: '消息推送', icon: 'ChatDotSquare', perm: 'operation:message' } },
      { path: 'activity-enroll', name: 'OperationActivityEnroll', component: () => import('@/views/operation/ActivityEnroll.vue'),
        meta: { title: '活动报名', icon: 'Tickets', perm: 'operation:activity-enroll' } }
    ]
  },
  {
    path: '/resource',
    component: Layout,
    meta: { group: 'resource', title: '资源管理', icon: 'OfficeBuilding' },
    children: [
      { path: 'institution', name: 'ResourceInstitution', component: () => import('@/views/resource/Institution.vue'),
        meta: { title: '服务机构及人员', icon: 'OfficeBuilding', perm: 'resource:institution' } },
      { path: 'window', name: 'ResourceWindow', component: () => import('@/views/resource/Window.vue'),
        meta: { title: '服务窗口', icon: 'House', perm: 'resource:window' } },
      { path: 'talent', name: 'ResourceTalent', component: () => import('@/views/resource/Talent.vue'),
        meta: { title: '专业人才库', icon: 'User', perm: 'resource:talent' } },
      { path: 'case', name: 'ResourceCase', component: () => import('@/views/resource/Case.vue'),
        meta: { title: '案例公开库', icon: 'Files', perm: 'resource:case' } },
      { path: 'policy', name: 'ResourcePolicy', component: () => import('@/views/resource/Policy.vue'),
        meta: { title: '政策公开库', icon: 'Reading', perm: 'resource:policy' } }
    ]
  },
  {
    path: '/service',
    component: Layout,
    meta: { group: 'service', title: '服务管理', icon: 'Service' },
    children: [
      { path: 'workorder', name: 'ServiceWorkOrder', component: () => import('@/views/service/WorkOrder.vue'),
        meta: { title: '工单管理', icon: 'Tickets', perm: 'service:workorder' } },
      { path: 'appointment', name: 'ServiceAppointment', component: () => import('@/views/service/Appointment.vue'),
        meta: { title: '预约记录', icon: 'Calendar', perm: 'service:appointment' } },
      { path: 'application', name: 'ServiceApplication', component: () => import('@/views/service/Application.vue'),
        meta: { title: '申请记录', icon: 'DocumentCopy', perm: 'service:application' } },
      { path: 'business', name: 'ServiceBusiness', component: () => import('@/views/service/Business.vue'),
        meta: { title: '业务记录', icon: 'Notebook', perm: 'service:business' } },
      { path: 'consult', name: 'ServiceConsult', component: () => import('@/views/service/Consult.vue'),
        meta: { title: '咨询记录', icon: 'ChatDotRound', perm: 'service:consult' } },
      { path: 'feedback', name: 'ServiceFeedback', component: () => import('@/views/service/Feedback.vue'),
        meta: { title: '反馈记录', icon: 'ChatLineRound', perm: 'service:feedback' } },
      { path: 'evaluation', name: 'ServiceEvaluation', component: () => import('@/views/service/Evaluation.vue'),
        meta: { title: '评价投诉', icon: 'StarFilled', perm: 'service:evaluation' } },
      { path: 'consult-template', name: 'ServiceConsultTemplate', component: () => import('@/views/service/ConsultTemplate.vue'),
        meta: { title: '智能咨询模板', icon: 'MagicStick', perm: 'service:consult-template' } },
      { path: 'case-delegate', name: 'ServiceCaseDelegate', component: () => import('@/views/service/CaseDelegate.vue'),
        meta: { title: '案件委托', icon: 'Briefcase', perm: 'service:case-delegate' } },
      { path: 'product', name: 'ServiceProduct', component: () => import('@/views/service/Product.vue'),
        meta: { title: '法律产品', icon: 'Goods', perm: 'service:product' } },
      { path: 'product-order', name: 'ServiceProductOrder', component: () => import('@/views/service/ProductOrder.vue'),
        meta: { title: '产品订单', icon: 'List', perm: 'service:product-order' } },
      { path: 'ai-consult-session', name: 'ServiceAiConsultSession', component: () => import('@/views/service/AiConsultSession.vue'),
        meta: { title: 'AI咨询会话', icon: 'ChatLineSquare', perm: 'service:ai-consult-session' } }
    ]
  },
  {
    path: '/tools',
    component: Layout,
    meta: { group: 'tools', title: '工具管理', icon: 'Tools' },
    children: [
      { path: 'contract-review', name: 'ToolsContractReview', component: () => import('@/views/tools/ContractReview.vue'),
        meta: { title: '智能合同审查', icon: 'Search', perm: 'tools:contract-review' } },
      { path: 'contract-template', name: 'ToolsContractTemplate', component: () => import('@/views/tools/ContractTemplate.vue'),
        meta: { title: '合同模板', icon: 'DocumentChecked', perm: 'tools:contract-template' } },
      { path: 'document-template', name: 'ToolsDocumentTemplate', component: () => import('@/views/tools/DocumentTemplate.vue'),
        meta: { title: '文书模板', icon: 'Document', perm: 'tools:document-template' } }
    ]
  },
  {
    path: '/internal',
    component: Layout,
    meta: { group: 'internal', title: '内部管理', icon: 'School' },
    children: [
      { path: 'venue', name: 'InternalVenue', component: () => import('@/views/internal/Venue.vue'),
        meta: { title: '场地管理', icon: 'House', perm: 'internal:venue' } },
      { path: 'coop', name: 'InternalCoop', component: () => import('@/views/internal/Coop.vue'),
        meta: { title: '活动合作', icon: 'Connection', perm: 'internal:coop' } },
      { path: 'visitor', name: 'InternalVisitor', component: () => import('@/views/internal/Visitor.vue'),
        meta: { title: '访客预约', icon: 'Avatar', perm: 'internal:visitor' } },
      { path: 'parking', name: 'InternalParking', component: () => import('@/views/internal/Parking.vue'),
        meta: { title: '停车管理', icon: 'Van', perm: 'internal:parking' } },
      { path: 'repair', name: 'InternalRepair', component: () => import('@/views/internal/Repair.vue'),
        meta: { title: '报事报修', icon: 'Tools', perm: 'internal:repair' } },
      { path: 'rent', name: 'InternalRent', component: () => import('@/views/internal/RentNotice.vue'),
        meta: { title: '租金催缴', icon: 'Money', perm: 'internal:rent' } },
      { path: 'company', name: 'InternalCompany', component: () => import('@/views/internal/Company.vue'),
        meta: { title: '入驻企业', icon: 'OfficeBuilding', perm: 'internal:company' } },
      { path: 'invite', name: 'InternalInvite', component: () => import('@/views/internal/Invite.vue'),
        meta: { title: '以商招商', icon: 'Promotion', perm: 'internal:invite' } }
    ]
  },
  {
    path: '/data',
    component: Layout,
    meta: { group: 'data', title: '数据管理', icon: 'DataAnalysis' },
    children: [
      { path: 'statistics', name: 'DataStatistics', component: () => import('@/views/data/Statistics.vue'),
        meta: { title: '数据统计', icon: 'TrendCharts', perm: 'data:statistics' } }
    ]
  },
  {
    path: '/system',
    component: Layout,
    meta: { group: 'system', title: '系统管理', icon: 'Setting' },
    children: [
      { path: 'department', name: 'SystemDepartment', component: () => import('@/views/system/Department.vue'),
        meta: { title: '部门管理', icon: 'Coordinate', perm: 'system:department' } },
      { path: 'user', name: 'SystemUser', component: () => import('@/views/system/User.vue'),
        meta: { title: '用户管理', icon: 'User', perm: 'system:user' } },
      { path: 'role', name: 'SystemRole', component: () => import('@/views/system/Role.vue'),
        meta: { title: '角色管理', icon: 'UserFilled', perm: 'system:role' } },
      { path: 'process', name: 'SystemProcess', component: () => import('@/views/system/Process.vue'),
        meta: { title: '流程管理', icon: 'SetUp', perm: 'system:process' } },
      { path: 'menu', name: 'SystemMenu', component: () => import('@/views/system/Menu.vue'),
        meta: { title: '菜单管理', icon: 'Menu', perm: 'system:menu' } },
      { path: 'log', name: 'SystemLog', component: () => import('@/views/system/Log.vue'),
        meta: { title: '日志管理', icon: 'List', perm: 'system:log' } }
    ]
  }
]

// 不进菜单的额外路由
export const extraRoutes = [
  {
    path: '/profile',
    component: Layout,
    meta: { hidden: true },
    children: [
      { path: '', name: 'Profile', component: () => import('@/views/dashboard/Profile.vue'),
        meta: { title: '个人中心' } }
    ]
  }
]

// 公开路由(无需登录)
export const publicRoutes = [
  { path: '/login', name: 'Login', component: () => import('@/views/login/Index.vue'),
    meta: { title: '登录', public: true } },
  { path: '/403', name: 'Forbidden', component: () => import('@/views/error/403.vue'),
    meta: { title: '无权限', public: true } },
  { path: '/:pathMatch(.*)*', name: 'NotFound', component: () => import('@/views/error/404.vue'),
    meta: { title: '页面不存在', public: true } }
]
