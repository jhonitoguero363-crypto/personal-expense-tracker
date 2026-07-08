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

const validateMysqlConfig = () => {
  const missing = ['host', 'user', 'password', 'database'].filter((key) => !MYSQL_CONFIG[key])

  if (missing.length) {
    throw new Error(`Missing MySQL config: ${missing.join(', ')}`)
  }
}

const getPool = () => {
  validateMysqlConfig()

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
    const userProfile = event.userProfile || {}
    const now = Date.now()
    const userData = {
      cloudID: OPENID,
      avatarUrl: userProfile.avatarUrl || '',
      nickName: userProfile.nickName || ''
    }

    const mysqlPool = getPool()
    const [existedRows] = await mysqlPool.execute(
      'SELECT id, cloudID, avatarUrl, nickName, monthlyBudget, overBudgetThreshold, createdAt FROM wx_user WHERE cloudID = ? LIMIT 1',
      [userData.cloudID]
    )

    if (existedRows.length) {
      const savedUser = existedRows[0]

      return {
        ok: true,
        existed: true,
        userId: savedUser.id || 0,
        affectedRows: 0,
        insertId: 0,
        cloudID: OPENID,
        openid: OPENID,
        savedUser,
        syncedAt: now
      }
    }

    const [result] = await mysqlPool.execute(
      'INSERT INTO wx_user (cloudID, avatarUrl, nickName, createdAt) VALUES (?, ?, ?, ?)',
      [userData.cloudID, userData.avatarUrl, userData.nickName, now]
    )

    return {
      ok: true,
      existed: false,
      userId: result.insertId || 0,
      affectedRows: result.affectedRows || 0,
      insertId: result.insertId || 0,
      cloudID: OPENID,
      openid: OPENID,
      savedUser: {
        id: result.insertId || 0,
        ...userData,
        createdAt: now
      },
      syncedAt: now
    }
  } catch (error) {
    console.error('syncUserProfile failed', error)
    return {
      ok: false,
      message: error.message || error.errMsg || 'sync user profile failed',
      errMsg: error.errMsg || '',
      code: error.code || ''
    }
  }
}
