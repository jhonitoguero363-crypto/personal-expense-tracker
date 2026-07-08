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
  connectTimeout: 1500
}

exports.main = async () => {
  let connection

  try {
    const startedAt = Date.now()
    connection = await mysql.createConnection(MYSQL_CONFIG)
    const [rows] = await connection.execute('SELECT 1 AS ok, DATABASE() AS databaseName, NOW() AS serverTime')

    return {
      ok: true,
      costMs: Date.now() - startedAt,
      host: MYSQL_CONFIG.host,
      port: MYSQL_CONFIG.port,
      database: MYSQL_CONFIG.database,
      result: rows[0]
    }
  } catch (error) {
    console.error('testMysqlConnection failed', error)
    return {
      ok: false,
      host: MYSQL_CONFIG.host,
      port: MYSQL_CONFIG.port,
      database: MYSQL_CONFIG.database,
      message: error.message || 'mysql connection failed',
      code: error.code || '',
      errno: error.errno || '',
      sqlState: error.sqlState || ''
    }
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
