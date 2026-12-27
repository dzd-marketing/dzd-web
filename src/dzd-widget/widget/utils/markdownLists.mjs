// Number service recommendations even when the model uses Markdown bullets.
export function numberServiceLists() {
  function text(node) {
    return typeof node?.value === 'string' ? node.value : (node?.children || []).map(text).join('');
  }
  return tree => {
    function visit(node) {
      if (node.type === 'list' && !node.ordered && node.children.length >= 2 &&
          node.children.every(item => /^\s*(?:service\s*#?\s*\d+|#\d+)\b/i.test(text(item)))) {
        node.ordered = true;
        node.start = 1;
      }
      for (const child of node.children || []) visit(child);
    }
    visit(tree);
  };
}
