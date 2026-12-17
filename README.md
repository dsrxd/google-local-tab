<div align="center">

<img src="logo.svg" width="270" alt="Local Tab">

**A fast new tab for Microsoft Edge. Search Google or ask AI Mode without waiting for a homepage to load.**

![Edge](https://img.shields.io/badge/Microsoft_Edge-Manifest_V3-087c88?style=flat-square) ![Version](https://img.shields.io/badge/version-2.0.1-2369ea?style=flat-square) ![Interface](https://img.shields.io/badge/interface-Russian-475569?style=flat-square)

[**Download ZIP**](https://github.com/dsrxd/google-local-tab/archive/refs/heads/main.zip) · [Install in Edge](#install-in-edge) · [Privacy](PRIVACY.md)

</div>

## From Ctrl+T to a question

Press **Ctrl+T** and click the search field. Type a query and press **Enter** for Google Search, or select **Режим ИИ** to send your question directly to Google AI Mode without pressing Enter. The button glows in Google colors on hover or keyboard focus and respects reduced motion preferences.

Select AI Mode with an empty field to compose a question and see recent AI searches if history is enabled. Use **Shift+Enter** for another line and **Esc** to leave AI Mode.

| Feature | How it works |
| --- | --- |
| Recent searches | Show up to eight recent Google searches from Edge. AI Mode has a separate list. Hiding a suggestion leaves browser history intact. |
| Live suggestions | Opt in to Google autocomplete. Navigate with the arrow keys and press Enter to choose. |
| Shortcuts | Pin up to ten sites, show frequently visited pages, or hide the row. |
| Appearance | Follow your system theme or choose light or dark mode. |
| Voice and images | Dictate a query where supported. Open Google Images or AI Mode to attach files on Google's site. |

## How fast is it?

The page loads from the extension folder. It does not redirect to a remote homepage.

**0.165 seconds median** in three warm runs of the original local build on one Windows PC (165, 162 and 167 ms). We timed Ctrl+T until UI automation detected the search field, including automation overhead. This is a reference measurement, not a guarantee for this public build. It excludes online results.

## Install in Edge

1. Download the ZIP above and extract it to a permanent folder.
2. Open `edge://extensions` in Microsoft Edge and turn on **Developer mode**.
3. Choose **Load unpacked** and select the extracted folder containing `manifest.json`.
4. Open a new tab and confirm **Keep changes** if Edge asks.

The interface is in Russian. Click **Настроить вкладку** in the lower-right corner to enable history or live suggestions. Both start off. Google AI Mode may ask you to confirm a search. Availability depends on your region and account.

To uninstall, remove Local Tab at `edge://extensions` before deleting the folder.

## Privacy and support

No developer analytics, backend or build tools. Review the [permissions and data flows](PRIVACY.md) before installation. Report issues [on GitHub](https://github.com/dsrxd/google-local-tab/issues) without including personal search history.

Independent project by **dsrxd**. Google, Chrome and Microsoft Edge are trademarks of their respective owners. This project is not affiliated with Google or Microsoft.
