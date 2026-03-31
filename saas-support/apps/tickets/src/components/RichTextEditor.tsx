/**
 * TipTap rich text editor used in the comment/reply box and ticket creation.
 */
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { clsx } from 'clsx';

interface Props {
  content: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}

export function RichTextEditor({ content, onChange, placeholder = 'Write something…' }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder }),
    ],
    content,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: { class: 'tiptap-editor focus:outline-none' },
    },
  });

  if (!editor) return null;

  const ToolBtn = ({ active, onClick, title, children }: {
    active?: boolean; onClick: () => void; title: string; children: React.ReactNode;
  }) => (
    <button type="button" onClick={onClick} title={title}
      className={clsx(
        'w-7 h-7 flex items-center justify-center rounded text-xs font-medium transition-colors',
        active ? 'bg-primary-500/20 text-primary-300' : 'text-neutral-500 hover:bg-neutral-700/50 hover:text-neutral-300',
      )}>
      {children}
    </button>
  );

  return (
    <div className="rounded-xl overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-neutral-700/40 bg-neutral-800/30 flex-wrap">
        <ToolBtn active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold">
          <strong>B</strong>
        </ToolBtn>
        <ToolBtn active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic">
          <em>I</em>
        </ToolBtn>
        <ToolBtn active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()} title="Strike">
          <s>S</s>
        </ToolBtn>
        <div className="w-px h-4 bg-neutral-700/50 mx-1" />
        <ToolBtn active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet list">
          ≡
        </ToolBtn>
        <ToolBtn active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Ordered list">
          #
        </ToolBtn>
        <div className="w-px h-4 bg-neutral-700/50 mx-1" />
        <ToolBtn active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()} title="Inline code">
          {'<>'}
        </ToolBtn>
        <ToolBtn active={editor.isActive('codeBlock')} onClick={() => editor.chain().focus().toggleCodeBlock().run()} title="Code block">
          {'{}'}
        </ToolBtn>
      </div>
      {/* Editor area */}
      <EditorContent editor={editor} className="px-4 py-3 min-h-[100px]" />
    </div>
  );
}
