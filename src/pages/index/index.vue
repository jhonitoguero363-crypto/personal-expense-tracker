<template>
  <view class="page">
    <scroll-view :scroll-y="true" class="content">
      <view v-if="activeTab === 'home'" class="screen">
        <view class="app-header">
          <view>
            <text class="app-header__title">随身记账</text>
            <text class="app-header__subtitle">今天也把钱花明白</text>
          </view>
          <view class="header-action" @tap="openCompose">
            <AtIcon value="add" size="20" color="#3B82F6" />
          </view>
        </view>

        <view class="hero">
          <view>
            <text class="eyebrow">本月结余</text>
            <text class="balance">¥{{ formatMoney(store.balance) }}</text>
            <text class="hero-sub">收入 ¥{{ formatMoney(store.incomeTotal) }} · 支出 ¥{{ formatMoney(store.expenseTotal) }}</text>
          </view>
          <view class="add-circle" @tap="openCompose">
            <AtIcon value="add" size="24" color="#FFFFFF" />
          </view>
        </view>

        <view class="budget-card">
          <view class="section-head">
            <text class="section-title">预算进度</text>
            <text class="muted">{{ store.budgetPercent }}%</text>
          </view>
          <AtProgress :percent="budgetProgressPercent" :stroke-width="8" :color="budgetProgressColor" />
          <view class="budget-meta">
            <text>已用 ¥{{ formatMoney(store.expenseTotal) }}</text>
            <text>预算 ¥{{ formatMoney(store.budget) }}</text>
          </view>
          <view v-if="store.isBudgetWarning" class="budget-warning">
            <AtIcon value="alert-circle" size="14" color="#EF4444" />
            <text>已达到 {{ store.budgetAlertPercent }}% 提醒阈值</text>
          </view>
        </view>

        <view class="quick-grid">
          <view v-for="item in quickStats" :key="item.label" class="quick-card">
            <view class="quick-icon" :style="{ backgroundColor: item.bg }">
              <AtIcon :value="item.icon" size="18" :color="item.color" />
            </view>
            <text class="quick-value">{{ item.value }}</text>
            <text class="quick-label">{{ item.label }}</text>
          </view>
        </view>

        <view class="section-head list-head">
          <text class="section-title">近期流水</text>
          <text class="muted">{{ recentRecordsLoading ? '加载中' : '近一月' }}</text>
        </view>
        <view class="record-list">
          <view v-if="recentRecordsLoading" class="empty-row">
            <text>正在同步最近流水...</text>
          </view>
          <view v-else-if="recentRecordsLoaded && !store.recentRecords.length" class="empty-row">
            <text>最近一个月暂无记账记录</text>
          </view>
          <view v-for="record in store.recentRecords" v-else :key="record.id" class="record-row">
            <view class="record-icon" :style="{ backgroundColor: categoryColor(record.category, 'soft') }">
              <AtIcon :value="categoryIcon(record.category)" size="18" :color="categoryColor(record.category)" />
            </view>
            <view class="record-main">
              <text class="record-title">{{ record.title }}</text>
              <text class="record-note">{{ record.category }} · {{ record.date }}</text>
            </view>
            <text :class="['record-amount', record.type === 'income' ? 'income' : 'expense']">
              {{ record.type === 'income' ? '+' : '-' }}¥{{ formatMoney(record.amount) }}
            </text>
          </view>
        </view>
      </view>

      <view v-if="activeTab === 'compose'" class="screen compose-screen">
        <view class="app-header">
          <view>
            <text class="app-header__title">记一笔</text>
            <text class="app-header__subtitle">选择分类并记录金额</text>
          </view>
          <view class="type-switch">
            <text :class="{ active: form.type === 'expense' }" @tap="setRecordType('expense')">支出</text>
            <text :class="{ active: form.type === 'income' }" @tap="setRecordType('income')">收入</text>
          </view>
        </view>

        <view class="amount-panel">
          <text class="currency">¥</text>
          <input v-model="form.amount" class="amount-input" type="digit" placeholder="0.00" />
        </view>

        <view class="category-panel">
          <text class="section-title">分类</text>
          <view class="category-grid">
            <view
              v-for="category in availableCategories"
              :key="category"
              :class="['category-item', form.category === category ? 'selected' : '']"
              @tap="form.category = category"
            >
              <AtIcon :value="categoryIcon(category)" size="20" :color="categoryColor(category)" />
              <text>{{ category }}</text>
            </view>
          </view>
        </view>

        <view class="form-card">
          <AtInput v-model:value="form.note" name="note" title="备注" placeholder="选填" />
          <DatePicker v-model="form.date" />
        </view>

        <AtButton type="primary" circle class="save-btn" @tap="submitRecord">保存记录</AtButton>
      </view>

      <view v-if="activeTab === 'stats'" class="screen stats-screen">
        <view class="app-header">
          <view>
            <text class="app-header__title">统计</text>
            <text class="app-header__subtitle">本月分类支出</text>
          </view>
          <MonthPicker v-model="statsMonth" />
        </view>

        <view class="chart-card">
          <view class="donut" :style="donutStyle">
            <view class="donut-core">
              <text>¥{{ formatMoney(monthExpenseTotal) }}</text>
              <text>{{ monthExpenseTotal ? '月支出' : '暂无支出' }}</text>
            </view>
          </view>
          <view class="legend-list">
            <view v-if="!monthlyExpenseCategories.length" class="empty-row compact">
              <text>本月还没有支出记录</text>
            </view>
            <view v-for="item in monthlyExpenseCategories" v-else :key="item.name" class="legend-row">
              <view class="legend-name">
                <view class="dot" :style="{ backgroundColor: item.color }"></view>
                <view>
                  <text>{{ item.name }}</text>
                  <text class="legend-percent">{{ item.percent }}%</text>
                </view>
              </view>
              <text>¥{{ formatMoney(item.amount) }}</text>
            </view>
          </view>
        </view>

        <view class="trend-card">
          <view class="section-head">
            <text class="section-title">月趋势</text>
            <text class="muted">{{ trendSummary }}</text>
          </view>
          <scroll-view :scroll-x="true" class="trend-scroll">
            <view class="trend-canvas" :style="{ width: trendCanvasWidth }">
              <view class="line-chart">
                <view class="chart-grid">
                  <view v-for="line in 4" :key="line" class="grid-line"></view>
                </view>
                <view
                  v-for="segment in trendSegments"
                  :key="segment.key"
                  class="trend-line"
                  :style="segment.style"
                ></view>
                <view
                  v-for="point in trendPoints"
                  :key="point.label"
                  class="trend-point"
                  :class="{ active: point.amount > 0 }"
                  :style="{ left: point.x + 'px', top: point.y + 'px' }"
                >
                  <view class="trend-dot"></view>
                  <text v-if="point.amount > 0">¥{{ formatMoney(point.amount) }}</text>
                </view>
              </view>
              <view class="trend-axis">
                <view v-for="point in trendPoints" :key="point.label" class="axis-item">
                  <text>{{ point.day }}</text>
                </view>
              </view>
            </view>
          </scroll-view>
          <view class="trend-summary">
            <view>
              <text class="summary-value">¥{{ formatMoney(trendTotal) }}</text>
              <text class="summary-label">月累计支出</text>
            </view>
            <view>
              <text class="summary-value income">¥{{ formatMoney(monthIncomeTotal) }}</text>
              <text class="summary-label">月收入</text>
            </view>
            <view>
              <text class="summary-value">¥{{ formatMoney(trendAverage) }}</text>
              <text class="summary-label">日均支出</text>
            </view>
            <view>
              <text class="summary-value">{{ trendDirection }}</text>
              <text class="summary-label">较昨日</text>
            </view>
          </view>
        </view>
      </view>

      <view v-if="activeTab === 'profile'" class="screen profile-screen">
        <view class="app-header">
          <view>
            <text class="app-header__title">我的</text>
            <text class="app-header__subtitle">账本设置与资产概览</text>
          </view>
          <view class="header-action">
            <AtIcon value="settings" size="20" color="#3B82F6" />
          </view>
        </view>

        <view class="profile-card" @tap="openWechatProfilePrompt">
          <view class="avatar">
            <image v-if="store.userProfile?.avatarUrl" class="avatar-image" :src="store.userProfile.avatarUrl" mode="aspectFill" />
            <text v-else>{{ profileInitial }}</text>
          </view>
          <view class="profile-main">
            <text class="profile-name">{{ profileName }}</text>
            <text class="profile-note">{{ profileNote }}</text>
          </view>
          <AtIcon value="chevron-right" size="20" color="#94A3B8" />
        </view>

        <view class="quick-grid">
          <view class="quick-card">
            <text class="quick-value">¥{{ formatMoney(store.budget) }}</text>
            <text class="quick-label">月预算</text>
          </view>
          <view class="quick-card">
            <text class="quick-value">{{ store.records.length }}</text>
            <text class="quick-label">记录数</text>
          </view>
          <view class="quick-card">
            <text class="quick-value">{{ store.expenseCategories.length }}</text>
            <text class="quick-label">分类数</text>
          </view>
        </view>

        <view class="settings-list">
          <view
            v-for="item in settings"
            :key="item.label"
            class="setting-row"
            @tap.stop="openSetting(item)"
            @click.stop="openSetting(item)"
          >
            <text>{{ item.label }}</text>
            <AtIcon value="chevron-right" size="18" color="#CBD5E1" />
          </view>
        </view>
      </view>
    </scroll-view>

    <view class="tabbar">
      <view
        v-for="tab in tabs"
        :key="tab.key"
        :class="['tab-item', activeTab === tab.key ? 'active' : '']"
        @tap="activeTab = tab.key"
      >
        <AtIcon :value="tab.icon" size="22" :color="activeTab === tab.key ? '#3B82F6' : '#94A3B8'" />
        <text>{{ tab.label }}</text>
      </view>
    </view>

    <view v-if="authPromptVisible" class="auth-mask">
      <view class="auth-dialog">
        <view class="auth-icon">
          <AtIcon value="user" size="28" color="#3B82F6" />
        </view>
        <text class="auth-title">微信授权登录</text>
        <text class="auth-desc">授权后会展示你的微信昵称和头像，并把用户信息保存到云数据库。</text>
        <button v-if="false" class="auth-avatar-picker" open-type="chooseAvatar" @chooseavatar="handleChooseAvatar">
          <image v-if="wechatProfileForm.avatarUrl" class="auth-avatar-image" :src="wechatProfileForm.avatarUrl" mode="aspectFill" />
          <text v-else>选择头像</text>
        </button>
        <input
          v-if="false"
          v-model="wechatProfileForm.nickName"
          class="auth-nickname-input"
          type="nickname"
          placeholder="请输入微信昵称"
        />
        <button class="auth-primary auth-native-button" :loading="authLoading" @tap="handleWechatCloudLogin">
          {{ authLoading ? '登录中...' : '微信授权登录' }}
        </button>
        <view class="auth-secondary" @tap="skipWechatLogin">
          <text>稍后再说</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import Taro from '@tarojs/taro'
