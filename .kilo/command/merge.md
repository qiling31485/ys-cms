---
description: 自动合并所有 worktree 变更到主分支，零 token 消耗
---
# 自动合并流程

当前模型：git（纯 git 操作，零 token 消耗）
预计完成时间：<1 分钟

自动执行以下操作：
1. 遍历所有 `.kilo/worktrees/` 目录
2. 对每个有变更的 worktree：
   - 自动执行 `git merge --squash <branch>` 合并到 master
   - 自动提交
3. 输出合并结果摘要

执行：`/merge`
结果：我只看到最终合并报告
