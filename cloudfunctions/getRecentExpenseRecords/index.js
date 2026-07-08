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

const formatDate = (value) => {
  if (!value) {
    return ''
  }

  if (value instanceof Date) {
    return value.toISOString().slice(0, 10)
  }

  return String(value).slice(0, 10)
}

exports.main = async (event) => {
  try {
    const { OPENID } = cloud.getWXContext()
    const mysqlPool = getPool()
    const monthRange = Math.min(Math.max(Number(event.monthRange) || 1, 1), 12)

    const [rows] = await mysqlPool.execute(
      `SELECT
        r.id,
        r.cloudID,
        r.categoryId,
        r.expenseDate,
        r.createdAt,
        r.updatedAt,
        r.expenseAmount,
        r.incomeAmount,
        r.remark,
        c.name AS categoryName,
        c.imageUrl,
        c.categoryType
       FROM expense_record r
       LEFT JOIN expense_category c ON c.id = r.categoryId
       WHERE r.cloudID = ?
         AND r.expenseDate >= DATE_SUB(CURDATE(), INTERVAL ? MONTH)
       ORDER BY r.expenseDate DESC, r.createdAt DESC, r.id DESC
       LIMIT 100`,
      [OPENID, monthRange]
    )

    return {
      ok: true,
      records: rows.map((item) => {
        const incomeAmount = Number(item.incomeAmount || 0)
        const expenseAmount = Number(item.expenseAmount || 0)
        const type = incomeAmount > 0 ? 'income' : 'expense'
        const amount = type === 'income' ? incomeAmount : expenseAmount
        const category = item.categoryName || (type === 'income' ? '收入' : '支出')

        return {
          id: item.id,
          cloudID: item.cloudID,
          categoryId: item.categoryId,
          category,
          title: category,
          type,
          amount,
          date: formatDate(item.expenseDate).slice(5),
          fullDate: formatDate(item.expenseDate),
          note: item.remark || '',
          imageUrl: item.imageUrl || '',
          categoryType: Number(item.categoryType) === 2 ? 2 : 1,
          createdAt: item.createdAt || 0,
          updatedAt: item.updatedAt || 0
        }
      })
    }
  } catch (error) {
    console.error('getRecentExpenseRecords failed', error)
    return {
      ok: false,
      message: error.message || 'get recent expense records failed',
      code: error.code || ''
    }
  }
}