import { AtButton, AtIcon, AtInput, AtProgress } from 'taro-ui-vue3'
import DatePicker from '../../components/DatePicker.vue'
import MonthPicker from '../../components/MonthPicker.vue'
import { getUserBudgetFromCloud } from '../../services/budget'
import { syncUserProfileToCloud, uploadAvatarToCloud } from '../../services/cloudUser'
import { getRecentExpenseRecordsFromCloud, saveExpenseRecordToCloud } from '../../services/record'
import { useExpenseStore } from '../../stores/expense'
import './index.scss'

const store = useExpenseStore()
const activeTab = ref('home')
const statsMonth = ref(new Date().toISOString().slice(0, 7))
const navigatingSetting = ref(false)
const authPromptVisible = ref(false)
const authLoading = ref(false)
const recentRecordsLoading = ref(false)
const recentRecordsLoaded = ref(false)
const wechatProfileForm = reactive({
  nickName: '',
  avatarUrl: ''
})
const LOGOUT_STORAGE_KEY = 'expense-tracker-user-logout'

const tabs = [
  { key: 'home', label: '首页', icon: 'home' },
  { key: 'compose', label: '记账', icon: 'edit' },
  { key: 'stats', label: '统计', icon: 'analytics' },
  { key: 'profile', label: '我的', icon: 'user' }
]

