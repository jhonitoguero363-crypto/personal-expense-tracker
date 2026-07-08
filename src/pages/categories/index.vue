<template>
  <view class="manage-page">
    <view class="manage-header">
      <view>
        <text class="manage-title">分类管理</text>
        <text class="manage-subtitle">新增或删除记账分类</text>
      </view>
      <view class="header-icon">
        <AtIcon value="bullet-list" size="22" color="#3B82F6" />
      </view>
    </view>

    <view class="create-panel">
      <view class="type-switch">
        <text :class="{ active: form.type === 'expense' }" @tap="setType('expense')">支出</text>
        <text :class="{ active: form.type === 'income' }" @tap="setType('income')">收入</text>
      </view>

      <AtInput
        v-model:value="form.name"
        name="category"
        title="分类名称"
        placeholder="例如：旅行、宠物、副业"
      />

      <view class="icon-picker">
        <text class="field-label">分类图标</text>
        <view class="icon-grid">
          <view
            v-for="icon in iconOptions"
            :key="icon.value"
            :class="['icon-option', form.imageUrl === icon.value ? 'selected' : '']"
            :style="iconOptionStyle(icon)"
            @tap="selectIcon(icon.value)"
          >
            <AtIcon :value="icon.value" size="21" :color="form.imageUrl === icon.value ? '#ffffff' : icon.color" />
          </view>
        </view>
      </view>

      <AtButton type="primary" circle class="add-btn" :loading="submitLoading" @tap="addCategory">新增分类</AtButton>
    </view>

    <view class="category-section">
      <view class="section-head">
        <text class="section-title">支出分类</text>
        <text class="section-sub">{{ listLoading ? '加载中' : `${expenseCategories.length} 个` }}</text>
      </view>
      <view v-for="category in expenseCategories" :key="category.name" class="category-row">
        <view class="category-icon" :style="categoryIconStyle(category)">
          <AtIcon :value="category.icon" size="18" :color="category.color" />
        </view>
        <view class="category-main">
          <text class="category-name">{{ category.name }}</text>
          <text class="category-meta">{{ categoryUsedCount(category.name) }} 笔记录</text>
        </view>
        <view class="delete-btn" @tap="deleteCategory(category)">
          <AtIcon value="trash" size="18" color="#EF4444" />
        </view>
      </view>
    </view>

    <view class="category-section">
      <view class="section-head">
        <text class="section-title">收入分类</text>
        <text class="section-sub">{{ listLoading ? '加载中' : `${incomeCategories.length} 个` }}</text>
      </view>
      <view v-for="category in incomeCategories" :key="category.name" class="category-row">
        <view class="category-icon" :style="categoryIconStyle(category)">
          <AtIcon :value="category.icon" size="18" :color="category.color" />
        </view>
        <view class="category-main">
          <text class="category-name">{{ category.name }}</text>
          <text class="category-meta">{{ categoryUsedCount(category.name) }} 笔记录</text>
        </view>
        <view class="delete-btn" @tap="deleteCategory(category)">
          <AtIcon value="trash" size="18" color="#EF4444" />
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import Taro from '@tarojs/taro'
import { AtButton, AtIcon, AtInput } from 'taro-ui-vue3'
import { useExpenseStore } from '../../stores/expense'
import { addExpenseCategoryToCloud, getExpenseCategoriesFromCloud } from '../../services/category'
import './index.scss'

const store = useExpenseStore()

const form = reactive({
  name: '',
  type: 'expense',
  imageUrl: 'bookmark'
})

const submitLoading = ref(false)
const listLoading = ref(false)

