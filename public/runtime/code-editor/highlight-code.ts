import hljs from "highlight.js/lib/core";
import java from "highlight.js/lib/languages/java";

hljs.registerLanguage("java", java);

export function renderHighlightedJavaCode(code: string): string {
  const highlighted = hljs.highlight(code, {
    language: "java",
    ignoreIllegals: true,
  });

  return (
    `<pre class="qi-highlighted-code-block"><code class="hljs language-java">` +
    highlighted.value +
    `</code></pre>`
  );
}
