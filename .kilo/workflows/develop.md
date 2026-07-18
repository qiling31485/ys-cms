---
description: 开发流程 - SuperPawers 驱动，design→branch→plan→implement→review→verify
agent: 代码
---
# 开发工作流（SuperPawers）

## 流程规则
- **主流程**：SuperPawers（`@using-superpawers`），覆盖设计→分支→计划→实现→审查→验证
- **模型分配**：
  - 研究者/验证者 → DeepSeek V4 Flash（便宜快速）
  - 实现者/审查者 → DeepSeek V4 Flash/max（更强模型）
- **合并** → 实现完成后 git merge 到 master
- **备选流程**：复杂/特殊场景用 `@ys-cms-workflow`（固定 worktree 模式）

## 步骤（SuperPawers 自动编排）

### ① Brainstorming（设计）
skill：`@brainstorming`
产出：经批准的设计方案

### ② Git Branch（分支）
skill：`@using-git-branches`
产出：特性分支 + 基线检查

### ③ Writing Plans（计划）
skill：`@writing-plans`
产出：可执行的任务清单

### ④ Subagent-Driven Dev（实现）
skill：`@subagent-driven-development`
子 agent：researcher → implementer → reviewer → verifier
产出：代码变更 → git merge → master

### ⑤ Finish Branch（完成）
skill：`@finishing-a-development-branch`
产出：合并/PR/保留/丢弃

## 闭环检查
- 实现有变更 → git merge master
- 验证不通过 → 回到实现步骤修复
- 审查发现问题 → 修复后再验证

使用方式：`/develop` 然后描述需求
