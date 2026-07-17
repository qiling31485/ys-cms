---
description: 开发流程 - 六个步骤，每步绑定指定 agent，模型自动跟随
agent: 代码
---
# 开发工作流

## 流程规则
- **干活**（架构/编码）→ 进固定 worktree（wt-plan/wt-code），用 DeepSeek V4 Flash/max
- **给建议**（审查/测试/性能/安全）→ agent_manager 创建 worktree，指定模型，跑完后不回删
- **合并** → 干活步骤有变更则合并到 master，给建议步骤只有文本输出无需合并

## 步骤

### ① 架构方案 — 进 wt-plan
模型：opencode-go/DeepSeek V4 Flash/max
产出：技术方案

### ② 编码实现 — 进 wt-code
模型：opencode-go/DeepSeek V4 Flash/max
产出：代码变更 → git merge → master

### ③ 代码审查 — agent_manager
模型：baiduyun/kimi-k2.6（只建议，不修改）
产出：审查报告

### ④ 测试建议 — agent_manager
模型：baiduyun/glm-5.1（只建议，不创建文件）
产出：测试用例清单

### ⑤ 性能优化 — agent_manager
模型：baiduyun/glm-5.2（只建议，不修改）
产出：优化报告

### ⑥ 安全审查 — agent_manager
模型：baiduyun/ernie-5.1（只建议，不修改）
产出：安全报告

## 闭环检查
- 干活 worktree 有变更 → git merge master → 同步全部固定 worktree
- 给建议 worktree 无文件变更 → 确认完成即可，无需合并
- 所有临时 worktree 保留在 VS Code 中，不清除

使用方式：`/develop` 然后描述需求
