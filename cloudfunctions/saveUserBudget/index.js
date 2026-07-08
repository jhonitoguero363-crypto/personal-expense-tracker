const cloud = require('wx-server-sdk')
const mysql = require('mysql2/promise')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const MYSQL_CONFIG = {
  host: process.env.MYSQL_HOST || 'sh-cynosdbmysql-grp-hocjt8m2.sql.tencentcdb.com',
  port: Number(process.env.MYSQL_PORT || 24956),
  user: process.env.MYSQL_USER || 'user',
  password: process.env.MYSQL_PASSWORD || '~lc940907',
  database: process.env.MYSQL_DATABASE || 'cloud1-d9gg5jm2zee073442',
  charset: 'utf8mb4',
  connectTimeout: 1500,
  enableKeepAlive: true
}

let pool

const getPool = () => {
  if (!pool) {
    pool = mysql.createPool({
      ...MYSQL_CONFIG,
      waitForConnections: true,
      connectionLimit: 2,
      queueLimit: 0
    })
  }

  return pool
}

exports.main = async (event) => {
  try {
    const { OPENID } = cloud.getWXContext()
    const monthlyBudget = Number(event.monthlyBudget)
    const overBudgetThreshold = Number(event.overBudgetThreshold)
    const now = Date.now()

    if (!monthlyBudget || monthlyBudget <= 0) {
      return {
        ok: false,
        message: '请输入有效月预算'
      }
    }

    if (!overBudgetThreshold || overBudgetThreshold <= 0 || overBudgetThreshold > 100) {
      return {
        ok: false,
        message: '请输入1-100之间的提醒阈值'
      }
    }

    const mysqlPool = getPool()
    await mysqlPool.execute(
      `INSERT INTO wx_user (cloudID, avatarUrl, nickName, monthlyBudget, overBudgetThreshold, createdAt)
       VALUES (?, '', '', ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         monthlyBudget = VALUES(monthlyBudget),
         overBudgetThreshold = VALUES(overBudgetThreshold)`,
      [OPENID, monthlyBudget, overBudgetThreshold, now]
    )

    return {
      ok: true,
      cloudID: OPENID,
      monthlyBudget,
      overBudgetThreshold
    }
  } catch (error) {
    console.error('saveUserBudget failed', error)
    return {
      ok: false,
      message: error.message || 'save user budget failed',
      code: error.code || ''
    }
  }
}
