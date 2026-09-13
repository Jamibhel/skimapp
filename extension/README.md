# Skim — Browser Extension (Manifest V3)

The Skim Chrome & Edge Extension scans Terms of Service, Privacy Policies, and online agreements directly inside your browser before you click "I Agree".

## Features
- **In-Situ Scanning**: Scan any webpage with 1 click without leaving your tab.
- **Perspective Selection**: Tailor risk analysis as a Buyer/Consumer, Tenant, Employee, or Freelancer.
- **In-Page Clause Highlighting**: Click *"📍 Highlight in Page"* on any risk flag to jump to and highlight the exact clause directly inside the live website.
- **Context Menu Shortcut**: Highlight any text on the web, right-click, and select *"Analyze selected fine print with Skim"*.

## How to Install (Developer Mode)

1. Open your browser extension management page:
   - **Chrome**: `chrome://extensions`
   - **Edge**: `edge://extensions`
   - **Brave**: `brave://extensions`
2. Enable **Developer mode** (toggle in the top-right or sidebar).
3. Click **Load unpacked**.
4. Select the `extension/` directory inside this repository.
5. Make sure your Skim local server is running (`npm run dev`) or update `API_URL` in `popup.js` to your deployed domain.

## Testing the Extension

1. Navigate to any website's Terms of Service or Privacy Policy (e.g. [GitHub Terms](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service)).
2. Click the **Skim** extension icon in your browser toolbar.
3. Choose your **Review Lens** (e.g., *Buyer / Consumer*) and click **⚡ Scan Current Page**.
4. Review the structured summary and click **📍 Highlight in Page** on any flagged risk to see it pulse-highlighted on the live site!