const form = reactive({
  type: 'expense',
  category: '餐饮',
  amount: '',
  note: '',
  date: store.today()
})

const availableCategories = computed(() => form.type === 'income'
  ? store.incomeCategoryOptions
  : store.expenseCategoryOptions)

const quickStats = computed(() => [
  { label: '今日支出', value: '¥45', icon: 'clock', color: '#3B82F6', bg: '#EEF2FF' },
  { label: '最高分类', value: store.expenseCategories[0]?.name || '暂无', icon: 'star', color: '#F59E0B', bg: '#FEF3C7' },
  { label: '结余率', value: `${Math.max(0, 100 - store.budgetPercent)}%`, icon: 'check-circle', color: '#10B981', bg: '#D1FAE5' }
])

const parseRecordDate = (date, monthValue = statsMonth.value) => {
  const value = String(date || '')
  const monthMatch = value.match(/^(\d{2})-(\d{2})$/)
  if (monthMatch) {
    const [year] = monthValue.split('-')
    return {
      month: `${year}-${monthMatch[1]}`,
      day: Number(monthMatch[2])
    }
  }

  const fullMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (fullMatch) {
    return {
      month: `${fullMatch[1]}-${fullMatch[2]}`,
      day: Number(fullMatch[3])
    }
  }

  return {
    month: '',
    day: 0
  }
}

