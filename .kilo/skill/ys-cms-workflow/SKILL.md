---
name: ys-cms-workflow
description: ⚠️ 备选工作流 - SuperPawers 不适用时使用，固定 worktree 模式
---

> **⚠️ 已降级为备选工作流**
> 主工作流已切换为 SuperPawers（`@using-superpawers`）。
> 仅在 SuperPawers 不适用时（如需要精确控制 worktree 分配）才使用此流程。

# ys-cms 开发工作流（备选）

适用于 `ys-cms` 项目的传统开发流程。

## 总览

```
需求 → ①架构(wt-plan) → ②编码(wt-code) → ③审查(agent_manager) → ④测试(agent_manager) → ⑤性能(agent_manager) → ⑥安全(agent_manager) → 闭环
```

## 流程规则

- **干活**（架构/编码）→ 进固定 worktree（wt-plan/wt-code），用 DeepSeek V4 Flash/max
- **给建议**（审查/测试/性能/安全）→ agent_manager 创建 worktree 指定模型，跑完保留不删
- **闭环** → 干活有变更则 merge 到 master → 同步全部固定 worktree；给建议无变更则确认完成

## 步骤详情

### ① 架构方案 — 进 wt-plan
agent: @架构设计
model: opencode-go/DeepSeek V4 Flash/max
合并: 否

### ② 编码实现 — 进 wt-code
agent: @代码
model: opencode-go/DeepSeek V4 Flash/max
合并: git merge --squash → master

### ③ 代码审查 — agent_manager
agent: @代码审查
model: baiduyun/kimi-k2.6
权限: edit=deny, bash=deny（只输出文本）
合并: 否

### ④ 测试建议 — agent_manager
agent: @测试编写
model: baiduyun/glm-5.1
权限: edit=deny, bash=deny（只输出文本）
合并: 否

### ⑤ 性能优化 — agent_manager
agent: @性能优化
model: baiduyun/glm-5.2
权限: edit=deny, bash=deny（只输出文本）
合并: 否

### ⑥ 安全审查 — agent_manager
agent: @安全审查
model: baiduyun/ernie-5.1
权限: edit=deny, bash=deny（只输出文本）
合并: 否

## 习惯（执行前必读）

- 一次性问完问题，不一个个问
- 前期问完中后期直接交付成品
- 显示格式：渠道/模型/variant
- 模型用对，不对先切换
- 启动时显示预计完成时间 + 当前模型
- DeepSeek 只干活，不用于给建议
- 给建议 agent 权限锁定，不能越权修改
- 先读代码再修改，并行执行独立操作
- 改完立即 build/test 验证
- 提交信息用中文
- 破坏性操作先告知
- 辅助任务用 baiduyun 低价模型，合并用 git 零 token
- 回复精简省 token
- 6 个固定 worktree 永不清除
- 给建议 worktree 跑完保留不删
- 干活有变更→merge→同步；给建议无变更→确认完成
