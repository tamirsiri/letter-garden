// Shared players and the class leaderboard work on the Cloudflare site.
// Any other copy of the game (offline file, preview) keeps its players on the device.
window.CLOUD={api:/\.workers\.dev$/.test(location.hostname)?'/api':''};