const selectedMonthRecords = computed(() => store.records.filter((record) => {
  const parsed = parseRecordDate(record.date)
  return parsed.month === statsMonth.value
}))

const monthExpenseRecords = computed(() => selectedMonthRecords.value
  .filter((record) => record.type === 'expense'))

const monthIncomeTotal = computed(() => selectedMonthRecords.value
  .filter((record) => record.type === 'income')
  .reduce((sum, record) => sum + Number(record.amount || 0), 0))

const monthExpenseTotal = computed(() => monthExpenseRecords.value
  .reduce((sum, record) => sum + Number(record.amount || 0), 0))

const chartPalette = [
  '#2563EB',
  '#F97316',
  '#10B981',
  '#EC4899',
  '#8B5CF6',
  '#F59E0B',
  '#06B6D4',
  '#EF4444',
  '#84CC16',
  '#64748B'
]

const monthlyExpenseCategories = computed(() => {
  const grouped = monthExpenseRecords.value.reduce((acc, record) => {
    acc[record.category] = (acc[record.category] || 0) + Number(record.amount || 0)
    return acc
  }, {})

  return Object.entries(grouped)
    .sort(([, amountA], [, amountB]) => amountB - amountA)
    .map(([name, amount], index) => ({
      name,
      amount,
      color: chartPalette[index % chartPalette.length],
      percent: monthExpenseTotal.value
        ? Math.round((amount / monthExpenseTotal.value) * 100)
        : 0
    }))
})

const donutStyle = computed(() => {
  if (!monthlyExpenseCategories.value.length || !monthExpenseTotal.value) {
    return {
      background: '#E2E8F0'
    }
  }

  let cursor = 0
  const gap = monthlyExpenseCategories.value.length > 1 ? 1.4 : 0
  const segments = monthlyExpenseCategories.value.map((item) => {
    const start = cursor
    const size = (item.amount / monthExpenseTotal.value) * 360
    cursor += size
    const colorEnd = Math.max(start, cursor - gap)
    return `${item.color} ${start.toFixed(2)}deg ${colorEnd.toFixed(2)}deg, #FFFFFF ${colorEnd.toFixed(2)}deg ${cursor.toFixed(2)}deg`
  })

  return {
    background: `conic-gradient(${segments.join(', ')})`
  }
})

