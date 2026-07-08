import Taro from '@tarojs/taro'
import { CLOUD_ENV_ID } from '../cloud.config'

export const syncUserProfileToCloud = (userProfile) => new Promise((resolve, reject) => {
  if (Taro.getEnv() !== Taro.ENV_TYPE.WEAPP || typeof wx === 'undefined' || !wx.cloud) {
    resolve({
      skipped: true,
      reason: 'cloud is only available in WeChat Mini Program'
    })
    return
  }

  wx.cloud.callFunction({
    name: 'syncUserProfile',
    config: {
      env: CLOUD_ENV_ID
    },
    timeout: 15000,
    data: {
      userProfile
    },
    success: (res) => {
      if (res.result?.ok === false) {
        reject(res.result)
        return
      }

      if (!res.result || res.result.ok !== true) {
        reject({
          message: '云函数返回异常',
          result: res.result,
          raw: res
        })
        return
      }

      resolve(res.result || {})
    },
    fail: (error) => {
      reject({
        message: error.errMsg || 'call cloud function failed',
        errMsg: error.errMsg || '',
        raw: error
      })
    }
  })
})

export const uploadAvatarToCloud = (avatarUrl) => new Promise((resolve, reject) => {
  if (!avatarUrl || avatarUrl.startsWith('cloud://') || avatarUrl.startsWith('https://')) {
    resolve(avatarUrl || '')
    return
  }

  if (Taro.getEnv() !== Taro.ENV_TYPE.WEAPP || typeof wx === 'undefined' || !wx.cloud) {
    resolve(avatarUrl)
    return
  }

  const ext = avatarUrl.includes('.png') ? 'png' : 'jpg'

  wx.cloud.uploadFile({
    cloudPath: `avatars/${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`,
    filePath: avatarUrl,
    config: {
      env: CLOUD_ENV_ID
    },
    success: (res) => resolve(res.fileID || avatarUrl),
    fail: reject
  })
})
