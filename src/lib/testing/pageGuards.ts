import ts from "typescript";
import { parse } from "./assistantRouteGate";

// Pure helper for pageGuards.test.ts: does a page's source text actually
// await a login guard? Checked on the TypeScript syntax tree, so a guard that
// only appears in a comment or a string does not count, and neither does a
// call that was never awaited or a same-named function from somewhere else.

const GUARDS = new Set(["requireVerifiedUser", "requireRole"]);
const DAL_MODULE = "@/lib/dal";

export function callsLoginGuard(source: string, fileName = "page.tsx"): boolean {
  const file = parse(source, fileName);

  // Only the guards actually imported from the DAL count.
  const imported = new Set<string>();
  for (const st of file.statements) {
    if (!ts.isImportDeclaration(st) || !ts.isStringLiteral(st.moduleSpecifier)) continue;
    if (st.moduleSpecifier.text !== DAL_MODULE || st.importClause?.isTypeOnly) continue;
    const bindings = st.importClause?.namedBindings;
    if (!bindings || !ts.isNamedImports(bindings)) continue;
    for (const el of bindings.elements) {
      if (!el.isTypeOnly && !el.propertyName && GUARDS.has(el.name.text)) imported.add(el.name.text);
    }
  }
  if (imported.size === 0) return false;

  let found = false;
  const visit = (node: ts.Node): void => {
    if (found) return;
    if (
      ts.isAwaitExpression(node) &&
      ts.isCallExpression(node.expression) &&
      ts.isIdentifier(node.expression.expression) &&
      imported.has(node.expression.expression.text)
    ) {
      found = true;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}
