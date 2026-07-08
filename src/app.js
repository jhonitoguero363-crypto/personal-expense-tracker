import { createApp } from 'vue'
import { createPinia } from 'pinia'
import Taro from '@tarojs/taro'
import { CLOUD_ENV_ID } from './cloud.config'

import './app.scss'

const App = createApp({
  onShow(options) {
  },
  // 入口组件不需要实现 render 方法，即使实现了也会被 taro 所覆盖
})

if (Taro.getEnv() === Taro.ENV_TYPE.WEAPP && typeof wx !== 'undefined' && wx.cloud) {
  wx.cloud.init({
    env: CLOUD_ENV_ID || undefined,
    traceUser: true
  })
}

App.use(createPinia())

export default App