const monthTrend = computed(() => {
  const [year, month] = statsMonth.value.split('-').map(Number)
  const daysInMonth = new Date(year, month, 0).getDate()
  const dailyTotals = monthExpenseRecords.value.reduce((acc, record) => {
    const parsed = parseRecordDate(record.date)
    if (parsed.day >= 1 && parsed.day <= daysInMonth) {
      acc[parsed.day] = (acc[parsed.day] || 0) + Number(record.amount || 0)
    }
    return acc
  }, {})

  return Array.from({ length: daysInMonth }, (_, index) => {
    const day = index + 1
    return {
      day,
      label: `${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`,
      amount: dailyTotals[day] || 0
    }
  })
})

const trendTotal = computed(() => monthTrend.value.reduce((sum, item) => sum + item.amount, 0))
const trendAverage = computed(() => monthTrend.value.length ? Math.round(trendTotal.value / monthTrend.value.length) : 0)
const trendSummary = computed(() => `${statsMonth.value.replace('-', '.')} 月趋势`)
const trendDirection = computed(() => {
  const activeDays = monthTrend.value.filter((item) => item.amount > 0)
  if (activeDays.length < 2) {
    return '持平'
  }

  const previous = activeDays[activeDays.length - 2].amount
  const current = activeDays[activeDays.length - 1].amount
  if (!previous) {
    return current ? '+100%' : '持平'
  }

  const rate = Math.round(((current - previous) / previous) * 100)
  return rate > 0 ? `+${rate}%` : `${rate}%`
})

const trendStep = 48
const trendPadding = 24
const trendChartHeight = 260
const trendCanvasWidth = computed(() => `${Math.max(680, monthTrend.value.length * trendStep + trendPadding * 2)}px`)
const trendPoints = computed(() => {
  const amounts = monthTrend.value.map((item) => item.amount)
  const max = Math.max(...amounts)
  const range = Math.max(max, 1)

  return monthTrend.value.map((item, index) => ({
    ...item,
    x: trendPadding + index * trendStep,
    y: Math.round(trendChartHeight - 34 - (item.amount / range) * 190)
  }))
})

const trendSegments = computed(() => trendPoints.value.slice(0, -1).map((point, index) => {
  const next = trendPoints.value[index + 1]
  const dx = next.x - point.x
  const dy = next.y - point.y
  const width = Math.sqrt(dx * dx + dy * dy)
  const angle = Math.atan2(dy, dx) * 180 / Math.PI

  return {
    key: `${point.label}-${next.label}`,
    style: {
      left: `${point.x}px`,
      top: `${point.y}px`,
      width: `${width}px`,
      transform: `rotate(${angle}deg)`
    }
  }
}))

const settings = [
  { label: '预算管理', path: 'pages/budget/index' },
  { label: '分类管理', path: 'pages/categories/index' },
  { label: '账本成员' },
  { label: '导出数据' },
  { label: '退出登录', action: 'logout' }
]

const profileName = computed(() => store.userProfile?.nickName || '微信登录')
const profileInitial = computed(() => store.userProfile?.nickName?.slice(0, 1) || '微')
const profileNote = computed(() => store.userProfile ? '已授权微信个人信息' : '点击授权微信个人信息登录')

const formatMoney = (value) => Number(value || 0).toLocaleString('zh-CN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
})

const budgetProgressPercent = computed(() => Math.min(store.budgetPercent, 100))
const budgetProgressColor = computed(() => store.isBudgetWarning ? '#EF4444' : '#3B82F6')

const loadHomeBudget = async () => {
  try {
    const result = await getUserBudgetFromCloud()
    const budget = result.budget
    if (!budget) {
      return
    }

    const monthlyBudget = Number(budget.monthlyBudget)
    const overBudgetThreshold = Number(budget.overBudgetThreshold)
    if (monthlyBudget > 0 && overBudgetThreshold > 0 && overBudgetThreshold <= 100) {
      store.updateBudgetConfig({
        budget: monthlyBudget,
        threshold: overBudgetThreshold
      })
    }
  } catch (error) {
    const rawMessage = error?.errMsg || error?.message || ''
    if (rawMessage.includes('FUNCTION_NOT_FOUND') || rawMessage.includes('-501000')) {
      Taro.showToast({
        title: '请先部署getUserBudget云函数',
        icon: 'none'
      })
    }
  }
}

