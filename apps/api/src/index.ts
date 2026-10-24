export const appName = 'api' as const;

export function greet(name: string): string {
  return `Hello from ${appName}, ${name}`;
}
