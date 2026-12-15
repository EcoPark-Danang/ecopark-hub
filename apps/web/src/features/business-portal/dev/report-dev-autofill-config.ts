/**
 * Temporary dev-only autofill toggle for the 6-step report wizard.
 *
 * Enabled by default in local development (`NODE_ENV === 'development'`), or
 * when `NEXT_PUBLIC_ENABLE_REPORT_DEV_AUTOFILL=true` is explicitly configured
 * (e.g. for staging/QA). Disabled by default in production and automated tests.
 */
export function isReportDevAutofillEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_ENABLE_REPORT_DEV_AUTOFILL === 'true') {
    return true;
  }
  if (process.env.NEXT_PUBLIC_ENABLE_REPORT_DEV_AUTOFILL === 'false') {
    return false;
  }
  return process.env.NODE_ENV === 'development';
}
