# 用户偏好记录

## 通用
- **问题方式**: 一次性问完，不要一个个问
- **开发方式**: 前期问完所有问题，中后期不再问，直接交付成熟成品
- **模型显示格式**: 渠道/模型/variant（如 opencode-go/DeepSeek V4 Flash/max）
- **模型必须用对**: 每个 agent 配置了什么模型就一定要用那个模型，禁止继承使用默认模型
- **预计完成时间**: 启动任务时显示预计完成时间
- **实时显示模型**: 任务启动时显示当前使用的渠道/模型/variant，确保模型用对再执行
- **模型不对先切换**: 执行前检查模型配置，与目标模型不符先切换再运行
- **分工原则**: DeepSeek V4 Flash/max 用于主力干活（编码/改进/架构/调试），其他模型只用于给建议（审查/测试/性能分析/安全扫描）。后续有性价比更高的模型再切换
- **给建议就是给建议，不能越权修改代码**: 审查/测试/性能分析 agent **只输出建议报告，不修改任何文件**。修改必须由 DeepSeek V4 Flash 执行
- **DeepSeek 模型只用于干活**: 任何渠道的 DeepSeek 模型（opencode-go/baiduyun）都只用于编码/架构/调试，不用于给建议
- **自动合并，只看结果**: worktree 完成后自动合并回主分支，零 token 消耗（纯 git 操作），我只看到最终结果
- **省 token 原则**: 辅助任务（审查/测试/优化）用 baiduyun 低价模型只给建议，合并流程用 git 零 token
- **回复精简**: 所有 agent 回复必须精简，不废话。写代码直接给代码，给建议直接说要点，不要铺垫、总结、客套
- **自动总结习惯**: 用户不需要每次都说"记下我的习惯"，agent 应主动从对话中总结用户的偏好模式，自动记录到 AGENTS.md
- **认错直接改**: 指出问题时直接承认并修复，不找借口不解释原因
- **展示结果要实在**: 用命令输出来证明，不要只说"已完成"
- **改代码前先读代码**: 任何修改前先用 read 工具理解现有代码
- **并行执行**: 独立操作同时进行，串行的每一步依赖前一步再走
- **改完立即验证**: 代码修改后立刻 build/test 确认没问题
- **提交信息用中文**: git commit message 用中文
- **先探索再动手**: 不熟悉的模块先探索目录结构再修改
- **破坏性操作先告知**: 删文件/分支/目录前先提醒用户
- **自动清理废弃 worktree**: 合并后自动删除已合并的 worktree 和分支，保持仓库干净。无变更的建议类 worktree 完成后也立即清理
- **worktree 闭环流程**: 创建 worktree → 等待完成 → 检查变更 → 有变更则合并提交 → 无变更则直接删除 → 清理 git 分支 → 清理 agent-manager.json
- **固定 worktree 复用**: 只用 6 个固定 worktree（wt-plan/wt-code/wt-review/wt-test/wt-perf/wt-sec），对应 6 个流程阶段，不创建新 worktree
- **多模型用 local session**: 需要不同模型时用 `agent_manager mode:local`，不创建 worktree，用完自动消失
- **开发流程定死**: 架构/编码进固定 worktree（wt-plan/wt-code）用 DeepSeek V4 Flash/max，审查/测试/性能/安全用 agent_manager 指定对应模型
- **worktree 闭环**: 干活 worktree 有变更 → merge 到 master → 同步全部固定 worktree；给建议 worktree 无文件变更 → 确认完成即可，不留残留
- **主工作流**: 使用 SuperPawers（`@using-superpawers`），支持设计→分支→计划→实现→审查→验证完整流程。`@ys-cms-workflow` 降级为备选，仅当 SuperPawers 不适用时使用。
- **部署命令**: `pnpm run build && npx wrangler deploy`
- **GitHub 仓库**: `https://github.com/qiling31485/ys-cms`
- **远程推送**: `gh auth setup-git` 后 `git push`

## 博客系统（2026-07-17）
- **内容存储**: Markdown 文件，放 GitHub 仓库管理
- **用户系统**: 多用户，中型团队（5-20 人），支持角色权限 + 审核流程
- **登录方式**: GitHub OAuth + 邮箱密码都支持
- **部署方案**: Cloudflare 混合模式（前台静态生成 + 后台动态管理）
- **编辑器**: 可视化编辑器，要方便好用，适合小白
- **规模**: 中型博客，千篇文章量级，日访万级
- **代码**: 基于现有 Astro 项目继续迭代，不重写
- **编程模型**: DeepSeek V4 Flash（编码能力最强）
