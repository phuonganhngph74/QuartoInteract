import { EditorAdapter, EditorAdapterFactory } from "./editor-adapter.js";

import { defaultKeymap } from "@codemirror/commands";
import { javaLanguage } from "@codemirror/lang-java";
import {
  defaultHighlightStyle,
  indentOnInput,
  syntaxHighlighting,
} from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, lineNumbers } from "@codemirror/view";

class CodeMirrorEditorAdaptor implements EditorAdapter {
  constructor(private readonly editorView: EditorView) {}

  getValue(): string {
    return this.editorView.state.doc.toString();
  }

  setValue(nextValue: string) {
    this.editorView.dispatch({
      changes: {
        from: 0,
        to: this.editorView.state.doc.length,
        insert: nextValue,
      },
    });
  }

  focus() {
    this.editorView.focus();
  }
}

export class CodeMirrorEditorAdapterFactory implements EditorAdapterFactory {
  create(containerElement: HTMLElement, initialValue: string): EditorAdapter {
    containerElement.innerHTML = "";

    const editorState = EditorState.create({
      doc: initialValue,
      extensions: [
        EditorState.readOnly.of(false),
        EditorView.editable.of(true),
        EditorView.contentAttributes.of({
          tabindex: "0",
          spellcheck: "false",
          autocorrect: "off",
          autocapitalize: "off",
        }),
        lineNumbers(),
        keymap.of(defaultKeymap),
        indentOnInput(),
        javaLanguage,
        syntaxHighlighting(defaultHighlightStyle),
        EditorView.lineWrapping,
        EditorView.theme({
          "&": {
            fontSize: "19px",
            borderRadius: "12px",
            overflow: "hidden",
            border: "1px solid #d7deea",
            backgroundColor: "#f8fafc",
            color: "#0f172a",
          },
          ".cm-gutters": {
            backgroundColor: "#eef4ff",
            color: "#64748b",
            borderRight: "1px solid #d7deea",
          },
          ".cm-scroller": {
            minHeight: "260px",
            overflow: "auto",
            lineHeight: "1.8",
            cursor: "text",
            fontFamily:
              'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
          },
          ".cm-content, .cm-gutter": {
            minHeight: "260px",
          },
          ".cm-content": {
            padding: "16px 18px",
          },
          ".cm-focused": {
            outline: "none",
          },
          ".cm-activeLine": {
            backgroundColor: "#edf4ff",
          },
          ".cm-activeLineGutter": {
            backgroundColor: "#dbeafe",
          },
          "&.cm-focused": {
            borderColor: "#60a5fa",
            boxShadow: "0 0 0 3px rgba(96, 165, 250, 0.18)",
          },
        }),
      ],
    });

    const editorView = new EditorView({
      state: editorState,
      parent: containerElement,
    });

    containerElement.addEventListener("pointerdown", () => {
      queueMicrotask(() => {
        editorView.focus();
      });
    });

    return new CodeMirrorEditorAdaptor(editorView);
  }
}
