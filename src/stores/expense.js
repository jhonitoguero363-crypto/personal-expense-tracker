import Taro from '@tarojs/taro'
import { defineStore } from 'pinia'

const STORAGE_KEY = 'expense-tracker-records'
const BUDGET_STORAGE_KEY = 'expense-tracker-budget'
const BUDGET_THRESHOLD_STORAGE_KEY = 'expense-tracker-budget-threshold'
const CATEGORIES_STORAGE_KEY = 'expense-tracker-categories'
const USER_STORAGE_KEY = 'expense-tracker-user'

const defaultRecords = [
  { id: 1, type: 'expense', category: '餐饮', title: '午餐便当', amount: 38, date: '07-05', note: '工作日午餐' },
  { id: 2, type: 'expense', category: '交通', title: '地铁通勤', amount: 7, date: '07-05', note: '早晚通勤' },
  { id: 3, type: 'income', category: '工资', title: '月度收入', amount: 12800, date: '07-01', note: '固定收入' },
  { id: 4, type: 'expense', category: '购物', title: '家用清洁', amount: 126, date: '07-03', note: '日用品补充' },
  { id: 5, type: 'expense', category: '娱乐', title: '电影票', amount: 58, date: '07-02', note: '周末放松' }
]

const defaultCategories = [
  { name: '餐饮', type: 'expense', icon: 'shopping-bag', color: '#F59E0B' },
  { name: '交通', type: 'expense', icon: 'map-pin', color: '#3B82F6' },
  { name: '购物', type: 'expense', icon: 'shopping-cart', color: '#EC4899' },
  { name: '娱乐', type: 'expense', icon: 'play', color: '#8B5CF6' },
  { name: '居家', type: 'expense', icon: 'home', color: '#10B981' },
  { name: '医疗', type: 'expense', icon: 'heart', color: '#EF4444' },
  { name: '工资', type: 'income', icon: 'money', color: '#10B981' }
]

const brokenTextPattern = /[�]|椁|浜|璐|濞|灞|鍖|宸|鍗|鐢|绁|鏃|鍒|绫|€/
const hasBrokenText = (value) => brokenTextPattern.test(JSON.stringify(value || ''))

export const categoryMeta = defaultCategories.reduce((acc, category) => {
  acc[category.name] = {
    icon: category.icon,
    color: category.color,
    type: category.type
  }
  return acc
}, {})

const loadRecords = () => {
  try {
    const records = Taro.getStorageSync(STORAGE_KEY)
    return Array.isArray(records) && records.length && !hasBrokenText(records) ? records : defaultRecords
  } catch (error) {
    return defaultRecords
  }
}

const loadBudget = () => {
  try {
    const budget = Number(Taro.getStorageSync(BUDGET_STORAGE_KEY))
    return budget > 0 ? budget : 5200
  } catch (error) {
    return 5200
  }
}

const loadBudgetThreshold = () => {
  try {
    const threshold = Number(Taro.getStorageSync(BUDGET_THRESHOLD_STORAGE_KEY))
    return threshold > 0 ? threshold : 90
  } catch (error) {
    return 90
  }
}

const loadCategories = () => {
  try {
    const categories = Taro.getStorageSync(CATEGORIES_STORAGE_KEY)
    return Array.isArray(categories) && categories.length && !hasBrokenText(categories) ? categories : defaultCategories
  } catch (error) {
    return defaultCategories
  }
}

const loadUserProfile = () => {
  try {
    const user = Taro.getStorageSync(USER_STORAGE_KEY)
    return user && user.nickName ? user : null
  } catch (error) {
    return null
  }
}

const normalizeCategory = (category) => {
  const type = category.type || (Number(category.categoryType) === 2 ? 'income' : 'expense')
  const icon = category.icon || category.imageUrl || (type === 'income' ? 'money' : 'bookmark')

  return {
    id: category.id || Date.now(),
    name: String(category.name || '').trim(),
    type,
    icon,
    imageUrl: category.imageUrl || icon,
    categoryType: Number(category.categoryType) === 2 ? 2 : 1,
    color: category.color || (type === 'income' ? '#10B981' : '#3B82F6')
  }
}

