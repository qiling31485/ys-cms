---
description: 自动合并/清理 worktree，零 token 消耗
---
# 自动合并流程

当前模型：git（纯 git 操作，零 token 消耗）
预计完成时间：<1 分钟

自动执行以下操作：
1. 遍历所有 `.kilo/worktrees/` 目录
2. 对每个 worktree：
   - 有变更 → `git merge --squash` 合并到 master 并提交
   - **无变更（已完成的建议类任务）→ 自动删除 worktree 和分支**
3. 清理 agent-manager.json 中的失效条目
4. 输出合并/清理结果摘要

执行：`/merge`
结果：我只看到最终报告
