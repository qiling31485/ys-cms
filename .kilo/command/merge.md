---
description: 合并 worktree 变更到主分支，节省 token 的高效闭环流程
---
# Worktree 自动合并流程

预计完成时间：2-5 分钟
当前模型：opencode-go/DeepSeek V4 Flash/low（合并审查用最低 variant，省 token）

## 步骤
1. 列出所有 `.kilo/worktrees/` 中未合并的变更
2. 对每个 worktree：
   - `git diff --stat main..worktree-branch` 查看变更概览
   - 低 token 审查变更内容
   - 确认无冲突后执行 `git merge --squash`
3. 提交合并结果到 master

运行方式：`/merge` 或在 Agent Manager 中执行