const iconOptions = [
  { value: 'bookmark', color: '#64748B' },
  { value: 'shopping-bag', color: '#F59E0B' },
  { value: 'shopping-cart', color: '#EC4899' },
  { value: 'map-pin', color: '#3B82F6' },
  { value: 'home', color: '#10B981' },
  { value: 'heart', color: '#EF4444' },
  { value: 'play', color: '#8B5CF6' },
  { value: 'money', color: '#10B981' },
  { value: 'credit-card', color: '#0EA5E9' },
  { value: 'calendar', color: '#6366F1' },
  { value: 'star', color: '#F97316' },
  { value: 'tag', color: '#14B8A6' },
  { value: 'tags', color: '#06B6D4' },
  { value: 'phone', color: '#84CC16' },
  { value: 'camera', color: '#A855F7' }
]

const expenseCategories = computed(() => store.categories.filter((category) => category.type === 'expense'))
const incomeCategories = computed(() => store.categories.filter((category) => category.type === 'income'))
const selectedIconColor = computed(() => iconOptions.find((icon) => icon.value === form.imageUrl)?.color || '#3B82F6')

const categoryUsedCount = (name) => store.records.filter((record) => record.category === name).length

const setType = (type) => {
  form.type = type
  form.imageUrl = type === 'income' ? 'money' : 'bookmark'
}

const selectIcon = (icon) => {
  form.imageUrl = icon
}

const iconOptionStyle = (icon) => {
  const isSelected = form.imageUrl === icon.value
  return {
    borderColor: isSelected ? icon.color : `${icon.color}30`,
    backgroundColor: isSelected ? icon.color : `${icon.color}12`,
    boxShadow: isSelected ? `0 12px 24px ${icon.color}30` : 'none'
  }
}

const categoryIconStyle = (category) => ({
  backgroundColor: `${category.color}14`,
  borderColor: `${category.color}24`
})

const getFunctionErrorMessage = (error, functionName, fallback) => {
  const rawMessage = error?.errMsg || error?.message || ''
  if (rawMessage.includes('FUNCTION_NOT_FOUND') || rawMessage.includes('-501000')) {
    return `请先部署${functionName}云函数`
  }
  return rawMessage || fallback
}

const loadCategories = async () => {
  if (listLoading.value) {
    return
  }

  listLoading.value = true

  try {
    const result = await getExpenseCategoriesFromCloud()
    if (Array.isArray(result.categories)) {
      store.setCategories(result.categories)
    }
  } catch (error) {
    Taro.showToast({
      title: getFunctionErrorMessage(error, 'getExpenseCategories', '获取分类失败'),
      icon: 'none'
    })
  } finally {
    listLoading.value = false
  }
}

const addCategory = async () => {
  if (submitLoading.value) {
    return
  }

  const categoryType = form.type === 'income' ? 2 : 1
  const payload = {
    name: String(form.name || '').trim(),
    imageUrl: form.imageUrl,
    categoryType
  }

  if (!payload.name) {
    Taro.showToast({ title: '请输入分类名称', icon: 'none' })
    return
  }

  submitLoading.value = true

  try {
    const cloudResult = await addExpenseCategoryToCloud(payload)
    const category = cloudResult.category || payload
    const result = store.addCategory({
      id: category.id,
      name: category.name,
      type: category.categoryType === 2 ? 'income' : 'expense',
      categoryType: category.categoryType,
      imageUrl: category.imageUrl,
      icon: category.imageUrl,
      color: selectedIconColor.value
    })

    Taro.showToast({
      title: result.message,
      icon: result.ok ? 'success' : 'none'
    })

    if (result.ok) {
      form.name = ''
      form.imageUrl = form.type === 'income' ? 'money' : 'bookmark'
    }
  } catch (error) {
    Taro.showToast({
      title: getFunctionErrorMessage(error, 'addExpenseCategory', '新增分类失败'),
      icon: 'none'
    })
  } finally {
    submitLoading.value = false
  }
}

const deleteCategory = (category) => {
  const result = store.deleteCategory(category.name)
  Taro.showToast({
    title: result.message,
    icon: result.ok ? 'success' : 'none'
  })
}

onMounted(() => {
  loadCategories()
})
</script>
