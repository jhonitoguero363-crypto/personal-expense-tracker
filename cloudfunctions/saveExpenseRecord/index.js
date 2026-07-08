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

const normalizeDate = (value) => {
  const text = String(value || '').trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return text
  }
  if (/^\d{2}-\d{2}$/.test(text)) {
    return `${new Date().getFullYear()}-${text}`
  }
  return new Date().toISOString().slice(0, 10)
}

const getOrCreateCategoryId = async (mysqlPool, event, categoryType) => {
  const categoryId = Number(event.categoryId)
  if (categoryId > 0) {
    return categoryId
  }

  const categoryName = String(event.categoryName || event.category || '').trim()
  if (!categoryName) {
    return 0
  }

  const [rows] = await mysqlPool.execute(
    'SELECT id FROM expense_category WHERE name = ? AND categoryType = ? LIMIT 1',
    [categoryName, categoryType]
  )
  if (rows[0]?.id) {
    return Number(rows[0].id)
  }

  const now = Date.now()
  const imageUrl = String(event.imageUrl || (categoryType === 2 ? 'money' : 'bookmark')).trim()
  const [result] = await mysqlPool.execute(
    'INSERT INTO expense_category (name, imageUrl, categoryType, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)',
    [categoryName, imageUrl, categoryType, now, now]
  )

  return Number(result.insertId || 0)
}

exports.main = async (event) => {
  try {
    const { OPENID } = cloud.getWXContext()
    if (!OPENID) {
      return {
        ok: false,
        message: '未获取到用户 cloudID'
      }
    }

    const amount = Number(event.amount)
    if (!amount || amount <= 0) {
      return {
        ok: false,
        message: '请输入有效金额'
      }
    }

    const mysqlPool = getPool()
    const isIncome = event.type === 'income'
    const categoryType = isIncome ? 2 : 1
    const categoryId = await getOrCreateCategoryId(mysqlPool, event, categoryType)

    if (!categoryId) {
      return {
        ok: false,
        message: '请选择有效分类'
      }
    }

    const now = Date.now()
    const expenseAmount = isIncome ? 0 : amount
    const incomeAmount = isIncome ? amount : 0
    const expenseDate = normalizeDate(event.expenseDate || event.date)
    const remark = String(event.remark || event.note || event.title || '').trim()

    const [result] = await mysqlPool.execute(
      `INSERT INTO expense_record
        (cloudID, categoryId, expenseDate, createdAt, updatedAt, expenseAmount, incomeAmount, remark)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [OPENID, categoryId, expenseDate, now, now, expenseAmount, incomeAmount, remark]
    )

    return {
      ok: true,
      record: {
        id: result.insertId || 0,
        cloudID: OPENID,
        categoryId,
        expenseDate,
        createdAt: now,
        updatedAt: now,
        expenseAmount,
        incomeAmount,
        remark
      }
    }
  } catch (error) {
    console.error('saveExpenseRecord failed', error)
    return {
      ok: false,
      message: error.message || '保存记账记录失败',
      code: error.code || ''
    }
  }
}