const loadRecentRecords = async () => {
  if (recentRecordsLoading.value) {
    return
  }

  recentRecordsLoading.value = true
  try {
    const result = await getRecentExpenseRecordsFromCloud()
    if (!result.skipped && Array.isArray(result.records)) {
      store.setRecords(result.records)
      recentRecordsLoaded.value = true
    }
  } catch (error) {
    const rawMessage = error?.errMsg || error?.message || ''
    Taro.showToast({
      title: rawMessage.includes('FUNCTION_NOT_FOUND') || rawMessage.includes('-501000')
        ? '请先部署getRecentExpenseRecords云函数'
        : rawMessage || '获取最近流水失败',
      icon: 'none'
    })
  } finally {
    recentRecordsLoading.value = false
  }
}

const categoryIcon = (category) => store.categoryMetaMap[category]?.icon || 'bookmark'
const categoryColor = (category, mode) => {
  const color = store.categoryMetaMap[category]?.color || '#64748B'
  if (mode === 'soft') {
    return `${color}18`
  }
  return color
}

const openCompose = () => {
  activeTab.value = 'compose'
}

const setRecordType = (type) => {
  form.type = type
  form.category = type === 'income'
    ? store.incomeCategoryOptions[0] || ''
    : store.expenseCategoryOptions[0] || ''
}

const resetWechatProfileForm = () => {
  wechatProfileForm.nickName = ''
  wechatProfileForm.avatarUrl = ''
}

const getErrorMessage = (error) => {
  const message = error?.message || error?.errMsg || error?.code || '云数据库保存失败'
  return String(message).slice(0, 40)
}

const openSetting = (item) => {
  if (navigatingSetting.value) {
    return
  }

  if (item.action === 'logout') {
    store.logout()
    resetWechatProfileForm()
    authPromptVisible.value = false
    try {
      Taro.setStorageSync(LOGOUT_STORAGE_KEY, true)
    } catch (error) {}
    Taro.showToast({ title: '已退出登录', icon: 'success' })
    return
  }

  if (!item.path) {
    Taro.showToast({ title: '功能建设中', icon: 'none' })
    return
  }

  navigatingSetting.value = true
  const url = `/${item.path}`

  Taro.navigateTo({
    url,
    fail: () => {
      Taro.navigateTo({
        url: item.path,
        fail: () => {
          Taro.showToast({ title: '页面跳转失败', icon: 'none' })
        }
      })
    },
    complete: () => {
      setTimeout(() => {
        navigatingSetting.value = false
      }, 300)
    }
  })
}

const getLoginCode = () => new Promise((resolve) => {
  if (!Taro.login) {
    resolve('')
    return
  }

  Taro.login({
    success: (res) => resolve(res.code || ''),
    fail: () => resolve('')
  })
})

const silentWechatLogin = async () => {
  try {
    if (Taro.getStorageSync(LOGOUT_STORAGE_KEY)) {
      return
    }
  } catch (error) {}

  if (store.userProfile && !store.userProfile.isAnonymous) {
    return
  }

  try {
    const code = await getLoginCode()
    const cloudResult = await syncUserProfileToCloud({
      nickName: store.userProfile?.nickName || '微信用户',
      avatarUrl: store.userProfile?.avatarUrl || '',
      loginCode: code,
      loginAt: Date.now(),
      isAnonymous: true
    })

    if (Taro.getEnv() === Taro.ENV_TYPE.WEAPP && !cloudResult.ok) {
      return
    }
    store.saveUserProfile({
      nickName: store.userProfile?.nickName || '微信用户',
      avatarUrl: store.userProfile?.avatarUrl || '',
      openid: cloudResult.openid || store.userProfile?.openid || '',
      cloudUserId: cloudResult.userId || store.userProfile?.cloudUserId || '',
      cloudSyncedAt: cloudResult.syncedAt || Date.now(),
      ...(cloudResult.savedUser || {}),
      isAnonymous: !(cloudResult.savedUser?.nickName && cloudResult.savedUser?.avatarUrl)
    })
  } catch (error) {}
}

