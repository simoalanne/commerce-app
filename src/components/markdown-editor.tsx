import "@mdxeditor/editor/style.css";
import {
  BlockTypeSelect,
  BoldItalicUnderlineToggles,
  CreateLink,
  headingsPlugin,
  InsertThematicBreak,
  linkDialogPlugin,
  linkPlugin,
  listsPlugin,
  ListsToggle,
  markdownShortcutPlugin,
  MDXEditor,
  type MDXEditorMethods,
  quotePlugin,
  thematicBreakPlugin,
  toolbarPlugin,
  UndoRedo,
} from "@mdxeditor/editor";
import { useEffect, useRef } from "react";

const plugins = [
  headingsPlugin(),
  listsPlugin(),
  quotePlugin(),
  linkDialogPlugin(),
  linkPlugin(),
  thematicBreakPlugin(),
  markdownShortcutPlugin(),
  toolbarPlugin({
    toolbarContents: () => (
      <>
        <UndoRedo />
        <BlockTypeSelect />
        <BoldItalicUnderlineToggles />
        <ListsToggle />
        <CreateLink />
        <InsertThematicBreak />
      </>
    ),
  }),
];

/** A rich text editor whose value is markdown. */
export function MarkdownEditor({
  value,
  onChange,
  onBlur,
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
}) {
  const editorRef = useRef<MDXEditorMethods>(null);

  // The editor reads `markdown` only once, so later values, such as a form
  // reset, are set through its ref.
  useEffect(() => {
    const editor = editorRef.current;
    if (editor && value !== editor.getMarkdown()) editor.setMarkdown(value);
  }, [value]);

  return (
    <div className="overflow-hidden rounded-lg border bg-background">
      <MDXEditor
        ref={editorRef}
        markdown={value}
        onChange={onChange}
        onBlur={onBlur}
        contentEditableClassName="typeset min-h-72 p-4 outline-none"
        plugins={plugins}
      />
    </div>
  );
}
