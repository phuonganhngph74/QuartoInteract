export interface EditorAdapter {
  getValue(): string;
  setValue(nextValue: string): void;
  focus(): void;
}

export interface EditorAdapterFactory {
  create(containerElement: HTMLElement, initialValue: string): EditorAdapter;
}

