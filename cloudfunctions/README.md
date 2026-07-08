# 微信云开发 MySQL 接入

## 云环境

当前小程序代码指定云环境：

```js
// src/cloud.config.js
export const CLOUD_ENV_ID = 'cloud1-d9gg5jm2zee073442'
```

## MySQL 表

云函数 `syncUserProfile` 会连接 CloudBase MySQL，并写入已有表 `wx_user`。

表结构建议如下：

```sql
CREATE TABLE IF NOT EXISTS wx_user (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  cloudID VARCHAR(128) NOT NULL,
  avatarUrl TEXT,
  nickName VARCHAR(255),
  createdAt BIGINT NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_wx_user_cloudID (cloudID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

写入规则：

- `cloudID` 使用云函数里的 `OPENID`
- 如果 `cloudID` 不存在，新增一条用户记录
- 如果 `cloudID` 已存在，只覆盖 `avatarUrl` 和 `nickName`
- `createdAt` 保留首次创建时间

## 云函数环境变量

云函数已内置当前 CloudBase MySQL 连接信息，也可以用环境变量覆盖：

```text
MYSQL_HOST=sh-cynosdbmysql-grp-hocjt8m2.sql.tencentcdb.com
MYSQL_PORT=24956
MYSQL_USER=user
MYSQL_PASSWORD=已在云函数中配置
MYSQL_DATABASE=cloud1-d9gg5jm2zee073442
```

## 上传部署

在微信开发者工具中右键：

```text
cloudfunctions/syncUserProfile
```

选择：

```text
上传并部署：云端安装依赖
```

如果真机提示云函数 3 秒超时，请在云开发控制台把 `syncUserProfile` 的超时时间调整为 10 秒或更高。当前目录已提供 `config.json`：

```json
{
  "timeout": 10
}
```
