export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') {
    return;
  }

  if (process.env.MSW_ENABLED !== 'true') {
    return;
  }

  const { server } = await import('./mocks/server');
  server.listen({ onUnhandledFrame: 'bypass' });
}
