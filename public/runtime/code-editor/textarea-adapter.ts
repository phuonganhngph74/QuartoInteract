import { EditorAdapter, EditorAdapterFactory } from "./editor-adapter.js";

class TextareaEditAdapter implements EditorAdapter {
  constructor(private readonly textareaElement: HTMLTextAreaElement) {}

  getValue(): string {
    return this.textareaElement.value;
  }

  setValue(nextValue: string) {
    this.textareaElement.value = nextValue;
  }

  focus() {
    this.textareaElement.focus();
  }
}

export class TextareaEditorAdapterFactory implements EditorAdapterFactory {
  create(containerElement: HTMLElement, initialValue: string): EditorAdapter {
    const textareaElement = document.createElement("textarea");
    textareaElement.className = "qi-code-editor-textarea";
    textareaElement.value = initialValue;
    textareaElement.spellcheck = false;

    containerElement.innerHTML = "";
    containerElement.appendChild(textareaElement);

    return new TextareaEditAdapter(textareaElement);
  }
}
