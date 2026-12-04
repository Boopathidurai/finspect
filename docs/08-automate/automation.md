# Automation

The versioned verification workflow builds Maven and npm, runs synthetic checks, audits npm dependencies and retains synthetic test summaries for seven days. The scheduled invocation uses the default branch and requires GitHub Actions to be enabled. No credentials or write scopes are configured. To roll back, revert the workflow commit or disable the workflow in repository settings. Remote runs and fixture-failure demonstrations require observed job links.

The optional local reminder script checks file extensions and modification timestamps in a user-selected directory. Schedule it using your own operating-system scheduler if desired. It emits a count only and does not open, transfer, or audit files.
