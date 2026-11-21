# 课程内容维护

`front/src/services/catalog.js` 序列化既有课程数据，`backend/scripts/seed-content.js` 将四套内容及其初始结构写入 MySQL。初始化需先执行数据库迁移，再在仓库根目录运行 `npm run seed-content -w backend`。重复运行保留已发布版本。课程结构升级应提供明确的数据迁移，保留已发布内容和稳定标识。

| 类型 | 数据字段 | 对应学习页 |
|---|---|---|
| `poems` | `items` 诗词，`themes` 主题，`stages` 学段 | 首页推荐、古诗列表和详情 |
| `pinyin` | `initials` 声母，`finals` 韵母，`special` 整体认读，`recipes` 拼读配方，`sounds` 读音 | 拼音认读、跟读和练习 |
| `english` | `alphabet` 字母，`categories` 主题，`words` 单词，`scenes` 情景剧，`games` 闯关 | 英语学习和练习 |
| `geography` | `regions` 地区，`provinces` 省和城市，`cityHighlights` 城市补充资料，`quiz` 题目 | 地理地图、城市百科和问答 |

管理端按课程读取 `{value, revision}`。修改已有记录的内容并提交原 `revision`，保存成功后版本递增。标识、已有对象字段、数组长度与位置、地理名称和其他有业务引用的字段应保持原样。大九九题目由乘法课程规则生成，地图矢量数据由版本库维护。两者的个人学习进度均由后端记录。

拼音部分的配方会复用声母、韵母、整体认读或其他配方的声调例词。数据目录仅在其原始归属处提供可编辑的 `tones`。一处编辑会更新复用它的所有课程入口。

学习端在课程页初始化前加载各课程快照，验证结构后将内容填回现有数据对象。旧版或损坏的快照保留该课程的随包默认数据。笔迹和学习进度使用独立的用户数据接口。
