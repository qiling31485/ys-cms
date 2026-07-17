import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import ImageExt from "@tiptap/extension-image";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import Placeholder from "@tiptap/extension-placeholder";

export function createEditor(element, placeholder) {
  return new Editor({
    element,
    extensions: [
      StarterKit.configure({
        codeBlock: false,
        heading: { levels: [1, 2, 3] },
        link: false,
        underline: false,
      }),
      Underline,
      Link.configure({ openOnClick: false }),
      ImageExt,
      Table.configure({ resizable: true }),
      TableRow,
      TableCell,
      TableHeader,
      Placeholder.configure({ placeholder: placeholder || "开始写文章..." }),
    ],
  });
}

let codeBlockRegistered = false;

export async function ensureCodeBlockExtension(editor) {
  if (codeBlockRegistered) return;
  const [{ default: CodeBlockLowlight }, { createLowlightLite }] = await Promise.all([
    import("@tiptap/extension-code-block-lowlight"),
    import("./lowlight-lite"),
  ]);
  const lowlight = createLowlightLite();
  editor.registerExtension(CodeBlockLowlight.configure({ lowlight }));
  codeBlockRegistered = true;
}

export async function htmlToMarkdown(html) {
  const { default: TurndownService } = await import("turndown");
  const turndown = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    emDelimiter: "*",
    bulletListMarker: "-",
  });
  return turndown.turndown(html);
}

export async function markdownToHtml(markdown) {
  const { marked } = await import("marked");
  return marked.parse(markdown);
}
