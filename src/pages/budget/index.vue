<template>
  <view class="manage-page">
    <view class="manage-header">
      <view>
        <text class="manage-title">预算管理</text>
        <text class="manage-subtitle">设置月度预算与阈值提醒</text>
      </view>
      <view class="header-icon">
        <AtIcon value="calendar" size="22" color="#3B82F6" />
      </view>
    </view>

    <view :class="['budget-hero', store.isBudgetWarning ? 'warning' : '']">
      <view class="hero-head">
        <text class="hero-label">本月预算</text>
        <text class="alert-pill">{{ store.budgetAlertPercent }}% 提醒</text>
      </view>
      <text class="hero-value">¥{{ formatMoney(store.budget) }}</text>
      <AtProgress
        :percent="Math.min(store.budgetPercent, 100)"
        :stroke-width="8"
        :color="store.isBudgetWarning ? '#EF4444' : '#3B82F6'"
      />
      <view class="budget-row">
        <text>已用 ¥{{ formatMoney(store.expenseTotal) }}</text>
        <text>剩余 ¥{{ formatMoney(remainingBudget) }}</text>
      </view>
      <view v-if="store.isBudgetWarning" class="warning-banner">
        <AtIcon value="alert-circle" size="16" color="#EF4444" />
        <text>{{ warningText }}</text>
      </view>
    </view>

    <view class="form-panel">
      <AtInput
        v-model:value="budgetValue"
        name="budget"
        title="月预算"
        type="digit"
        placeholder="请输入预算金额"
      />
      <AtInput
        v-model:value="thresholdValue"
        name="threshold"
        title="提醒阈值"
        type="digit"
        placeholder="请输入1-100，例如90"
      />
      <view class="threshold-note">
        <text>当本月支出达到预算的 {{ thresholdPreview }}% 时提醒。</text>
      </view>
    </view>

    <view class="tips-panel">
      <view v-for="tip in tips" :key="tip.title" class="tip-row">
        <view class="tip-dot"></view>
        <view>
          <text class="tip-title">{{ tip.title }}</text>
          <text class="tip-desc">{{ tip.desc }}</text>
        </view>
      </view>
    </view>

    <AtButton type="primary" circle class="save-btn" :loading="saveLoading || loadLoading" @tap="saveBudget">
      保存配置
    </AtButton>
  </view>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import Taro from '@tarojs/taro'
import { AtButton, AtIcon, AtInput, AtProgress } from 'taro-ui-vue3'
import { useExpenseStore } from '../../stores/expense'
import { getUserBudgetFromCloud, saveUserBudgetToCloud } from '../../services/budget'
import './index.scss'

const store = useExpenseStore()
const budgetValue = ref(String(store.budget))
const thresholdValue = ref(String(store.budgetThreshold))
const saveLoading = ref(false)
const loadLoading = ref(false)

const remainingBudget = computed(() => Math.max(store.budget - store.expenseTotal, 0))
const thresholdPreview = computed(() => {
  const value = Number(thresholdValue.value)
  return value > 0 && value <= 100 ? value : store.budgetAlertPercent
})
const warningText = computed(() => {
  if (store.budgetPercent >= 100) {
    return `已超出月预算 ${store.budgetPercent - 100}%`
  }
  return `支出已达到预算 ${store.budgetPercent}%，超过提醒阈值`
})

const tips = [
  { title: '按用户读取', desc: '预算配置会根据当前微信 cloudID 查询，只回显当前用户的数据。' },
  { title: '阈值提醒', desc: '例如设置90%，当支出达到预算90%时，页面会显示风险提醒。' }
]

const formatMoney = (value) => Number(value || 0).toLocaleString('zh-CN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
})

const getFunctionErrorMessage = (error, functionName, fallback) => {
  const rawMessage = error?.errMsg || error?.message || ''
  if (rawMessage.includes('FUNCTION_NOT_FOUND') || rawMessage.includes('-501000')) {
    return `请先部署${functionName}云函数`
  }
  return rawMessage || fallback
}

const applyBudgetConfig = ({ monthlyBudget, overBudgetThreshold }) => {
  const budget = Number(monthlyBudget)
  const threshold = Number(overBudgetThreshold)

  if (budget > 0 && threshold > 0 && threshold <= 100) {
    store.updateBudgetConfig({ budget, threshold })
    budgetValue.value = String(budget)
    thresholdValue.value = String(threshold)
  }
}

const loadBudget = async () => {
  if (loadLoading.value) {
    return
  }

  loadLoading.value = true

  try {
    const result = await getUserBudgetFromCloud()
    if (result.budget) {
      applyBudgetConfig(result.budget)
    }
  } catch (error) {
    Taro.showToast({
      title: getFunctionErrorMessage(error, 'getUserBudget', '获取预算配置失败'),
      icon: 'none'
    })
  } finally {
    loadLoading.value = false
  }
}

const saveBudget = async () => {
  if (saveLoading.value || loadLoading.value) {
    return
  }

  const monthlyBudget = Number(budgetValue.value)
  const overBudgetThreshold = Number(thresholdValue.value)
  const success = store.updateBudgetConfig({
    budget: monthlyBudget,
    threshold: overBudgetThreshold
  })

  if (!success) {
    Taro.showToast({
      title: '请输入有效预算和1-100的阈值',
      icon: 'none'
    })
    return
  }

  saveLoading.value = true

  try {
    const result = await saveUserBudgetToCloud({
      monthlyBudget,
      overBudgetThreshold
    })
    applyBudgetConfig(result)
    Taro.showToast({
      title: '已保存预算配置',
      icon: 'success'
    })
  } catch (error) {
    Taro.showToast({
      title: getFunctionErrorMessage(error, 'saveUserBudget', '保存预算配置失败'),
      icon: 'none'
    })
  } finally {
    saveLoading.value = false
  }
}

onMounted(() => {
  loadBudget()
})
</script>
