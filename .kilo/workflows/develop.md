---
description: 开发流程 - 六个步骤，每步绑定指定 agent，模型自动跟随
agent: 代码
---
# 开发工作流

## 流程规则
- **干活**（架构/编码）→ 当前 session 用 `@架构设计` / `@代码`（DeepSeek V4 Flash/max）
- **给建议**（审查/测试/性能/安全）→ 通过 Agent Manager 创建 worktree，指定对应 agent

## 步骤

### ① 架构方案
执行：直接在当前 session 输入 `@架构设计`
模型：opencode-go/DeepSeek V4 Flash/max
产出：技术方案文档

### ② 编码实现
执行：直接在当前 session 输入 `@代码`
模型：opencode-go/DeepSeek V4 Flash/max
产出：代码变更 + 构建通过

### ③ 代码审查
执行：创建 Agent Manager worktree，指定 @代码审查
模型：baiduyun/kimi-k2.6（只建议，不修改）
产出：审查报告

### ④ 测试建议
执行：创建 Agent Manager worktree，指定 @测试编写
模型：baiduyun/glm-5.1（只建议，不创建文件）
产出：测试用例清单

### ⑤ 性能优化
执行：创建 Agent Manager worktree，指定 @性能优化
模型：baiduyun/glm-5.2（只建议，不修改）
产出：优化报告

### ⑥ 安全审查
执行：创建 Agent Manager worktree，指定 @安全审查
模型：baiduyun/ernie-5.1（只建议，不修改）
产出：安全报告

## 说明
- 每个步骤的 agent 已绑定对应模型，点 `@名称` 时自动切换
- 给建议类 agent 有 `permission: edit=deny`，系统层面禁止修改代码
- worktree 完成后自动合并 + 清理，零残留

使用方式：`/develop` 然后描述需求
