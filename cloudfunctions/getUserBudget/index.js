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

exports.main = async () => {
  try {
    const { OPENID } = cloud.getWXContext()
    const mysqlPool = getPool()
    const [rows] = await mysqlPool.execute(
      'SELECT cloudID, monthlyBudget, overBudgetThreshold FROM wx_user WHERE cloudID = ? LIMIT 1',
      [OPENID]
    )

    const budget = rows[0] || null

    return {
      ok: true,
      cloudID: OPENID,
      budget: budget ? {
        cloudID: budget.cloudID,
        monthlyBudget: budget.monthlyBudget === null ? null : Number(budget.monthlyBudget),
        overBudgetThreshold: budget.overBudgetThreshold === null ? null : Number(budget.overBudgetThreshold)
      } : null
    }
  } catch (error) {
    console.error('getUserBudget failed', error)
    return {
      ok: false,
      message: error.message || 'get user budget failed',
      code: error.code || ''
    }
  }
}
