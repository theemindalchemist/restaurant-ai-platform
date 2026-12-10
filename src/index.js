const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#123d32">
<title>Restaurant AI Platform</title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:Arial,sans-serif;background:#f5f7f5;color:#182b24}
header{background:#123d32;color:white;padding:20px 6%;font-weight:bold}
.hero{padding:75px 7%;text-align:center;background:#e5efe9}
h1{font-size:clamp(32px,6vw,52px)}
p{line-height:1.6}
button{background:#176b4d;color:white;border:0;padding:15px 24px;border-radius:8px;font-size:16px}
section{padding:40px 7%;text-align:center}
.features{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:18px}
.feature{background:white;padding:24px;border-radius:12px}
footer{background:#123d32;color:white;padding:25px;text-align:center}
</style>
</head>
<body>
<header>RESTAURANT AI PLATFORM</header>
<div class="hero">
<h1>A Smarter Restaurant Experience</h1>
<p>Digital menus, intelligent ordering, kitchen management and customer loyalty in one platform.</p>
<button onclick="document.getElementById('features').scrollIntoView({behavior:'smooth'})">Explore Platform</button>
</div>
<section id="features">
<h2>One Platform. Better Service.</h2>
<div class="features">
<div class="feature"><h3>Digital Menus</h3><p>QR-code menus for restaurant customers.</p></div>
<div class="feature"><h3>AI Waiter</h3><p>Intelligent meal recommendations and ordering.</p></div>
<div class="feature"><h3>Kitchen Dashboard</h3><p>Manage incoming orders and order progress.</p></div>
<div class="feature"><h3>Customer Loyalty</h3><p>Rewards and repeat-customer engagement.</p></div>
</div>
</section>
<footer>Restaurant AI Platform · Kenya and beyond</footer>
</body>
</html>`;

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return Response.json({
        success: true,
        platform: "Restaurant AI Platform",
        status: "running"
      });
    }

    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(html, {
        headers: { "Content-Type": "text/html;charset=UTF-8" }
      });
    }

    return new Response("Not found", { status: 404 });
  }
};
