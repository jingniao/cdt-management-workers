# CDT-Management Workers

部署在 Cloudflare 上的阿里云 CDT 实例管理面板，支持单机保活、联合换班、流量超限停机、DDNS 和通知。

## 一键部署

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/jingniao/cdt-management-workers)

1. 点击上方按钮，按提示连接 GitHub 和 Cloudflare 账号。
2. 填写下面两个密钥，其他配置部署后在面板中填写。
3. 在 Cloudflare D1 创建或选择自己的 `cdt-management` 数据库。将 UUID 填入 Worker 的「设置 → 构建 → 变量和机密」中的生产构建变量 `D1_DATABASE_ID`（不是运行时变量）。
4. 构建命令使用 `npm run build`，部署命令使用 `npm run deploy`。部署会先应用数据库迁移。
5. 部署完成后，打开生成的访问地址。

| 必填项 | 填写内容 |
| --- | --- |
| `SESSION_SECRET` | 独立生成的 64 位随机十六进制字符串，用于登录会话和首次初始化验证 |
| `ENCRYPTION_KEY` | 32 字节随机值的 Base64 编码（44 个字符），用于加密保存凭据 |

电脑安装 Node.js 后，可分别运行以下命令生成：

```bash
# SESSION_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# ENCRYPTION_KEY
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

**请备份两个密钥，更新时保持原值。ENCRYPTION_KEY 丢失或更换后，已有凭据将无法解密。**

## 首次使用

1. 在自己的面板地址输入 `SESSION_SECRET`，创建管理员用户名和登录密码；之后只用用户名和密码登录。
2. 进入「服务器」，添加阿里云 AccessKey ID、AccessKey Secret、地域、实例 ID，并设置流量配额和停机阈值。
3. 配置保活或换班后，回到概览点击「立即同步」，检查运行状态和最近事件。

## 获取阿里云 AccessKey

推荐使用专用 RAM 用户，避免使用阿里云主账号的密钥。

1. 登录 [RAM 控制台（国内站）](https://ram.console.aliyun.com/users)或[国际站](https://ram.console.alibabacloud.com/users)，进入「身份管理 → 用户」，创建一个专用用户。
2. 给该用户添加所需权限：

   | 权限策略 | 用途 |
   | --- | --- |
   | `AliyunECSFullAccess` | 查询、启动和停止 ECS 实例 |
   | `AliyunCDTReadOnlyAccess` | 查询 CDT 流量 |
   | `AliyunBSSReadOnlyAccess` | 查询账单和余额，不使用费用功能可不添加 |

3. 打开用户详情，在「认证管理 → AccessKey」中创建 AccessKey，按提示完成验证。
4. 保存生成的 **AccessKey ID** 和 **AccessKey Secret**。Secret 仅在创建时显示，请立即妥善保存，不要提交到 GitHub 或发送到聊天中。

密钥应来自实例所属的阿里云账号；国内站与国际站请分别使用对应站点的账号。

## 面板配置

| 功能 | 操作 |
| --- | --- |
| 单机保活 | 在「单机保活」添加服务器，按需设置运行时段和日期 |
| 联合换班 | 在「联合换班」新建组，选择至少两台服务器，设置顺序和排班周期 |
| DDNS | 先在 Cloudflare 创建 A 记录；在「设置 → DDNS」填写 Token 并开启，再到「DNS」添加记录名并绑定服务器或换班组 |
| 费用 | 在「服务器」查看实例月费、账户当月总账单和余额。悬停在账户金额上查看产品明细。同一账号下的实例显示相同的账户账单，请勿累加 |
| 通知 | 「设置 → 通知」可单独关闭开关机提醒。事件通知和日报按实例列出流量、费用、账户余额及前五项产品明细 |
| Telegram | 在「设置 → 通知」填写 Bot Token 和 Chat ID，开启后发送测试 |
| 邮件 | 填写兼容的 HTTPS 邮件转发地址、收件人和可选认证密钥；不支持直接填写 SMTP 主机 |
| Webhook | 填写接收地址，按需设置请求头和请求体，再发送测试 |

Cloudflare Token 需要目标域名的 **DNS 编辑**权限；自动查找 Zone 时还需 **Zone 读取**权限。

同一台服务器不要同时配置单机保活和联合换班。系统每 5 分钟自动巡检一次；发送测试后，记得点击「保存」让设置生效。

CDT 流量查询超时或遇到临时网络错误时，当轮再查一次（首次最多 12 秒，重试最多 4 秒）。事件按连续失败的巡检轮数计数，恢复后清零。开关机指令不参与这次重试。

当日流量按面板时区计算，取当天最后一次与首次有效采样的差值。没有采样时显示「—」。通知包含所有实例的用量和账单，请确认接收渠道。

页面可见时每 60 秒刷新，切到后台时暂停；操作后立即刷新。账单默认每 6 小时查询，也可手动刷新。已结束事件保留 7 天，流量历史保留 72 小时。巡检间隔内发生的异常或超限要等下一轮才处理，开停机完成确认可能再等一轮。

## 更新已有部署

先把当前绑定的 D1 数据库 UUID 保存为生产构建变量 `D1_DATABASE_ID`，再更新代码。保留原来的 Worker 名称和两个密钥。迁移和发布都使用该变量，临时配置用完自动删除，不用把真实 ID 写入仓库。

本地已有部署可在当前终端设置同名环境变量，或沿用已填好 ID 的本地 `wrangler.toml`。环境变量优先。

## 命令行一键部署（可选）

需要 Node.js 22.13+、Git 和 Bash。

```bash
git clone https://github.com/jingniao/cdt-management-workers.git
cd cdt-management-workers
npx wrangler login
npm run deploy:all
```

首次运行脚本会创建数据库，将 ID 保存在 Git 忽略的 `.d1-database-id` 文件中。再次运行时复用原库，只询问缺失的密钥。

---

基于 [BeacherZ/cdt-management](https://github.com/BeacherZ/cdt-management)，界面参考 [wang4386/CDT-Monitor](https://github.com/wang4386/CDT-Monitor)。[MIT 许可](LICENSE) · [致谢](NOTICE.md)