const skipWechatLogin = () => {
  authPromptVisible.value = false
}

const openWechatProfilePrompt = () => {
  if (store.userProfile?.nickName && store.userProfile?.avatarUrl && !store.userProfile?.isAnonymous) {
    return
  }

  wechatProfileForm.nickName = store.userProfile?.isAnonymous ? '' : store.userProfile?.nickName || ''
  wechatProfileForm.avatarUrl = store.userProfile?.avatarUrl || ''
  authPromptVisible.value = true
}

const handleChooseAvatar = (event) => {
  const avatarUrl = event.detail?.avatarUrl || ''
  if (avatarUrl) {
    wechatProfileForm.avatarUrl = avatarUrl
  }
}

const requestWechatProfile = async () => {
  if (Taro.getUserProfile) {
    return Taro.getUserProfile({
      desc: '用于完善记账用户资料'
    })
  }

  if (Taro.getUserInfo) {
    return Taro.getUserInfo({
      withCredentials: false
    })
  }

  throw new Error('wechat profile api unavailable')
}

const handleWechatProfileSubmit = async () => {
  if (authLoading.value) {
    return
  }

  if (store.userProfile && !store.userProfile.isAnonymous) {
    authPromptVisible.value = false
    return
  }

  const nickName = wechatProfileForm.nickName.trim()

  if (!wechatProfileForm.avatarUrl) {
    Taro.showToast({ title: '请先选择头像', icon: 'none' })
    return
  }

  if (!nickName) {
    Taro.showToast({ title: '请填写微信昵称', icon: 'none' })
    return
  }

  authLoading.value = true

  try {
    const code = await getLoginCode()
    const avatarUrl = await uploadAvatarToCloud(wechatProfileForm.avatarUrl)
    const userProfile = {
      nickName,
      avatarUrl,
      loginCode: code,
      loginAt: Date.now()
    }
    const cloudResult = await syncUserProfileToCloud(userProfile)

    if (Taro.getEnv() === Taro.ENV_TYPE.WEAPP && !cloudResult.ok) {
      throw new Error(cloudResult.message || '云函数返回异常')
    }

    store.saveUserProfile({
      ...userProfile,
      ...(cloudResult.savedUser || {}),
      openid: cloudResult.openid || '',
      cloudUserId: cloudResult.userId || '',
      cloudSyncedAt: cloudResult.syncedAt || Date.now()
    })
    try {
      Taro.removeStorageSync(LOGOUT_STORAGE_KEY)
    } catch (error) {}
    await loadRecentRecords()
    authPromptVisible.value = false
    Taro.showToast({ title: '登录成功', icon: 'success' })
  } catch (error) {
    Taro.showToast({ title: getErrorMessage(error), icon: 'none' })
  } finally {
    authLoading.value = false
  }
}

const requestWxUserProfile = () => new Promise((resolve, reject) => {
  if (typeof wx !== 'undefined' && wx.getUserProfile) {
    wx.getUserProfile({
      desc: '用于完善记账用户资料',
      success: resolve,
      fail: reject
    })
    return
  }
  if (Taro.getUserProfile) {
    Taro.getUserProfile({
      desc: '用于完善记账用户资料'
    }).then(resolve).catch(reject)
    return
  }

  reject(new Error('wx.getUserProfile unavailable'))
})

