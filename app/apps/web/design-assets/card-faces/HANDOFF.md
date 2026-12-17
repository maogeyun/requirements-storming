# 需求风暴 48+1 职场卡面 v1.2 · 资产交接

本目录只交接参考图、短说明映射与视觉锁。**牌桌像素实现仍 Hold。** 细则文案不进卡面网格，继续放在卡牌详情。

规则真源仍是四张卡表里的 `effectText` / `mechanismText` / `conditionText`，本交接不改这些字段。

## Figma

- 页总览：https://www.figma.com/design/akVTuyMNu1yfCeSyynLmAo?node-id=91-1041
- 文件：`akVTuyMNu1yfCeSyynLmAo`
- 页名：`11 · 需求风暴 · 卡面 v1.2`

### 节点索引

| 帧 | Node | 参考 PNG |
|---|---|---|
| 页总览 | `91:1041` | `reference/page-overview-91-1041.png` |
| Cover / 索引 | `94:794` | `reference/cover-94-794.png` |
| 00 · Masters | `92:2` | `reference/masters-92-2.png` |
| 母版 Card/Action 112×140 | `92:421` | 见 Masters |
| 母版 Card/Event 112×140 | `92:431` | 见 Masters |
| 母版 Card/OKR 112×140 | `92:440` | 见 Masters |
| 母版 Card/Demand 280×224 | `92:451` | 见 Masters |
| 母版 Card/Status token 88 | `92:470` | 见 Masters |
| 母版 Card/Back 112×140 | `92:477` | 见 Masters |
| A · 行动牌 23 | `93:23` | `reference/A-action-93-23.png` |
| B · 事件牌 9 | `93:406` | `reference/B-event-93-406.png` |
| C · 需求卡 6（横版） | `93:705` | `reference/C-demand-93-705.png` |
| D · 隐藏 OKR 6 | `93:547` | `reference/D-okr-93-547.png` |
| E · 状态标记 4 | `93:651` | `reference/E-status-93-651.png` |
| F · 卡背 1 | `93:858` | `reference/F-back-93-858.png` |
| G · 选中态 + 代表卡条 | `94:556` | `reference/G-selection-94-556.png` |
| 短说明 3× 特写 | （抽检特写） | `reference/closeup-desc-samples-3x.png` |

Cover：https://www.figma.com/design/akVTuyMNu1yfCeSyynLmAo?node-id=94-794

源稿备忘：`source/2026-10-09-requirements-storming-card-faces-report.md`、`source/2026-10-09-requirements-storming-card-faces-copy-review.md`、`source/desc.json`。

## 48+1 清单

公式：**48 张正面 + 1 张卡背**。brief 里的「49 正面」是笔误。暗标冲刺规则卡常驻桌面、不进抽牌堆，本轮不画。不发明 `C-08`～`C-11`。

| 组 | 数量 | cardId | 框 |
|---|---|---|---|
| 行动 | 23 | `S-01..08` `B-01..05` `C-01..07` `C-12..14` | `112×140` |
| 事件 | 9 | `E-01..09` | `112×140` |
| 需求 | 6 | `R-01..06` | 横版 `280×224`，底栏里程碑节点 `40 / 100 / 160 / 200` |
| OKR | 6 | `O-01..06` | `112×140` |
| 状态 | 4 | `Bug` `个人债` `公共债` `垫底` | `88×88` |
| 卡背 | 1 | `CARD_BACK` | `112×140` |

44 张抽牌卡与 `@rs/game-data` 四张表 1:1：`action-cards.json` / `event-cards.json` / `requirement-cards.json` / `okr-cards.json`。

机器可读清单与短说明：

```ts
import {
  cardFaces,
  cardFaceShortDesc,
  CARD_FACE_VISUAL_LOCKS,
  CARD_FACE_REFERENCE_PNGS,
} from "@rs/game-data";
```

JSON 真源：`app/packages/game-data/src/data/card-faces.json`。本目录另有一份同内容副本 `card-faces.json`，方便只打开交接目录时对照。

每张正面带 `cardId`、`group`、`frame`、一行 `shortDesc`。短说明对齐 `desc.json`：正面 ≤14 字、单行；状态标记 ≤8 字。`CARD_BACK` 无短说明、无字。

## 卡面公式

每张正面只有：编号 + 1 个语义图标 + 卡名一行 + 关键数字 + **一行短说明**。行动牌另有右上稀有度宝石。需求横版底栏保留里程碑空心节点。效果细则、达成条件、分支规则不上卡。

## 视觉 / 颜色锁

| 角色 | 锁 |
|---|---|
| 正面底 | `#E8E4D9` |
| 卡名 | `#2C3036` |
| 短说明 | `#2C3036` @ 70%（`rgba(44,48,54,0.7)`，约 `#646666`） |
| 编号 | `#9A9488` |
| 卡背 | 石墨 `#2C3036` / 曲光 `#3E444C` |
| 稀有度宝石（仅行动牌） | N `#9A9488`；R `#E8E4D9` + `#2C3036` 1.5px 描边；E `#E85D04` |
| 行动黄 `#F5C518` | **只**用于选中描边示意（G 帧 `94:576`）。禁止画进卡面图案 |
| 金属金 `#C4A35A` / `#E8D5A3` | 卡面上出现次数 **0** |

禁止：类别彩虹底、CRT / 霓虹、绒布绿、木纹。整套正面浅卡底 + 深字。

## 边界

- 像素 UI：**Hold**。本交接不改 `/play`、不改 `globals.css`、不接 live 渲染或交互。
- 细则文案：留在卡牌详情。网格卡面只放一行短说明。
- 规则真源：现有 `effectText`（及需求/OKR 的机制与条件文案）保持 SSOT，本目录与 `card-faces.json` 只提供展示用短说明。
- 与职场色板 token 交接、Steamworks 切片分开落地，互不改对方范围。
