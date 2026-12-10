/** Replace {name} placeholders in a copy string. */
export const fill = (text: string, vars: Record<string, string | number> = {}) => text.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m));
