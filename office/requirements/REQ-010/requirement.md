# REQ-010: Web player address /app -> /web-quran

Owner asked and confirmed on 2027-01-01. The product name stays "HuDa Web Quran".

Success:
- The player opens at /web-quran (with ?reciter= and the rest of the query kept).
- /app redirects there (one line; the site is still in testing).
- Every site button, link, sitemap, canonical, reminder link, manifest start_url and the service worker use /web-quran.
- Images under public/app/ keep their address.
- Shown on localhost first; merge only after the owner's OK.
