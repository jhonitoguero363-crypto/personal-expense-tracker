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
    const mysqlPool = getPool()
    const [rows] = await mysqlPool.execute(
      'SELECT id, name, imageUrl, categoryType, createdAt, updatedAt FROM expense_category ORDER BY categoryType ASC, id ASC'
    )

    return {
      ok: true,
      categories: rows.map((item) => ({
        id: item.id,
        name: item.name,
        imageUrl: item.imageUrl || 'bookmark',
        categoryType: Number(item.categoryType) === 2 ? 2 : 1,
        createdAt: item.createdAt || 0,
        updatedAt: item.updatedAt || 0
      }))
    }
  } catch (error) {
    console.error('getExpenseCategories failed', error)
    return {
      ok: false,
      message: error.message || 'get expense categories failed',
      code: error.code || ''
    }
  }
}
