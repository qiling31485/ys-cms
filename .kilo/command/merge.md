---
description: 自动合并/清理 worktree，零 token 消耗
---
# 自动合并流程

当前模型：git（纯 git 操作，零 token 消耗）
预计完成时间：<1 分钟

自动执行以下操作：
1. 运行 `.kilo/cleanup.ps1`
2. 遍历所有 worktree
3. 无新提交 → 直接删除（建议类任务不写文件）
4. 有新提交 → 合并并删除
5. 清理 agent-manager.json

执行：`/merge`
结果：我只看到最终报告
