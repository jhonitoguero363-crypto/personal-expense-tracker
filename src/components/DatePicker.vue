<template>
  <picker
    mode="date"
    fields="day"
    :value="pickerValue"
    :start="start"
    :end="end"
    @change="handleChange"
  >
    <view class="date-picker">
      <text class="date-picker__label">{{ label }}</text>
      <view class="date-picker__value">
        <text :class="{ placeholder: !modelValue }">{{ displayValue }}</text>
        <AtIcon value="chevron-right" size="18" color="#CBD5E1" />
      </view>
    </view>
  </picker>
</template>

<script setup>
import { computed } from 'vue'
import { AtIcon } from 'taro-ui-vue3'

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  label: {
    type: String,
    default: '日期'
  },
  placeholder: {
    type: String,
    default: '请选择日期'
  },
  start: {
    type: String,
    default: '2020-01-01'
  },
  end: {
    type: String,
    default: '2035-12-31'
  }
})

const emit = defineEmits(['update:modelValue', 'change'])

const toFullDate = (value) => {
  if (!value) {
    return new Date().toISOString().slice(0, 10)
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value
  }

  if (/^\d{2}-\d{2}$/.test(value)) {
    return `${new Date().getFullYear()}-${value}`
  }

  return new Date().toISOString().slice(0, 10)
}

const toShortDate = (value) => value.slice(5)

const pickerValue = computed(() => toFullDate(props.modelValue))

const displayValue = computed(() => {
  if (!props.modelValue) {
    return props.placeholder
  }

  const date = toFullDate(props.modelValue)
  const [year, month, day] = date.split('-')
  return `${year}年${month}月${day}日`
})

const handleChange = (event) => {
  const value = event.detail.value
  const shortValue = toShortDate(value)
  emit('update:modelValue', shortValue)
  emit('change', {
    value: shortValue,
    fullValue: value
  })
}
</script>
