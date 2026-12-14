// MSW 种子数据 - 与小程序 mock-data 口径对齐
// 运行时由 lowdb 持久化到内存(浏览器用 localStorage adapter)
// 数据规模:每类 8-30 条,足够演示分页/筛选/CRUD

// 种子版本号:每次修改 seed 数据(增删字段/调整数据)时 +1
// db.js 据此判断 localStorage 旧数据是否过期,过期则自动重新播种,
// 免去演示者手动清缓存(否则新 seed 永远被旧持久化数据挡住)
export const SEED_VERSION = 2

function pad(n) { return n < 10 ? '0' + n : '' + n }
function dateStr(daysAgo) {
  const d = new Date(Date.now() - daysAgo * 86400000)
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}
function dateTimeStr(hoursAgo) {
  const d = new Date(Date.now() - hoursAgo * 3600000)
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
}

// 生成列表的小工具
function gen(count, fn) {
  return Array.from({ length: count }, (_, i) => fn(i + 1, i))
}

// 生成内联 SVG 横幅图(data-URI):演示用,无需真实图床/外网
// 深蓝→金渐变背景 + 标题文字,与法务区主色调一致
function bannerImage(title, i) {
  const grads = [
    ['#1A3A6E', '#2d5aa0'], ['#0f4c5c', '#2a7886'], ['#6b3fa0', '#9b6dd6'],
    ['#b8860b', '#d4af37'], ['#1f5f3f', '#3a8c63']
  ]
  const [c1, c2] = grads[i % grads.length]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
    </linearGradient></defs>
    <rect width="640" height="360" fill="url(#g)"/>
    <circle cx="540" cy="60" r="120" fill="rgba(255,255,255,0.06)"/>
    <circle cx="80" cy="320" r="90" fill="rgba(255,255,255,0.05)"/>
    <text x="40" y="180" font-family="-apple-system,'PingFang SC',sans-serif" font-size="38" font-weight="700" fill="#fff">${title}</text>
    <text x="40" y="222" font-family="-apple-system,'PingFang SC',sans-serif" font-size="18" fill="rgba(255,255,255,0.78)">合肥法务区 · 移动端首页轮播</text>
  </svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

export function buildSeed() {
  return {
    // ===== 运营管理 =====
    news: gen(18, (id, i) => ({
      id,
      title: ['合肥法务区正式启用打造长三角法务服务新高地', '2024年度法律服务机构入驻申请开放', '知识产权保护工作站揭牌仪式举行', '法务区举办企业合规建设专题培训', '长三角法律服务一体化论坛召开'][i % 5] + (i >= 5 ? '（' + id + '）' : ''),
      category: ['法务区动态', '行业新闻'][i % 2],
      status: ['published', 'draft', 'offline'][i % 3],
      top: i % 7 === 0,
      author: ['运营组', '宣传部', '综合办'][i % 3],
      views: 100 + id * 37,
      cover: '',
      summary: '这是第 ' + id + ' 条新闻动态的摘要内容,描述法务区相关工作进展与服务动态。',
      content: '<p>这是第 ' + id + ' 条新闻的正文内容。</p><p>合肥法务区持续推进法律服务体系建设。</p>',
      publishTime: dateTimeStr(id * 12),
      createTime: dateTimeStr(id * 12 + 2)
    })),

    notices: gen(12, (id, i) => ({
      id,
      title: ['系统维护通知', '办事大厅春节服务安排', '法律咨询窗口调整公告', '在线预约功能升级通知'][i % 4] + '（' + id + '）',
      type: ['办事通知', '系统公告'][i % 2],
      status: ['published', 'draft'][i % 2],
      top: i % 5 === 0,
      popup: i % 4 === 0,
      content: '第 ' + id + ' 条公告的详细内容说明。',
      publishTime: dateTimeStr(id * 8),
      createTime: dateTimeStr(id * 8 + 1)
    })),

    activities: gen(10, (id, i) => ({
      id,
      title: ['企业法律风险防控讲座', '知识产权保护宣传周', '劳动法律咨询日活动', '民法典普法宣传活动'][i % 4] + '（' + id + '）',
      status: ['报名中', '已结束', '未开始'][i % 3],
      location: ['法务区一号会议厅', '市民中心广场', '法务区报告厅'][i % 3],
      startTime: dateStr(-(id % 10)),
      endTime: dateStr(-(id % 10) + 1),
      enrollCount: 20 + id * 5,
      enrollLimit: 100,
      checkinCount: 10 + id * 3,
      satisfaction: (4 + (id % 10) / 10).toFixed(1),
      qrcode: '',
      desc: '第 ' + id + ' 场法务活动的详细介绍。',
      createTime: dateTimeStr(id * 24)
    })),

    banners: gen(5, (id, i) => ({
      id,
      title: ['法务区启用宣传图', '机构入驻招募', '知产保护工作站', '法律服务热线', '普法宣传'][i],
      image: bannerImage(['法务区启用宣传图', '机构入驻招募', '知产保护工作站', '法律服务热线', '普法宣传'][i], i),
      linkType: ['activity', 'policy', 'none'][i % 3],
      linkTarget: i % 3 === 0 ? '活动详情#' + id : (i % 3 === 1 ? '政策页面#' + id : ''),
      sort: id,
      status: 'active',
      createTime: dateStr(id * 3)
    })),

    // 站内消息推送台账:面向小程序用户群发系统通知/活动提醒
    // 状态机:draft 草稿 → scheduled 待发送(定时) → sent 已发送 / canceled 已取消
    messages: gen(20, (id, i) => {
      const title = ['系统升级维护通知', '新春法律咨询活动开启', '您有一条案件进度更新', '法律服务满意度回访', '新政策解读上线提醒', '会议室预约成功通知'][i % 6]
      const channelArr = ['system', 'sms', 'both']
      const audienceArr = ['all', 'role', 'custom']
      const audienceNameArr = ['全体用户', '指定角色', '自定义人群']
      const statusArr = ['draft', 'scheduled', 'sent', 'canceled']
      const si = id % 4
      const sent = si === 2
      const total = 1200 + id * 37
      return {
        id,
        msgNo: 'XX' + pad(id),
        title: title + (i >= 6 ? '（' + id + '）' : ''),
        content: '尊敬的用户,' + title + '。详情请进入小程序查看,如有疑问可联系法务区服务热线。',
        type: ['通知', '活动', '提醒', '回访'][i % 4],
        channel: channelArr[i % 3],
        channelName: ['站内信', '短信', '站内信+短信'][i % 3],
        audience: audienceArr[i % 3],
        audienceName: audienceNameArr[i % 3],
        audienceDetail: ['', '企业用户,个人用户', '近30天活跃用户'][i % 3],
        status: statusArr[si],
        statusName: ['草稿', '待发送', '已发送', '已取消'][si],
        sendType: si === 1 ? 'scheduled' : 'immediate',
        scheduledTime: si === 1 ? dateTimeStr(-(id % 5) * 24 - 6) : '',
        sentTime: sent ? dateTimeStr(id * 4) : '',
        totalCount: sent ? total : 0,
        readCount: sent ? Math.round(total * (0.4 + (id % 5) * 0.1)) : 0,
        timeline: [],
        createTime: dateTimeStr(id * 6)
      }
    }),

    dashboardMetrics: [
      { key: 'serviceCount', label: '累计服务人次', value: 128340, enabled: true },
      { key: 'caseCount', label: '案件办理量', value: 8642, enabled: true },
      { key: 'orgCount', label: '入驻机构数', value: 156, enabled: true },
      { key: 'expertCount', label: '专业人才数', value: 423, enabled: true }
    ],

    // ===== 资源管理 =====
    institutions: gen(15, (id, i) => ({
      id,
      name: ['安徽天禾律师事务所', '合肥仲裁委员会', '安徽国信公证处', '长三角调解中心', '合肥知识产权服务中心'][i % 5] + (i >= 5 ? id : ''),
      type: ['律师事务所', '仲裁机构', '公证处', '调解组织', '知产服务'][i % 5],
      intro: '第 ' + id + ' 家入驻机构,提供专业法律服务。',
      qualification: '司法局核准 [' + (2015 + i % 9) + '] 第 ' + id + ' 号',
      serviceScope: '诉讼代理、法律顾问、合同审查',
      feeStandard: '按件计费 / 年度顾问',
      staffCount: 5 + id,
      sort: id,
      status: ['active', 'inactive'][i % 5 === 0 ? 1 : 0],
      top: i % 6 === 0,
      createTime: dateStr(id * 5)
    })),

    staff: gen(20, (id, i) => ({
      id,
      institutionId: (i % 15) + 1,
      name: ['张明', '李华', '王芳', '刘强', '陈静', '赵磊'][i % 6] + (i >= 6 ? id : ''),
      title: ['主任律师', '合伙人', '仲裁员', '公证员', '调解员'][i % 5],
      field: ['公司法', '知识产权', '劳动争议', '婚姻家事', '合同纠纷'][i % 5],
      years: 3 + (id % 20),
      sort: id,
      status: ['active', 'inactive'][i % 6 === 0 ? 1 : 0],
      top: i % 8 === 0
    })),

    windows: gen(8, (id, i) => ({
      id,
      code: 'W' + pad(id),
      name: ['综合服务窗口', '仲裁服务窗口', '公证服务窗口', '调解服务窗口', '法律咨询窗口'][i % 5] + (i >= 5 ? id : ''),
      service: '业务咨询、材料受理',
      manager: ['周伟', '吴敏', '郑涛'][i % 3],
      phone: '0551-6299000' + id,
      status: ['open', 'paused'][i % 4 === 0 ? 1 : 0],
      sort: id
    })),

    talents: gen(24, (id, i) => ({
      id,
      name: ['孙律师', '钱仲裁', '周公证', '吴调解', '郑专家'][i % 5] + id,
      category: ['lawyer', 'arbitrator', 'notary', 'mediator', 'expert'][i % 5],
      categoryName: ['律师', '仲裁员', '公证员', '调解员', '专家'][i % 5],
      field: ['公司法', '知识产权', '劳动争议', '婚姻家事', '合同纠纷', '刑事辩护'][i % 6],
      years: 5 + (id % 25),
      cases: 10 + id * 2,
      org: '安徽天禾律师事务所',
      status: ['active', 'inactive'][i % 7 === 0 ? 1 : 0],
      top: i % 9 === 0,
      createTime: dateStr(id * 4)
    })),

    cases: gen(16, (id, i) => ({
      id,
      title: ['某科技公司商标侵权案', '建设工程合同纠纷调解案', '劳动争议仲裁典型案例', '股权转让纠纷诉讼案'][i % 4] + '（' + id + '）',
      category: ['知识产权', '合同纠纷', '劳动争议', '公司法'][i % 4],
      tags: ['典型案例', '调解成功', '胜诉'].slice(0, (id % 3) + 1),
      summary: '第 ' + id + ' 个公开案例的案情摘要。',
      content: '<p>案件详细内容...</p>',
      status: ['published', 'offline'][i % 5 === 0 ? 1 : 0],
      top: i % 7 === 0,
      views: 50 + id * 23,
      createTime: dateStr(id * 6)
    })),

    policies: gen(20, (id, i) => ({
      id,
      title: ['优化营商环境条例', '知识产权保护办法', '中小企业促进法实施细则', '法律援助条例'][i % 4] + '（' + id + '）',
      level: ['国家', '省', '市', '法务区'][i % 4],
      tags: ['营商环境', '知识产权', '中小企业'].slice(0, (id % 3) + 1),
      interpretation: '第 ' + id + ' 条政策的解读说明。',
      guide: '办事指南:准备材料 → 提交申请 → 受理审核。',
      content: '<p>政策原文...</p>',
      status: 'published',
      publishTime: dateStr(id * 9),
      createTime: dateStr(id * 9 + 1)
    })),

    // ===== 服务管理 =====
    workorders: gen(30, (id, i) => ({
      id,
      orderNo: 'GD' + dateStr(0).replace(/-/g, '') + pad(id),
      type: ['咨询类', '调解类'][i % 2],
      title: ['企业法律咨询', '劳动纠纷调解', '合同审查咨询', '知产维权调解'][i % 4] + '工单',
      applicant: ['张先生', '李女士', '王经理', '某公司'][i % 4],
      phone: '138' + pad(id) + '0000' + pad(id),
      status: ['pending', 'accepted', 'assigned', 'processing', 'completed'][i % 5],
      priority: ['high', 'medium', 'low'][i % 3],
      handler: i % 5 === 0 ? '' : ['周伟', '吴敏', '郑涛'][i % 3],
      content: '第 ' + id + ' 个工单的诉求内容描述。',
      createTime: dateTimeStr(id * 6),
      records: []
    })),

    appointments: gen(25, (id, i) => ({
      id,
      appNo: 'YY' + pad(id),
      service: ['仲裁咨询', '公证办理', '法律咨询', '调解申请'][i % 4],
      applicant: ['赵先生', '钱女士', '孙经理'][i % 3] + id,
      phone: '139' + pad(id) + '1111' + pad(id),
      appointTime: dateTimeStr(-(id % 15) * 24),
      status: ['pending', 'completed', 'rejected', 'changed'][i % 4],
      remark: '',
      createTime: dateTimeStr(id * 5)
    })),

    applications: gen(18, (id, i) => ({
      id,
      appNo: 'DJ' + pad(id),
      company: ['某科技公司', '某制造企业', '某贸易公司'][i % 3] + id,
      contact: ['张总', '李经理', '王主管'][i % 3],
      phone: '137' + pad(id) + '2222' + pad(id),
      intent: ['法律顾问对接', '知产服务对接', '合规咨询对接'][i % 3],
      status: ['pending', 'processing', 'completed'][i % 3],
      result: i % 3 === 2 ? '已成功对接' : '',
      createTime: dateStr(id * 4)
    })),

    businesses: gen(22, (id, i) => ({
      id,
      bizNo: 'YW' + pad(id),
      type: ['仲裁申请', '公证办理', '调解受理', '法律援助'][i % 4],
      applicant: ['企业用户' + id, '个人用户' + id][i % 2],
      status: ['processing', 'completed'][i % 2],
      progress: (i % 2 === 0) ? '受理中' : '已办结',
      result: i % 2 === 1 ? '办理完成' : '',
      createTime: dateStr(id * 3),
      records: []
    })),

    consults: gen(28, (id, i) => ({
      id,
      user: ['用户' + id],
      nickname: ['法律小白', '创业者', '打工人', '企业主'][i % 4] + id,
      question: ['劳动合同到期不续签有补偿吗?', '商标注册流程是什么?', '房屋租赁纠纷怎么处理?', '公司股权如何分配?'][i % 4],
      status: ['pending', 'replied'][i % 2],
      reply: i % 2 === 1 ? '您好,根据相关法律规定...' : '',
      top: i % 9 === 0,
      createTime: dateTimeStr(id * 4)
    })),

    feedbacks: gen(16, (id, i) => ({
      id,
      fbNo: 'FK' + pad(id),
      type: ['投诉', '建议', '咨询', '求助'][i % 4],
      title: ['服务态度反馈', '功能改进建议', '办理流程咨询'][i % 3] + id,
      content: '第 ' + id + ' 条诉求的具体内容。',
      department: ['综合办', '仲裁科', '公证科', '调解科'][i % 4],
      status: ['pending', 'assigned', 'processing', 'completed'][i % 4],
      reply: '',
      createTime: dateTimeStr(id * 7)
    })),

    evaluations: gen(20, (id, i) => ({
      id,
      target: ['天禾律所', '仲裁委', '国信公证', '调解中心'][i % 4],
      targetType: ['机构服务', '人员服务', '配套服务'][i % 3],
      level: ['good', 'medium', 'bad'][i % 3 === 2 && id % 7 === 0 ? 2 : (i % 3 === 1 ? 1 : 0)],
      score: [5, 4, 2][i % 3],
      content: ['服务很专业,满意', '整体不错', '响应较慢,需改进'][i % 3],
      user: '用户' + id,
      reply: '',
      createTime: dateTimeStr(id * 5)
    })),

    // ===== 工具管理 =====
    contractReviews: gen(15, (id, i) => ({
      id,
      user: '用户' + id,
      fileName: ['采购合同', '租赁合同', '劳动合同', '服务协议'][i % 4] + '_v' + id + '.docx',
      riskLevel: ['high', 'medium', 'low'][i % 3],
      riskCount: id % 8,
      chargeMode: ['免费', '收费'][i % 2],
      amount: i % 2 === 1 ? (id * 50) : 0,
      status: ['completed', 'processing'][i % 2],
      createTime: dateTimeStr(id * 6)
    })),

    contractTemplates: gen(18, (id, i) => ({
      id,
      name: ['劳动合同', '租赁合同', '采购合同', '股权转让协议', '保密协议'][i % 5] + '模板' + id,
      category: ['人事', '商务', '采购', '股权', '通用'][i % 5],
      format: ['docx', 'pdf'][i % 2],
      downloads: id * 13,
      uploader: '运营组',
      createTime: dateStr(id * 4)
    })),

    documentTemplates: gen(16, (id, i) => ({
      id,
      name: ['起诉状', '答辩状', '仲裁申请书', '调解协议书'][i % 4] + '模板' + id,
      category: ['诉讼', '仲裁', '调解', '公证'][i % 4],
      format: ['docx', 'pdf'][i % 2],
      downloads: id * 9,
      uploader: '运营组',
      createTime: dateStr(id * 5)
    })),

    // ===== 内部管理 =====
    venues: gen(10, (id, i) => ({
      id,
      name: ['一号会议室', '二号会议室', '报告厅', '洽谈室', '健身房'][i % 5] + (i >= 5 ? id : ''),
      type: ['会议室', '场地', '健身'][i % 3],
      capacity: 10 + id * 5,
      openTime: '08:00-22:00',
      feePlan: i % 2 === 0 ? '免费' : (id * 50) + '元/时',
      status: ['active', 'inactive'][i % 6 === 0 ? 1 : 0],
      usage: id * 7 % 100
    })),

    venueBookings: gen(15, (id, i) => ({
      id,
      venueId: (i % 10) + 1,
      venueName: ['一号会议室', '二号会议室', '报告厅'][i % 3],
      applicant: '企业' + id,
      date: dateStr(-(id % 10)),
      timeSlot: ['09:00-11:00', '14:00-16:00', '16:00-18:00'][i % 3],
      status: ['pending', 'approved', 'rejected'][i % 3],
      createTime: dateTimeStr(id * 5)
    })),

    coops: gen(12, (id, i) => ({
      id,
      title: ['联合普法活动', '校企合作论坛', '行业交流会'][i % 3] + id,
      partner: ['某大学法学院', '某行业协会', '某律所联盟'][i % 3],
      status: ['pending', 'approved', 'archived'][i % 3],
      attachments: id % 3,
      createTime: dateStr(id * 6)
    })),

    visitors: gen(18, (id, i) => ({
      id,
      name: ['访客' + id],
      company: ['某公司', '某单位', '个人'][i % 3],
      phone: '136' + pad(id) + '3333' + pad(id),
      visitTime: dateTimeStr(-(id % 12) * 24),
      accessType: ['门禁', '梯控', '门禁+梯控'][i % 3],
      status: ['pending', 'approved', 'rejected'][i % 3],
      host: ['周伟', '吴敏'][i % 2],
      createTime: dateTimeStr(id * 4)
    })),

    parkingCoupons: gen(20, (id, i) => ({
      id,
      plate: '皖A' + pad(id) + 'B' + (id % 10) + (id % 9),
      user: '用户' + id,
      type: ['临时停车券', '月卡', '访客券'][i % 3],
      amount: [10, 200, 0][i % 3],
      status: ['pending', 'approved', 'used'][i % 3],
      applyTime: dateTimeStr(id * 5),
      createTime: dateTimeStr(id * 5)
    })),

    parkingSpaces: gen(12, (id, i) => ({
      id,
      code: 'P' + pad(id),
      area: ['A区', 'B区', 'C区'][i % 3],
      type: ['固定', '临时', '充电'][i % 3],
      status: ['空闲', '占用'][i % 2],
      owner: i % 2 === 0 ? '' : '企业' + id
    })),

    repairs: gen(18, (id, i) => ({
      id,
      repairNo: 'BX' + pad(id),
      title: ['空调维修', '电路检修', '门锁更换', '管道疏通'][i % 4] + id,
      location: ['A栋' + id + '室', 'B栋' + id + '室', '公共区域'][i % 3],
      reporter: '企业' + id,
      step: (id % 7) + 1,
      stepName: ['待确认', '已审核', '已分派', '维修中', '待验收', '已验收', '已关闭'][(id % 7)],
      handler: i % 5 === 0 ? '' : ['维修一组', '维修二组'][i % 2],
      status: ['processing', 'completed'][i % 7 >= 5 ? 1 : 0],
      createTime: dateTimeStr(id * 6),
      records: []
    })),

    rents: gen(15, (id, i) => ({
      id,
      company: ['某科技', '某贸易', '某咨询'][i % 3] + '公司' + id,
      room: pad(id) + '室',
      type: ['租金', '水费', '电费', '物业费'][i % 4],
      amount: 1000 + id * 500,
      period: dateStr(30).slice(0, 7),
      status: ['未缴', '已通知', '已缴'][i % 3],
      dueDate: dateStr(-(id % 20)),
      createTime: dateStr(id * 3)
    })),

    companies: gen(20, (id, i) => ({
      id,
      name: ['某科技有限公司', '某贸易有限公司', '某咨询服务公司', '某制造企业'][i % 4] + id,
      account: 'company' + pad(id),
      creditCode: '91340100' + pad(id) + 'MA' + id + 'X',
      contact: ['张总', '李经理'][i % 2],
      phone: '135' + pad(id) + '4444' + pad(id),
      room: pad(id) + '室',
      status: ['active', 'inactive', 'moved'][i % 8 === 0 ? 2 : (i % 7 === 0 ? 1 : 0)],
      createTime: dateStr(id * 8)
    })),

    invites: gen(16, (id, i) => ({
      id,
      company: ['某拟入驻科技公司', '某意向贸易企业', '某咨询机构'][i % 3] + id,
      recommender: ['企业' + id, '机构' + id][i % 2],
      stage: ['talking', 'signed', 'settled'][i % 3],
      stageName: ['在谈', '签约', '入驻'][i % 3],
      contact: ['王总', '赵经理'][i % 2],
      phone: '134' + pad(id) + '5555' + pad(id),
      records: [],
      status: ['pending', 'approved'][i % 2],
      createTime: dateStr(id * 7)
    })),

    // ===== 系统管理 =====
    departments: [
      { id: 1, name: '法务区管委会', parentId: 0, level: 1, manager: '主任', sort: 1 },
      { id: 2, name: '综合办公室', parentId: 1, level: 2, manager: '周伟', sort: 1 },
      { id: 3, name: '运营管理部', parentId: 1, level: 2, manager: '吴敏', sort: 2 },
      { id: 4, name: '仲裁服务科', parentId: 3, level: 3, manager: '郑涛', sort: 1 },
      { id: 5, name: '公证服务科', parentId: 3, level: 3, manager: '孙丽', sort: 2 },
      { id: 6, name: '调解服务科', parentId: 3, level: 3, manager: '钱军', sort: 3 },
      { id: 7, name: '技术保障部', parentId: 1, level: 2, manager: '李华', sort: 3 }
    ],

    users: gen(15, (id, i) => ({
      id,
      username: ['admin', 'operator', 'viewer'][i % 3] + (id > 3 ? id : ''),
      name: ['系统管理员', '运营专员', '查看专员'][i % 3] + (id > 3 ? id : ''),
      deptId: (i % 7) + 1,
      deptName: ['综合办公室', '运营管理部', '仲裁服务科'][i % 3],
      phone: '188' + pad(id) + '6666' + pad(id),
      email: 'user' + id + '@hefei-legal.gov.cn',
      roleIds: [(i % 4) + 1],
      roleCode: ['super_admin', 'admin', 'operator', 'viewer'][i % 4],
      roleName: ['超级管理员', '管理员', '运营人员', '查看者'][i % 4],
      // id=1 为 admin,固定启用;其余按规律(每 6 个一个停用)
      status: id === 1 ? 'active' : (['active', 'inactive'][i % 6 === 0 ? 1 : 0]),
      lastLogin: dateTimeStr(id * 3),
      createTime: dateStr(id * 10)
    })),

    roles: [
      { id: 1, name: '超级管理员', code: 'super_admin', dataScope: '全部', remark: '拥有所有权限', perms: ['*'], status: 'active', createTime: dateStr(100) },
      { id: 2, name: '管理员', code: 'admin', dataScope: '本部门及以下', remark: '管理大部分功能', perms: ['operation:*', 'resource:*', 'service:*'], status: 'active', createTime: dateStr(90) },
      { id: 3, name: '运营人员', code: 'operator', dataScope: '本部门', remark: '负责日常运营', perms: ['operation:*', 'service:consult', 'service:feedback'], status: 'active', createTime: dateStr(80) },
      { id: 4, name: '查看者', code: 'viewer', dataScope: '仅本人', remark: '只读权限', perms: ['dashboard:view'], status: 'active', createTime: dateStr(70) }
    ],

    processes: gen(8, (id, i) => ({
      id,
      name: ['合同审批流程', '请假审批流程', '采购审批流程', '入驻审批流程'][i % 4] + id,
      bizType: ['合同', '行政', '采购', '入驻'][i % 4],
      nodeCount: 2 + (id % 4),
      status: ['active', 'draft'][i % 2],
      createTime: dateStr(id * 12)
    })),

    menus: [
      { id: 1, name: '工作台', path: '/dashboard', icon: 'Odometer', sort: 1, type: 'menu', perm: 'dashboard:view', parentId: 0 },
      { id: 2, name: '运营管理', path: '/operation', icon: 'Promotion', sort: 2, type: 'dir', perm: '', parentId: 0 },
      { id: 3, name: '资源管理', path: '/resource', icon: 'OfficeBuilding', sort: 3, type: 'dir', perm: '', parentId: 0 },
      { id: 4, name: '服务管理', path: '/service', icon: 'Service', sort: 4, type: 'dir', perm: '', parentId: 0 },
      { id: 5, name: '工具管理', path: '/tools', icon: 'Tools', sort: 5, type: 'dir', perm: '', parentId: 0 },
      { id: 6, name: '内部管理', path: '/internal', icon: 'School', sort: 6, type: 'dir', perm: '', parentId: 0 },
      { id: 7, name: '数据统计', path: '/data', icon: 'TrendCharts', sort: 7, type: 'menu', perm: 'data:view', parentId: 0 },
      { id: 8, name: '系统管理', path: '/system', icon: 'Setting', sort: 8, type: 'dir', perm: '', parentId: 0 }
    ],

    // ===== 智能咨询模板管理 =====
    consultTemplates: gen(12, (id, i) => ({
      id,
      question: ['劳动合同纠纷如何处理?', '商标注册流程是什么?', '房屋租赁合同注意事项', '公司股权分配原则', '知识产权保护途径', '合同违约责任认定'][i % 6],
      answer: '这是第 ' + id + ' 条模板的标准回答。根据相关法律规定...',
      category: ['劳动法', '知识产权', '房产法', '公司法'][i % 4],
      keywords: ['劳动合同,解除,赔偿', '商标,注册,流程', '租赁,合同,注意事项'][i % 3],
      useCount: 10 + id * 5,
      status: ['active', 'inactive'][i % 8 === 0 ? 1 : 0],
      transferHuman: i % 5 === 0,
      sort: id,
      createTime: dateStr(id * 4)
    })),

    // ===== 智能咨询-转人工配置(单例,id=1) =====
    transferHumanConfig: [{
      id: 1,
      // 总开关
      enabled: true,
      // 触发条件
      triggerOnNoMatch: true,           // 无匹配时自动转人工
      noMatchThreshold: 3,              // 连续 N 次无匹配后触发
      triggerOnNegativeFeedback: true,  // 用户反馈不满意后触发
      // 强制关键词:命中即转人工(逗号分隔)
      forceKeywords: '投诉,紧急,人工,客服,复杂,起诉,维权,赔偿争议',
      // 工作时间
      workingHours: {
        enabled: true,
        startTime: '09:00',
        endTime: '18:00',
        workdays: [1, 2, 3, 4, 5]       // 1-7 对应周一到周日
      },
      // 客服分组路由(按模板分类自动派单)
      customerGroups: [
        { id: 1, name: '劳动法专员', categories: ['劳动法'], onlineCount: 3, totalCount: 5 },
        { id: 2, name: '合同法专员', categories: ['合同法', '房产法'], onlineCount: 2, totalCount: 4 },
        { id: 3, name: '知识产权专员', categories: ['知识产权'], onlineCount: 2, totalCount: 3 },
        { id: 4, name: '通用客服', categories: ['公司法', '其他'], onlineCount: 4, totalCount: 6 }
      ],
      // 提示语配置
      transferTip: '正在为您转接人工客服,请稍候...',
      offlineTip: '当前为非工作时间(工作日 9:00-18:00),您可留言或明日再来咨询,我们会尽快回复。',
      queueTip: '当前排队人数较多,预计等待 {n} 分钟,您可选择留言或继续 AI 咨询。',
      noAgentTip: '抱歉,当前所有客服都在忙,请稍后再试或留言。',
      // 数据统计(只读展示)
      stats: {
        todayTransfers: 18,             // 今日转人工次数
        todayResolved: 15,              // 今日已解决
        avgResponseTime: 45,            // 平均响应时间(秒)
        satisfactionRate: 92            // 满意度(%)
      },
      updateTime: dateTimeStr(2)
    }],

    // ===== AI 咨询-限次配置(单例) =====
    aiConsultQuota: [{
      id: 1,
      dailyLimit: 10,
      monthlyLimit: 50,
      overLimitTip: '您今日的 AI 咨询次数已用完,请明天再来或联系人工客服。感谢您的理解与支持!',
      updateTime: dateTimeStr(5)
    }],

    // ===== 租金催缴通知单 =====
    // ===== 租金催缴通知单(从合同自动生成 + 手动添加,展示完整生命周期) =====
    rentNotices: (() => {
      const notices = []
      let id = 1

      // 围绕"今天"动态生成账期,让演示时间表始终鲜活(不会因为时间推移全部逾期标红)
      // off = 相对当前账期起点的月偏移(负=过去期,0=当期,正=未来期)
      const DUE_OFFSET = 5      // 缴费截止日 = 账期开始前 5 天
      const periodStartDate = (off) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + off); return d }
      const fmtD = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
      const periodLabel = (off, cycle) => {
        const s = periodStartDate(off)
        const startStr = s.getFullYear() + '-' + pad(s.getMonth() + 1)
        if (cycle === 1) return startStr
        const e = periodStartDate(off + cycle - 1)
        return startStr + ' ~ ' + e.getFullYear() + '-' + pad(e.getMonth() + 1)
      }
      const dueOf = (off) => { const d = periodStartDate(off); d.setDate(d.getDate() - DUE_OFFSET); return fmtD(d) }
      const noticeOf = (off) => { const d = periodStartDate(off); d.setDate(d.getDate() - DUE_OFFSET - 3); return fmtD(d) }

      // === 来自合同自动生成的多期缴费时间表(前 6 份合同) ===
      // 每份合同按"租期 × 付款周期"展开多期,状态串成完整缴费时间线:
      // 早期账期已缴 → 上一期已读 → 当期待缴(部分逾期催缴),贴近真实运营场景
      const contractsForDemo = [
        // 合同1: 安徽天禾律所(季付)—— 4 期完整时间线,缴费记录良好
        { cid: 1, cno: 'HT202401001', company: '安徽天禾律师事务所', room: 'A101', monthlyRent: 12000, monthlyProperty: 1680, cycle: 3,
          plan: [
            { off: -9, status: '已缴', push: 'sent' },
            { off: -6, status: '已缴', push: 'sent' },
            { off: -3, status: '已读', push: 'sent' },
            { off: 0, status: '未读', push: 'sent' },
            { off: 3, status: '未读', push: 'pending' }
          ]
        },
        // 合同2: 北京盈科(合肥)(季付)—— 当期尚未推送(待推送)
        { cid: 2, cno: 'HT202401002', company: '北京盈科(合肥)律师事务所', room: 'A102', monthlyRent: 16500, monthlyProperty: 2200, cycle: 3,
          plan: [
            { off: -6, status: '已缴', push: 'sent' },
            { off: -3, status: '已缴', push: 'sent' },
            { off: 0, status: '未读', push: 'pending' },
            { off: 3, status: '未读', push: 'pending' }
          ]
        },
        // 合同3: 安徽国信公证处(月付)—— 含 1 期已推送但逾期未缴(典型催缴对象)
        { cid: 3, cno: 'HT202401003', company: '安徽国信公证处', room: 'B201', monthlyRent: 7600, monthlyProperty: 950, cycle: 1,
          plan: [
            { off: -3, status: '已缴', push: 'sent' },
            { off: -2, status: '已缴', push: 'sent' },
            { off: -1, status: '已读', push: 'sent' },
            { off: 0, status: '未读', push: 'sent' }
          ]
        },
        // 合同4: 长三角调解中心(半年付)—— 上期已缴,当期已推送待缴
        { cid: 4, cno: 'HT202401004', company: '长三角调解中心', room: 'B202', monthlyRent: 8800, monthlyProperty: 1100, cycle: 6,
          plan: [
            { off: -6, status: '已缴', push: 'sent' },
            { off: 0, status: '未读', push: 'sent' }
          ]
        },
        // 合同5: 合肥仲裁委员会(年付)—— 首期待推送
        { cid: 5, cno: 'HT202401005', company: '合肥仲裁委员会', room: 'C301', monthlyRent: 21000, monthlyProperty: 2800, cycle: 12,
          plan: [
            { off: 0, status: '未读', push: 'pending' }
          ]
        },
        // 合同6: 安徽君辉律所(季付)—— 上期已缴,当期已推送
        { cid: 6, cno: 'HT202402001', company: '安徽君辉律师事务所', room: 'A201', monthlyRent: 10500, monthlyProperty: 1500, cycle: 3,
          plan: [
            { off: -3, status: '已缴', push: 'sent' },
            { off: 0, status: '未读', push: 'sent' }
          ]
        }
      ]

      contractsForDemo.forEach((c) => {
        c.plan.forEach((p, idx) => {
          const period = periodLabel(p.off, c.cycle)
          const due = dueOf(p.off)
          const notice = noticeOf(p.off)
          const pushTime = p.push === 'sent' ? notice + ' 09:15' : ''
          const base = {
            contractId: c.cid, contractNo: c.cno, company: c.company, room: c.room,
            period, dueDate: due, noticeDate: notice,
            status: p.status, pushStatus: p.push, pushTime,
            remark: '由合同 ' + c.cno + ' 自动生成 第' + (idx + 1) + '期',
            createTime: notice + ' 08:30:00'
          }
          // 租金通知单
          notices.push({
            ...base, id: id++,
            noticeNo: 'RN' + dateStr(0).replace(/-/g, '').slice(2) + '-' + pad(c.cid) + '-' + pad(idx + 1) + 'R',
            type: '租金催缴', amount: c.monthlyRent * c.cycle
          })
          // 物业费通知单
          notices.push({
            ...base, id: id++,
            noticeNo: 'RN' + dateStr(0).replace(/-/g, '').slice(2) + '-' + pad(c.cid) + '-' + pad(idx + 1) + 'P',
            type: '物业费催缴', amount: c.monthlyProperty * c.cycle
          })
        })
      })

      // === 手动添加的水电费通知单(不关联合同,10 条) ===
      for (let i = 1; i <= 10; i++) {
        // 水费
        notices.push({
          id: id++,
          noticeNo: 'RN' + dateStr(0).replace(/-/g, '').slice(2) + pad(id),
          contractId: null,
          contractNo: '',
          company: ['某科技公司', '某贸易公司', '某咨询公司'][i % 3] + (i < 4 ? i : ''),
          room: pad(i) + '室',
          type: '水费催缴',
          amount: 280 + i * 60,
          period: dateStr(30).slice(0, 7),
          dueDate: dateStr(-(i % 18)),
          noticeDate: dateStr(i + 3),
          status: ['未读', '已读', '已缴'][i % 3],
          pushStatus: ['pending', 'sent'][i % 2],
          pushTime: i % 2 === 0 ? '' : dateTimeStr(i * 6 + 50),
          remark: i % 5 === 0 ? '本月用量较高,请核对' : '',
          createTime: dateTimeStr(i * 6 + 60)
        })

        // 电费
        if (i <= 8) {
          notices.push({
            id: id++,
            noticeNo: 'RN' + dateStr(0).replace(/-/g, '').slice(2) + pad(id),
            contractId: null,
            contractNo: '',
            company: ['某科技公司', '某贸易公司', '某咨询公司'][i % 3] + (i < 4 ? i : ''),
            room: pad(i) + '室',
            type: '电费催缴',
            amount: 420 + i * 95,
            period: dateStr(30).slice(0, 7),
            dueDate: dateStr(-(i % 20)),
            noticeDate: dateStr(i + 4),
            status: ['未读', '已读', '已缴'][i % 3],
            pushStatus: ['pending', 'sent'][i % 2],
            pushTime: i % 2 === 0 ? '' : dateTimeStr(i * 6 + 45),
            remark: i % 4 === 0 ? '空调用电较多' : '',
            createTime: dateTimeStr(i * 6 + 55)
          })
        }
      }

      return notices
    })(),

    // ===== 入驻单位合同(用于自动生成租金时间表) =====
    contracts: [
      {
        id: 1, contractNo: 'HT202401001', company: '安徽天禾律师事务所', room: 'A101',
        area: 168, startDate: '2024-03-01', endDate: '2027-02-28',
        monthlyRent: 12000, monthlyProperty: 1680, paymentCycle: 'quarterly',
        depositAmount: 36000, contactPerson: '张律师', phone: '13800001001',
        status: 'active', noticeGenerated: false, createTime: '2024-02-25'
      },
      {
        id: 2, contractNo: 'HT202401002', company: '北京盈科(合肥)律师事务所', room: 'A102',
        area: 220, startDate: '2024-04-01', endDate: '2027-03-31',
        monthlyRent: 16500, monthlyProperty: 2200, paymentCycle: 'quarterly',
        depositAmount: 49500, contactPerson: '李主任', phone: '13800001002',
        status: 'active', noticeGenerated: true, createTime: '2024-03-20'
      },
      {
        id: 3, contractNo: 'HT202401003', company: '安徽国信公证处', room: 'B201',
        area: 95, startDate: '2024-05-15', endDate: '2026-05-14',
        monthlyRent: 7600, monthlyProperty: 950, paymentCycle: 'monthly',
        depositAmount: 15200, contactPerson: '王公证员', phone: '13800001003',
        status: 'active', noticeGenerated: false, createTime: '2024-05-10'
      },
      {
        id: 4, contractNo: 'HT202401004', company: '长三角调解中心', room: 'B202',
        area: 110, startDate: '2024-06-01', endDate: '2027-05-31',
        monthlyRent: 8800, monthlyProperty: 1100, paymentCycle: 'semiAnnual',
        depositAmount: 26400, contactPerson: '赵主任', phone: '13800001004',
        status: 'active', noticeGenerated: false, createTime: '2024-05-28'
      },
      {
        id: 5, contractNo: 'HT202401005', company: '合肥仲裁委员会', room: 'C301',
        area: 280, startDate: '2024-07-01', endDate: '2029-06-30',
        monthlyRent: 21000, monthlyProperty: 2800, paymentCycle: 'annual',
        depositAmount: 63000, contactPerson: '孙秘书长', phone: '13800001005',
        status: 'active', noticeGenerated: false, createTime: '2024-06-25'
      },
      {
        id: 6, contractNo: 'HT202402001', company: '安徽君辉律师事务所', room: 'A201',
        area: 150, startDate: '2024-08-01', endDate: '2027-07-31',
        monthlyRent: 10500, monthlyProperty: 1500, paymentCycle: 'quarterly',
        depositAmount: 31500, contactPerson: '陈律师', phone: '13800001006',
        status: 'active', noticeGenerated: false, createTime: '2024-07-25'
      },
      {
        id: 7, contractNo: 'HT202402002', company: '安徽承义律师事务所', room: 'A202',
        area: 130, startDate: '2024-09-01', endDate: '2026-08-31',
        monthlyRent: 9100, monthlyProperty: 1300, paymentCycle: 'monthly',
        depositAmount: 18200, contactPerson: '吴主任', phone: '13800001007',
        status: 'active', noticeGenerated: false, createTime: '2024-08-28'
      },
      {
        id: 8, contractNo: 'HT202403001', company: '安徽弘毅司法鉴定所', room: 'B301',
        area: 85, startDate: '2024-10-01', endDate: '2026-09-30',
        monthlyRent: 6800, monthlyProperty: 850, paymentCycle: 'semiAnnual',
        depositAmount: 13600, contactPerson: '周鉴定师', phone: '13800001008',
        status: 'active', noticeGenerated: false, createTime: '2024-09-26'
      }
    ],

    // ===== 案件委托全流程 =====
    caseDelegations: gen(20, (id, i) => {
      const statusIdx = id % 6
      const status = ['pending', 'approved', 'assigned', 'processing', 'completed', 'rejected'][statusIdx]
      const lawyer = ['律师张三', '律师李四'][i % 2]
      const org = ['天禾律所', '国信公证处'][i % 2]
      const baseTime = id * 6

      // 根据状态生成对应的办理记录时间线
      let progressLog = []

      // 所有案件都有创建记录
      progressLog.push({
        time: dateTimeStr(baseTime),
        text: '委托申请已提交，等待平台审核'
      })

      // 已驳回：仅审核驳回
      if (status === 'rejected') {
        progressLog.push({
          time: dateTimeStr(baseTime - 4),
          text: '审核驳回：材料不全，请补充完整的证据材料后重新提交'
        })
      }

      // 已通过及后续状态：审核通过
      if (['approved', 'assigned', 'processing', 'completed'].includes(status)) {
        progressLog.push({
          time: dateTimeStr(baseTime - 5),
          text: '审核通过：材料齐全，准予受理'
        })
      }

      // 已分派及后续状态：分派记录
      if (['assigned', 'processing', 'completed'].includes(status)) {
        progressLog.push({
          time: dateTimeStr(baseTime - 4),
          text: `已分派至${org} / ${lawyer}，承办律师将尽快联系您`
        })
      }

      // 办理中和已完成：多条进度更新
      if (['processing', 'completed'].includes(status)) {
        progressLog.push({
          time: dateTimeStr(baseTime - 3),
          text: '进度更新至 20%：已与委托人电话沟通，了解案情详细情况'
        })
        progressLog.push({
          time: dateTimeStr(baseTime - 2.5),
          text: '进度更新至 40%：案情分析完成，已制定初步诉讼策略'
        })
        progressLog.push({
          time: dateTimeStr(baseTime - 2),
          text: '进度更新至 60%：相关证据材料已整理，正在准备起诉状'
        })
      }

      // 已完成：结案记录
      if (status === 'completed') {
        progressLog.push({
          time: dateTimeStr(baseTime - 1.5),
          text: '进度更新至 80%：诉讼材料已提交法院，等待开庭通知'
        })
        progressLog.push({
          time: dateTimeStr(baseTime - 1),
          text: '进度更新至 100%：案件已办结，判决结果已告知委托人，相关材料已归档'
        })
      }

      return {
        id,
        caseNo: 'CD' + dateStr(0).replace(/-/g, '').slice(2) + pad(id),
        applicant: ['企业用户' + id, '个人用户' + id][i % 2],
        phone: '138' + pad(id) + '7777' + pad(id),
        caseType: ['民事诉讼', '刑事辩护', '行政诉讼', '仲裁代理'][i % 4],
        caseDesc: ['涉及劳动合同纠纷，要求赔偿经济损失并支付拖欠工资', '涉嫌经济犯罪辩护，需要提供法律援助及出庭辩护', '对行政处罚决定不服，申请行政复议或提起行政诉讼', '商业合同争议，申请仲裁解决纠纷'][i % 4] + `（案件编号${id}）`,
        attachments: i % 3 === 0 ? '证据材料' + id + '.pdf, 身份证明.jpg' : i % 3 === 1 ? '合同扫描件' + id + '.pdf' : '',
        status,
        statusName: ['待审核', '已通过', '已分派', '办理中', '已完成', '已驳回'][statusIdx],
        assignedTo: statusIdx >= 2 ? lawyer : '',
        assignedOrg: statusIdx >= 2 ? org : '',
        reviewRemark: statusIdx === 5 ? '材料不全，请补充完整的证据材料' : statusIdx >= 1 ? '审核通过，材料齐全' : '',
        progress: statusIdx === 0 ? 0 : statusIdx === 1 ? 0 : statusIdx === 2 ? 20 : statusIdx === 3 ? 60 : statusIdx === 4 ? 100 : 0,
        progressLog,
        createTime: dateTimeStr(baseTime)
      }
    }),

    logs: gen(30, (id, i) => ({
      id,
      type: ['operation', 'system', 'error'][i % 3],
      typeName: ['操作日志', '系统日志', '异常日志'][i % 3],
      user: ['admin', 'operator', 'system'][i % 3],
      action: ['登录系统', '新增数据', '修改配置', '删除记录', '导出报表'][i % 5],
      module: ['用户管理', '新闻资讯', '工单管理', '系统设置'][i % 4],
      ip: '192.168.1.' + (id % 255),
      status: i % 3 === 2 ? 'error' : 'success',
      detail: '第 ' + id + ' 条日志详情',
      createTime: dateTimeStr(id * 2)
    })),

    // ===== AI 咨询会话管理 =====
    // 智览模块 AI 多轮对话记录,后台查看会话内容、监控额度消耗、配置限次规则
    aiConsultSessions: gen(18, (id, i) => {
      const topics = [
        '劳动合同解除赔偿标准咨询',
        '商标侵权如何维权',
        '房屋租赁合同纠纷处理',
        '公司股权转让流程咨询',
        '员工工伤赔偿计算方式',
        '知识产权保护措施咨询'
      ]
      const users = ['张先生', '李女士', '王经理', '赵总', '孙女士', '周先生']
      const userIds = ['u' + pad(id)]

      // 生成多轮对话 messages,至少 3 轮
      const roundCount = 3 + (id % 4) // 3-6 轮对话
      const messages = []
      const baseTime = Date.now() - id * 3600000 * 12

      for (let r = 0; r < roundCount; r++) {
        // 用户提问
        const userQuestions = [
          '您好，我想咨询一下' + topics[i % 6] + '的相关问题',
          '具体来说，我现在遇到的情况是...',
          '那如果对方不同意这个方案怎么办?',
          '需要准备哪些材料呢?',
          '大概需要多长时间能处理完?',
          '费用方面大概是多少?'
        ]
        messages.push({
          role: 'user',
          content: userQuestions[r % 6] || ('第' + (r + 1) + '轮追问'),
          timestamp: dateTimeStr(-(id * 12 + r * 0.5))
        })

        // AI 回答
        const aiAnswers = [
          '您好！关于' + topics[i % 6] + '，根据相关法律规定，我为您详细解答：\n\n1. 首先需要明确双方的权利义务关系\n2. 根据《劳动合同法》/《商标法》相关条款\n3. 建议您采取以下措施...',
          '根据您描述的情况，建议您按照以下步骤处理：\n\n第一步：收集相关证据材料\n第二步：与对方协商沟通\n第三步：如协商不成可申请调解或仲裁',
          '如果对方不同意协商方案，您可以考虑以下途径：\n\n1. 申请劳动仲裁/调解\n2. 向法院提起诉讼\n3. 寻求专业律师协助\n\n建议优先选择调解方式，成本较低且效率较高。',
          '需要准备的材料包括：\n\n1. 身份证明文件\n2. 合同/协议原件\n3. 相关证据（聊天记录、转账凭证等）\n4. 其他支持性材料\n\n具体可咨询窗口工作人员。',
          '处理时长视具体情况而定：\n\n• 协商调解：通常 1-2 周\n• 仲裁程序：一般 2-3 个月\n• 诉讼程序：可能需要 3-6 个月\n\n建议尽早启动处理流程。',
          '费用方面包括：\n\n1. 调解/仲裁申请费：根据标的额计算\n2. 律师代理费：协商确定\n3. 其他诉讼成本\n\n我们法务区提供免费咨询服务，您也可以预约专业律师详细评估。'
        ]
        messages.push({
          role: 'assistant',
          content: aiAnswers[r % 6] || ('根据您的问题，建议...（第' + (r + 1) + '轮回答）'),
          timestamp: dateTimeStr(-(id * 12 + r * 0.5 - 0.1))
        })
      }

      const statusArr = ['completed', 'active', 'timeout']
      const si = i % 10 < 7 ? 0 : (i % 10 < 9 ? 1 : 2)

      return {
        id,
        sessionNo: 'AI' + dateStr(0).replace(/-/g, '').slice(2) + pad(id),
        userId: userIds[0],
        userName: users[i % 6],
        topic: topics[i % 6],
        startTime: dateTimeStr(id * 12),
        endTime: si === 1 ? '' : dateTimeStr(id * 12 - roundCount * 0.5 - 0.2),
        messageCount: messages.length,
        messages,
        quotaUsed: messages.filter(m => m.role === 'assistant').length, // AI 回答次数即消耗额度
        status: statusArr[si],
        statusName: ['已结束', '进行中', '已超时'][si],
        createTime: dateTimeStr(id * 12)
      }
    }),

    // ===== 智览·法律产品(交易) =====
    // 法律服务商品:套餐 / 咨询券 / 文书代写等,小程序下单入口对应的后台货架
    products: gen(16, (id, i) => {
      const name = ['企业法律顾问年度套餐', '专项法律咨询券(1小时)', '合同起草代写服务', '商标注册全流程代办',
        '劳动用工合规体检', '知识产权维权套餐', '股权架构设计咨询', '债权催收法律服务'][i % 8]
      const price = [9800, 199, 800, 1500, 3600, 5800, 4200, 2800][i % 8]
      return {
        id,
        productNo: 'CP' + pad(id),
        name: name + (i >= 8 ? '（' + id + '）' : ''),
        category: ['法律套餐', '咨询券', '文书代写', '代办服务'][i % 4],
        cover: '',
        price,
        originalPrice: Math.round(price * 1.2),
        unit: ['年', '次', '份', '项'][i % 4],
        provider: ['天禾律所', '国信公证处', '长三角调解中心', '合肥仲裁委员会'][i % 4],
        salesCount: (id * 7) % 120,
        stock: i % 5 === 0 ? 0 : 50 + id,
        sort: 100 - id,
        // onsale 上架 / offsale 下架 / soldout 售罄
        status: i % 5 === 0 ? 'soldout' : (i % 4 === 3 ? 'offsale' : 'onsale'),
        summary: '由入驻专业机构提供的标准化法律服务产品,线上下单,顾问对接。',
        detail: '服务内容包含需求沟通、方案制定、专人对接与成果交付,具体以服务协议为准。',
        createTime: dateTimeStr(id * 12)
      }
    }),

    // 法律产品订单:小程序下单后在后台流转(支付为占位,无真实资金)
    // 状态机:unpaid 待支付 → paid 已支付 → serving 服务中 → completed 已完成
    //         / canceled 已取消 / refunding 退款中 → refunded 已退款
    productOrders: gen(26, (id, i) => {
      const products = ['企业法律顾问年度套餐', '专项法律咨询券(1小时)', '合同起草代写服务', '商标注册全流程代办']
      const prices = [9800, 199, 800, 1500]
      const statusArr = ['unpaid', 'paid', 'serving', 'completed', 'canceled', 'refunding', 'refunded']
      const statusNameArr = ['待支付', '已支付', '服务中', '已完成', '已取消', '退款中', '已退款']
      const si = id % 7
      const qty = (i % 3) + 1
      return {
        id,
        orderNo: 'DD' + dateStr(0).replace(/-/g, '') + pad(id),
        productId: (i % 4) + 1,
        productName: products[i % 4],
        category: ['法律套餐', '咨询券', '文书代写', '代办服务'][i % 4],
        provider: ['天禾律所', '国信公证处', '长三角调解中心', '合肥仲裁委员会'][i % 4],
        buyer: ['张先生', '李女士', '王经理', '某科技公司', '某贸易公司'][i % 5],
        phone: '138' + pad(id) + '00' + pad(i % 100),
        qty,
        unitPrice: prices[i % 4],
        amount: prices[i % 4] * qty,
        payMethod: ['微信支付', '对公转账'][i % 2],
        status: statusArr[si],
        statusName: statusNameArr[si],
        servedBy: si >= 2 && si <= 3 ? ['律师张三', '律师李四', '顾问王五'][i % 3] : '',
        remark: '',
        refundReason: si >= 5 ? ['服务未达预期', '重复下单', '协商一致取消'][i % 3] : '',
        timeline: [],
        createTime: dateTimeStr(id * 5),
        payTime: si >= 1 && si !== 4 ? dateTimeStr(id * 5 - 1) : ''
      }
    }),

    // ===== 活动报名名单 + 积分管理 =====
    // 状态:checkinStatus(未签到/已签到), status(有效/已取消)
    // 积分规则:已签到 points=10, 未签到 points=0
    activityEnrolls: gen(28, (id, i) => {
      const activityId = (i % 10) + 1
      const activityTitles = [
        '企业法律风险防控讲座（1）', '知识产权保护宣传周（2）', '劳动法律咨询日活动（3）', '民法典普法宣传活动（4）',
        '企业法律风险防控讲座（5）', '知识产权保护宣传周（6）', '劳动法律咨询日活动（7）', '民法典普法宣传活动（8）',
        '企业法律风险防控讲座（9）', '知识产权保护宣传周（10）'
      ]
      const checkinStatus = i % 3 === 0 ? '已签到' : '未签到'
      const points = checkinStatus === '已签到' ? 10 : 0
      const status = i % 11 === 0 ? '已取消' : '有效'
      const names = ['张明', '李华', '王芳', '刘强', '陈静', '赵磊', '周伟', '吴敏', '郑涛', '孙丽', '钱军', '冯洁']
      return {
        id,
        enrollNo: 'BM' + dateStr(0).replace(/-/g, '') + pad(id),
        activityId,
        activityTitle: activityTitles[i % 10],
        userName: names[i % 12] + (i >= 12 ? id : ''),
        phone: '138' + pad(id) + '88' + pad(i % 100),
        enrollTime: dateTimeStr(id * 6),
        checkinTime: checkinStatus === '已签到' ? dateTimeStr(id * 6 - 12) : '',
        checkinStatus,
        points,
        status,
        createTime: dateTimeStr(id * 6)
      }
    })
  }
}
