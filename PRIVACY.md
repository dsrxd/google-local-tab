# Local Tab for Google Search · Privacy

This independent Edge extension by dsrxd has no developer-operated server, advertising, tracking or telemetry. The developer receives no browsing data from the extension.

## Local data

- **History** is off by default. Edge grants a broad history permission. When enabled the extension reads recent Google search URLs from google.com and google.ru in Edge history, limited to 90 days and up to 350 matches per domain. It extracts search terms and AI Mode indicators in memory. It never writes to the browser history API. Selecting a result opens a website which may appear in normal browser history.
- **Top sites** supplies frequently visited URLs and titles only if you choose that view. **Favicon** requests icons from the browser.
- Preferences, custom shortcuts, hidden site URLs and hashes of hidden searches with timestamps are stored in local extension storage. Removing the extension clears its local settings. It does not clear Edge or Google account history.

## Network and third parties

- Live suggestions start off. Enabling them sends eligible partial queries to suggestqueries.google.com as you type, before pressing Enter, without account cookies. The extension requests host access to that domain for this feature.
- Submitted searches and AI questions go to Google. Following a shortcut or direct URL contacts the destination. Online services may receive your IP address and use your existing sign-in. Google handles its own results, history and attachments under [its privacy policy](https://policies.google.com/privacy).
- Voice input starts only when you select the microphone. The browser may send audio to its speech recognition provider. The extension does not save audio. You choose files on Google's own pages.

Disable history and suggestions in the bottom-right settings panel. For questions, [contact the maintainer](https://github.com/dsrxd/google-local-tab/issues) without sharing private data.
