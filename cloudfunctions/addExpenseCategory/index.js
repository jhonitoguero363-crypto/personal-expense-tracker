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

const normalizeCategoryType = (value) => Number(value) === 2 ? 2 : 1

exports.main = async (event) => {
  try {
    const name = String(event.name || '').trim()
    const imageUrl = String(event.imageUrl || '').trim()
    const categoryType = normalizeCategoryType(event.categoryType)
    const now = Date.now()

    if (!name) {
      return {
        ok: false,
        message: '请输入分类名称'
      }
    }

    const mysqlPool = getPool()
    const [result] = await mysqlPool.execute(
      'INSERT INTO expense_category (name, imageUrl, categoryType, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)',
      [name, imageUrl, categoryType, now, now]
    )

    return {
      ok: true,
      category: {
        id: result.insertId || 0,
        name,
        imageUrl,
        categoryType,
        createdAt: now,
        updatedAt: now
      }
    }
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return {
        ok: false,
        message: '分类已存在',
        code: error.code
      }
    }

    console.error('addExpenseCategory failed', error)
    return {
      ok: false,
      message: error.message || 'add expense category failed',
      code: error.code || ''
    }
  }
}