const handleWechatCloudLogin = async () => {
  if (authLoading.value) {
    return
  }

  if (store.userProfile && !store.userProfile.isAnonymous) {
    await loadRecentRecords()
    authPromptVisible.value = false
    return
  }

  authLoading.value = true

  try {
    let profile

    try {
      profile = await requestWxUserProfile()
    } catch (error) {
      Taro.showToast({ title: '未完成微信授权', icon: 'none' })
      return
    }

    const code = await getLoginCode()
    const userProfile = {
      nickName: profile.userInfo?.nickName || '',
      avatarUrl: profile.userInfo?.avatarUrl || '',
      loginCode: code,
      loginAt: Date.now()
    }
    const cloudResult = await syncUserProfileToCloud(userProfile)

    if (Taro.getEnv() === Taro.ENV_TYPE.WEAPP && !cloudResult.ok) {
      throw new Error(cloudResult.message || '云函数返回异常')
    }
    store.saveUserProfile({
      ...userProfile,
      ...(cloudResult.savedUser || {}),
      openid: cloudResult.openid || '',
      cloudUserId: cloudResult.userId || '',
      cloudSyncedAt: cloudResult.syncedAt || Date.now()
    })
    try {
      Taro.removeStorageSync(LOGOUT_STORAGE_KEY)
    } catch (error) {}
    await loadRecentRecords()
    authPromptVisible.value = false
    Taro.showToast({ title: '登录成功', icon: 'success' })
  } catch (error) {
    Taro.showToast({ title: getErrorMessage(error), icon: 'none' })
  } finally {
    authLoading.value = false
  }
}

const handleWechatLogin = async () => {
  if (store.userProfile) {
    await loadRecentRecords()
    authPromptVisible.value = false
    return
  }

  if (!Taro.getUserProfile) {
    Taro.showToast({ title: '请在微信小程序中授权登录', icon: 'none' })
    return
  }

  authLoading.value = true

  try {
    const [profile, code] = await Promise.all([
      Taro.getUserProfile({ desc: '用于完善记账用户资料' }),
      getLoginCode()
    ])

    const userProfile = {
      ...profile.userInfo,
      loginCode: code,
      loginAt: Date.now()
    }
    const cloudResult = await syncUserProfileToCloud(userProfile)

    if (Taro.getEnv() === Taro.ENV_TYPE.WEAPP && !cloudResult.ok) {
      throw new Error(cloudResult.message || '云函数返回异常')
    }

    store.saveUserProfile({
      ...userProfile,
      ...(cloudResult.savedUser || {}),
      openid: cloudResult.openid || '',
      cloudUserId: cloudResult.userId || '',
      cloudSyncedAt: cloudResult.syncedAt || Date.now()
    })
    await loadRecentRecords()
    authPromptVisible.value = false
    Taro.showToast({ title: '登录成功', icon: 'success' })
  } catch (error) {
    Taro.showToast({ title: '已取消授权', icon: 'none' })
  }
  authLoading.value = false
}

onMounted(() => {
  loadHomeBudget()
  if (store.userProfile && !store.userProfile.isAnonymous) {
    loadRecentRecords()
  }
  silentWechatLogin()
})

const submitRecord = async () => {
  if (!form.amount || Number(form.amount) <= 0) {
    Taro.showToast({ title: '请输入金额', icon: 'none' })
    return
  }

  const category = store.categoryMetaMap[form.category] || {}
  const record = {
    type: form.type,
    category: form.category,
    amount: form.amount,
    title: form.category,
    note: form.note,
    date: form.date
  }

  try {
    const result = await saveExpenseRecordToCloud({
      type: record.type,
      categoryId: category.id || 0,
      categoryName: record.category,
      imageUrl: category.imageUrl || category.icon || '',
      amount: Number(record.amount),
      title: record.title,
      remark: record.note || record.title,
      expenseDate: record.date
    })

    store.addRecord({
      ...record,
      id: result.record?.id || Date.now()
    })
    await loadRecentRecords()
  } catch (error) {
    const rawMessage = error?.errMsg || error?.message || ''
    Taro.showToast({
      title: rawMessage.includes('FUNCTION_NOT_FOUND') || rawMessage.includes('-501000')
        ? '请先部署saveExpenseRecord云函数'
        : rawMessage || '记账云端保存失败',
      icon: 'none'
    })
    return
  }

  form.amount = ''
  form.note = ''
  form.date = store.today()
  activeTab.value = 'home'
  Taro.showToast({ title: '已保存', icon: 'success' })
}
</script>
