// ============================================================
// ys-cms 站点配置
// 修改这里即可自定义你的博客
// ============================================================

export const siteConfig = {
	/** 站点标题 */
	title: "云深不知处",
	/** 副标题 / 站点描述 */
	description: "行到水穷处，坐看云起时。",
	/** 站点语言 (zh-CN, en, ja, etc.) */
	lang: "zh-CN",
	/** 自定义域名 */
	url: "https://ys.wiki",
	/** 每页文章数 */
	pageSize: 10,
	/** 作者名 */
	author: "云深不知处",
	/** 作者简介 */
	authorBio: "行到水穷处，坐看云起时。记录技术、生活与思考。",
	/** 社交链接 */
	social: {
		github: "https://github.com/qiling31485",
	},
	/** 导航菜单 */
	nav: [
		{ label: "首页", href: "/" },
		{ label: "归档", href: "/archive" },
		{ label: "标签", href: "/tags" },
		{ label: "关于", href: "/about" },
		{ label: "RSS", href: "/rss.xml" },
	],
} as const;