export const useExpenseStore = defineStore('expense', {
  state: () => ({
    budget: loadBudget(),
    budgetThreshold: loadBudgetThreshold(),
    records: loadRecords(),
    categories: loadCategories(),
    userProfile: loadUserProfile()
  }),
  getters: {
    expenseTotal: (state) => state.records
      .filter((item) => item.type === 'expense')
      .reduce((sum, item) => sum + Number(item.amount), 0),
    incomeTotal: (state) => state.records
      .filter((item) => item.type === 'income')
      .reduce((sum, item) => sum + Number(item.amount), 0),
    balance() {
      return this.incomeTotal - this.expenseTotal
    },
    budgetPercent() {
      return Math.min(Math.round((this.expenseTotal / this.budget) * 100), 999)
    },
    budgetAlertPercent() {
      return Math.min(Math.max(Number(this.budgetThreshold) || 90, 1), 100)
    },
    isBudgetWarning() {
      return this.budgetPercent >= this.budgetAlertPercent
    },
    recentRecords: (state) => state.records.slice(0, 8),
    categoryMetaMap: (state) => state.categories.reduce((acc, category) => {
      acc[category.name] = category
      return acc
    }, {}),
    expenseCategoryOptions: (state) => state.categories
      .filter((category) => category.type === 'expense')
      .map((category) => category.name),
    incomeCategoryOptions: (state) => state.categories
      .filter((category) => category.type === 'income')
      .map((category) => category.name),
    expenseCategories: (state) => {
      const grouped = state.records
        .filter((item) => item.type === 'expense')
        .reduce((acc, item) => {
          acc[item.category] = (acc[item.category] || 0) + Number(item.amount)
          return acc
        }, {})

      return Object.entries(grouped)
        .map(([name, amount]) => ({
          name,
          amount,
          color: state.categories.find((category) => category.name === name)?.color || '#64748B',
          icon: state.categories.find((category) => category.name === name)?.icon || 'bookmark'
        }))
        .sort((a, b) => b.amount - a.amount)
    }
  },
  actions: {
    setRecords(records) {
      if (!Array.isArray(records)) {
        return
      }

      this.records = records
        .filter((record) => record && record.category)
        .map((record) => ({
          id: record.id || Date.now(),
          type: record.type === 'income' ? 'income' : 'expense',
          category: record.category,
          title: record.title || record.category,
          amount: Number(record.amount || 0),
          date: record.date || this.today(),
          note: record.note || ''
        }))
      this.persist()
    },
    setCategories(categories) {
      if (!Array.isArray(categories)) {
        return
      }

      const normalized = categories
        .map(normalizeCategory)
        .filter((category) => category.name)

      if (!normalized.length) {
        return
      }

      this.categories = normalized
      this.persistCategories()
    },
    addRecord(record) {
      this.records.unshift({
        id: Date.now(),
        date: record.date || this.today(),
        note: record.note || '手动记录',
        ...record,
        amount: Number(record.amount)
      })
      this.persist()
    },
    addCategory(category) {
      const name = String(category.name || '').trim()
      const normalized = normalizeCategory(category)

      if (!name) {
        return { ok: false, message: '请输入分类名称' }
      }

      if (this.categories.some((item) => item.name === name)) {
        return { ok: false, message: '分类已存在' }
      }

      this.categories.push({
        id: normalized.id,
        name,
        type: normalized.type,
        icon: normalized.icon,
        imageUrl: normalized.imageUrl,
        categoryType: normalized.categoryType,
        color: normalized.color
      })
      this.persistCategories()
      return { ok: true, message: '已新增分类' }
    },
    deleteCategory(name) {
      const used = this.records.some((record) => record.category === name)
      if (used) {
        return { ok: false, message: '该分类已有记录，不能删除' }
      }

      this.categories = this.categories.filter((category) => category.name !== name)
      this.persistCategories()
      return { ok: true, message: '已删除分类' }
    },
    saveUserProfile(userProfile) {
      this.userProfile = userProfile
      try {
        Taro.setStorageSync(USER_STORAGE_KEY, userProfile)
      } catch (error) {}
    },
    logout() {
      this.userProfile = null
      try {
        Taro.removeStorageSync(USER_STORAGE_KEY)
      } catch (error) {}
    },
    updateBudget(budget) {
      return this.updateBudgetConfig({
        budget,
        threshold: this.budgetThreshold
      })
    },
    updateBudgetConfig({ budget, threshold }) {
      const nextBudget = Number(budget)
      const nextThreshold = Number(threshold)
      if (!nextBudget || nextBudget <= 0) {
        return false
      }
      if (!nextThreshold || nextThreshold <= 0 || nextThreshold > 100) {
        return false
      }

      this.budget = nextBudget
      this.budgetThreshold = nextThreshold
      try {
        Taro.setStorageSync(BUDGET_STORAGE_KEY, nextBudget)
        Taro.setStorageSync(BUDGET_THRESHOLD_STORAGE_KEY, nextThreshold)
      } catch (error) {}
      return true
    },
    persist() {
      try {
        Taro.setStorageSync(STORAGE_KEY, this.records)
      } catch (error) {}
    },
    persistCategories() {
      try {
        Taro.setStorageSync(CATEGORIES_STORAGE_KEY, this.categories)
      } catch (error) {}
    },
    today() {
      const now = new Date()
      return `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    }
  }
})
