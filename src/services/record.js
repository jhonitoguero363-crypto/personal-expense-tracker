import Taro from '@tarojs/taro'
import { CLOUD_ENV_ID } from '../cloud.config'

const callRecordFunction = (name, data = {}) => new Promise((resolve, reject) => {
  if (Taro.getEnv() !== Taro.ENV_TYPE.WEAPP || typeof wx === 'undefined' || !wx.cloud) {
    resolve({
      skipped: true,
      ok: true,
      records: [],
      data
    })
    return
  }

  wx.cloud.callFunction({
    name,
    config: {
      env: CLOUD_ENV_ID
    },
    timeout: 15000,
    data,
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

      resolve(res.result)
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

export const saveExpenseRecordToCloud = (record) => callRecordFunction('saveExpenseRecord', record)

export const getRecentExpenseRecordsFromCloud = () => callRecordFunction('getRecentExpenseRecords', {
  monthRange: 1
})
