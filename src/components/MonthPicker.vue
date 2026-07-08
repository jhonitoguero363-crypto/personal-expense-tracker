<template>
  <picker
    mode="date"
    fields="month"
    :value="pickerValue"
    :start="start"
    :end="end"
    @change="handleChange"
  >
    <view class="month-picker">
      <text>{{ displayValue }}</text>
      <AtIcon value="chevron-down" size="14" color="#3B82F6" />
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
  start: {
    type: String,
    default: '2020-01'
  },
  end: {
    type: String,
    default: '2035-12'
  }
})

const emit = defineEmits(['update:modelValue', 'change'])

const currentMonth = () => new Date().toISOString().slice(0, 7)

const normalizeMonth = (value) => {
  if (/^\d{4}-\d{2}$/.test(value)) {
    return value
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value.slice(0, 7)
  }

  return currentMonth()
}

const pickerValue = computed(() => normalizeMonth(props.modelValue))
const displayValue = computed(() => normalizeMonth(props.modelValue).replace('-', '.'))

const handleChange = (event) => {
  const value = normalizeMonth(event.detail.value)
  emit('update:modelValue', value)
  emit('change', value)
}
</script>
