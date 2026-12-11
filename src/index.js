import { handleAuth } from "./auth.js";
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#123d32">
<title>Restaurant AI</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f4f7f5;color:#172b22;font-family:Arial,sans-serif}
header{background:#123d32;color:white;padding:17px 5%;display:flex;justify-content:space-between;align-items:center;gap:12px}
header strong{font-size:19px}
nav a{color:white;margin-left:12px;text-decoration:none;font-size:14px}
main{max-width:1100px;margin:auto;padding:24px 16px}
.hero{background:#e3eee7;padding:25px;border-radius:15px;margin-bottom:22px}
.hero h1{margin:0 0 8px;font-size:30px}
.muted{color:#68776e}
.toolbar{display:flex;gap:10px;flex-wrap:wrap;margin:18px 0}
button{background:#176b4d;color:white;border:0;border-radius:8px;padding:12px 16px;font-size:15px;cursor:pointer}
button.secondary{background:#e1e9e3;color:#173d2c}
button:disabled{opacity:.5}
input,select,textarea{padding:12px;border:1px solid #ccd8cf;border-radius:8px;font:inherit;width:100%;background:white}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:15px}
.card{background:white;border:1px solid #e2e9e3;border-radius:13px;padding:16px}
.card h3{margin:8px 0}
.price{font-weight:bold;color:#176b4d}
.layout{display:grid;grid-template-columns:minmax(0,2fr) minmax(260px,1fr);gap:18px}
.cart{background:white;border:1px solid #e2e9e3;border-radius:13px;padding:17px;align-self:start}
.itemrow{display:flex;justify-content:space-between;gap:8px;padding:10px 0;border-bottom:1px solid #edf0ed}
.status{display:inline-block;padding:5px 9px;border-radius:20px;background:#e7eee9;font-size:12px}
.order{background:white;border-radius:12px;padding:16px;margin:12px 0;border:1px solid #e2e9e3}
.hidden{display:none}
footer{text-align:center;padding:25px;color:#718078}
@media(max-width:700px){.layout{grid-template-columns:1fr}header{align-items:flex-start;flex-direction:column}.hero h1{font-size:25px}}
</style>
</head>
<body>
<header>
<strong>RESTAURANT AI</strong>
<nav><a href="/">Menu</a><a href="/?kitchen=1">Kitchen</a></nav>
</header>
<main>
<div class="hero">
<h1 id="restaurantName">Restaurant ordering</h1>
<p id="intro" class="muted">Browse the menu and order directly from your table.</p>
<div class="toolbar">
<button class="secondary" id="languageButton">Kiswahili</button>
<span class="muted" id="tableLabel"></span>
</div>
</div>

<section id="menuView">
<div id="message" class="muted">Loading menu...</div>
<div class="layout">
<div>
<div class="toolbar">
<input id="search" placeholder="Search meals..." aria-label="Search meals">
</div>
<div id="categories"></div>
<div id="menu" class="grid"></div>
</div>
<aside class="cart">
<h2 id="cartTitle">Your order</h2>
<div id="cartItems" class="muted">Your cart is empty.</div>
<p><strong id="totalLabel">Total</strong>: <strong id="total">KSh 0</strong></p>
<input id="customerName" placeholder="Your name (optional)">
<textarea id="notes" rows="2" placeholder="Order notes or special requests"></textarea>
<button id="placeOrder" style="width:100%;margin-top:10px">Place order</button>
<p class="muted" id="orderMessage"></p>
</aside>
</div>
</section>

<section id="kitchenView" class="hidden">
<h2>Kitchen dashboard</h2>
<p class="muted">Staff access requires the administrator PIN configured in Cloudflare.</p>
<div class="toolbar">
<input id="adminPin" type="password" placeholder="Kitchen access PIN">
<button id="loadOrders">Load orders</button>
</div>
<div id="kitchenMessage" class="muted"></div>
<div id="orders"></div>
</section>
</main>
<footer>Restaurant AI Platform · Kenya and beyond</footer>

<script>
const params = new URLSearchParams(location.search);
const isKitchen = params.get("kitchen") === "1";
const restaurantSlug = params.get("restaurant") || "demo";
const tableToken = params.get("table") || "";
let menuData = [];
let cart = [];
let sw = false;

const money = n => "KSh " + Number(n).toLocaleString("en-KE",{minimumFractionDigits:2,maximumFractionDigits:2});
const $ = id => document.getElementById(id);

if(isKitchen){
  $("menuView").classList.add("hidden");
  $("kitchenView").classList.remove("hidden");
  $("restaurantName").textContent = "Kitchen dashboard";
  $("intro").textContent = "View incoming orders and update preparation status.";
} else {
  $("tableLabel").textContent = tableToken ? "Table QR order" : "Online menu";
}

$("languageButton").onclick = () => {
  sw = !sw;
  $("languageButton").textContent = sw ? "English" : "Kiswahili";
  $("cartTitle").textContent = sw ? "Agizo lako" : "Your order";
  $("totalLabel").textContent = sw ? "Jumla" : "Total";
  $("placeOrder").textContent = sw ? "Tuma agizo" : "Place order";
  $("intro").textContent = sw ? "Chagua chakula na uagize moja kwa moja." : "Browse the menu and order directly from your table.";
  renderMenu();
};

async function api(path, options={}) {
  const response = await fetch(path, {
    ...options,
    headers: {"Content-Type":"application/json",...(options.headers||{})}
  });
  const data = await response.json().catch(()=>({error:"Invalid server response"}));
  if(!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

function renderMenu(){
  const search = $("search").value.toLowerCase();
  const shown = menuData.filter(x =>
    (x.name + " " + (x.description||"") + " " + (x.category||"")).toLowerCase().includes(search)
  );
  const cats = [...new Set(shown.map(x=>x.category || "Other"))];
  $("categories").innerHTML = cats.map(c=>'<p><strong>'+escapeHtml(c)+'</strong></p>').join("");
  $("menu").innerHTML = shown.map(x=>\`
    <article class="card">
      \${x.image_url ? '<img src="'+escapeHtml(x.image_url)+'" alt="" style="width:100%;height:140px;object-fit:cover;border-radius:8px">' : ''}
      <h3>\${escapeHtml(x.name)}</h3>
      <p class="muted">\${escapeHtml(x.description||"")}</p>
      <p class="price">\${money(x.price)}</p>
      <button onclick="addToCart('\${x.id}')">\${sw?"Ongeza":"Add to order"}</button>
    </article>\`).join("") || '<p class="muted">No available menu items found.</p>';
}

function escapeHtml(s){
  return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

window.addToCart = id => {
  const item = menuData.find(x=>x.id===id);
  if(!item) return;
  const existing = cart.find(x=>x.id===id);
  if(existing) existing.quantity++;
  else cart.push({id:item.id,name:item.name,price:Number(item.price),quantity:1});
  renderCart();
};

function renderCart(){
  $("cartItems").innerHTML = cart.length ? cart.map(x=>\`
    <div class="itemrow">
      <span>\${escapeHtml(x.name)} × \${x.quantity}</span>
      <span>
        \${money(x.price*x.quantity)}
        <button class="secondary" onclick="changeQty('\${x.id}',-1)">−</button>
        <button class="secondary" onclick="changeQty('\${x.id}',1)">+</button>
      </span>
    </div>\`).join("") : (sw?"Kikapu chako ni tupu.":"Your cart is empty.");
  $("total").textContent = money(cart.reduce((s,x)=>s+x.price*x.quantity,0));
}

window.changeQty = (id,n) => {
  const item = cart.find(x=>x.id===id);
  if(!item) return;
  item.quantity += n;
  cart = cart.filter(x=>x.quantity>0);
  renderCart();
};

async function loadMenu(){
  try{
    const data = await api("/api/menu?restaurant="+encodeURIComponent(restaurantSlug)+"&table="+encodeURIComponent(tableToken));
    menuData = data.items || [];
    $("restaurantName").textContent = data.restaurant.name;
    $("message").textContent = menuData.length ? "" : "The restaurant has not added menu items yet.";
    renderMenu();
  }catch(e){
    $("message").textContent = e.message + ". The restaurant may not have been set up yet.";
  }
}

$("search").addEventListener("input",renderMenu);

$("placeOrder").onclick = async () => {
  if(!cart.length){$("orderMessage").textContent=sw?"Ongeza chakula kwanza.":"Add an item first.";return;}
  $("placeOrder").disabled = true;
  $("orderMessage").textContent = sw?"Inatuma agizo...":"Submitting order...";
  try{
    const result = await api("/api/orders",{
      method:"POST",
      body:JSON.stringify({
        restaurant:restaurantSlug,
        table:tableToken,
        customer_name:$("customerName").value,
        notes:$("notes").value,
        items:cart.map(x=>({id:x.id,quantity:x.quantity}))
      })
    });
    cart=[];
    renderCart();
    $("orderMessage").textContent = (sw?"Agizo limetumwa! Nambari: ":"Order submitted! Number: ")+result.order_number;
    $("notes").value="";
  }catch(e){$("orderMessage").textContent=e.message;}
  finally{$("placeOrder").disabled=false;}
};

$("loadOrders").onclick = loadKitchen;

async function loadKitchen(){
  $("kitchenMessage").textContent="Loading...";
  try{
    const data=await api("/api/kitchen",{
      headers:{"X-Admin-Pin":$("adminPin").value}
    });
    $("orders").innerHTML=(data.orders||[]).map(o=>\`
      <article class="order">
        <strong>Order \${escapeHtml(o.order_number)}</strong>
        <span class="status">\${escapeHtml(o.order_status)}</span>
        <p>Table: \${escapeHtml(o.table_number||"Not specified")} · \${escapeHtml(o.created_at)}</p>
        <p>\${(o.items||[]).map(i=>escapeHtml(i.item_name)+" × "+i.quantity).join("<br>")}</p>
        <strong>\${money(o.total)}</strong>
        <div class="toolbar">
          <select id="status-\${o.id}">
            \${["confirmed","preparing","ready","served","completed","cancelled"].map(s=>'<option '+(s===o.order_status?'selected':'')+'>'+s+'</option>').join("")}
          </select>
          <button onclick="updateStatus('\${o.id}')">Update status</button>
        </div>
      </article>\`).join("") || "No orders yet.";
    $("kitchenMessage").textContent="Orders loaded.";
  }catch(e){$("kitchenMessage").textContent=e.message;}
}

window.updateStatus=async id=>{
  try{
    await api("/api/kitchen/status",{method:"POST",headers:{"X-Admin-Pin":$("adminPin").value},body:JSON.stringify({id,status:$("status-"+id).value})});
    loadKitchen();
  }catch(e){$("kitchenMessage").textContent=e.message;}
};

if(!isKitchen) loadMenu();
</script>
</body>
</html>`;

export default {
  async fetch(request, env) {
    const authResponse = await handleAuth(request, env);
if (authResponse) return authResponse;
    const url = new URL(request.url);
    const json = (data, status=200) =>
      Response.json(data, {status, headers:{"Cache-Control":"no-store"}});

    if (url.pathname === "/api/health") {
      return json({success:true, platform:"Restaurant AI Platform", database:!!env.DB});
    }

    if (url.pathname === "/api/menu" && request.method === "GET") {
      if (!env.DB) return json({error:"Database binding DB is missing."},500);
      const slug = url.searchParams.get("restaurant") || "demo";
      const tableToken = url.searchParams.get("table") || "";
      try {
        const restaurant = await env.DB.prepare(
          "SELECT id,name,slug,currency FROM restaurants WHERE slug=?"
        ).bind(slug).first();
        if (!restaurant) return json({error:"Restaurant not found. Demo data has not been added yet."},404);

        let branchId = null;
        let tableNumber = null;
        if (tableToken) {
          const table = await env.DB.prepare(
            "SELECT t.id,t.table_number,t.branch_id FROM dining_tables t JOIN branches b ON b.id=t.branch_id WHERE t.qr_token=? AND b.restaurant_id=? AND t.is_active=1"
          ).bind(tableToken,restaurant.id).first();
          if (!table) return json({error:"This table QR code is invalid or inactive."},400);
          branchId=table.branch_id;
          tableNumber=table.table_number;
        }

        const result = await env.DB.prepare(
          "SELECT m.id,m.name,m.description,m.image_url,m.price,c.name AS category FROM menu_items m JOIN menu_categories c ON c.id=m.category_id WHERE m.restaurant_id=? AND m.is_available=1 ORDER BY c.sort_order,m.name"
        ).bind(restaurant.id).all();

        let items=result.results || [];
        if (branchId) {
          const availability=await env.DB.prepare(
            "SELECT item_id,is_available FROM branch_item_availability WHERE branch_id=?"
          ).bind(branchId).all();
          const map=new Map((availability.results||[]).map(x=>[x.item_id,x.is_available]));
          items=items.filter(x=>map.get(x.id)!==0);
        }
        return json({restaurant,table_number:tableNumber,items});
      } catch(e) { return json({error:"Could not load menu: "+e.message},500); }
    }

    if (url.pathname === "/api/orders" && request.method === "POST") {
      if (!env.DB) return json({error:"Database binding DB is missing."},500);
      try {
        const body=await request.json();
        const slug=String(body.restaurant||"demo");
        const items=Array.isArray(body.items)?body.items:[];
        if (!items.length || items.length>30) return json({error:"Your cart is empty or too large."},400);

        const restaurant=await env.DB.prepare("SELECT id,currency FROM restaurants WHERE slug=?").bind(slug).first();
        if(!restaurant) return json({error:"Restaurant not found."},404);

        const token=String(body.table||"");
        if(!token) return json({error:"Please scan the restaurant table QR code to order."},400);
        const table=await env.DB.prepare(
          "SELECT t.id,t.branch_id FROM dining_tables t JOIN branches b ON b.id=t.branch_id WHERE t.qr_token=? AND b.restaurant_id=? AND t.is_active=1 AND b.is_active=1"
        ).bind(token,restaurant.id).first();
        if(!table) return json({error:"Invalid table QR code."},400);

        const ids=[...new Set(items.map(x=>String(x.id||"")))];
        const placeholders=ids.map(()=>"?").join(",");
        const found=await env.DB.prepare(
          "SELECT id,name,price FROM menu_items WHERE restaurant_id=? AND is_available=1 AND id IN ("+placeholders+")"
        ).bind(restaurant.id,...ids).all();
        const lookup=new Map((found.results||[]).map(x=>[x.id,x]));
        let total=0, lines=[];
        for(const item of items){
          const product=lookup.get(String(item.id));
          const quantity=Number(item.quantity);
          if(!product || !Number.isInteger(quantity) || quantity<1 || quantity>50)
            return json({error:"One of the selected items is unavailable or has an invalid quantity."},400);
          const line=Number(product.price)*quantity;
          total+=line;
          lines.push({id:crypto.randomUUID(),menu_item_id:product.id,item_name:product.name,quantity,unit_price:product.price,line_total:line});
        }

        const orderId=crypto.randomUUID();
        const orderNumber="R"+Date.now().toString().slice(-8);
        const notes=String(body.notes||"").trim().slice(0,500);

        await env.DB.prepare(
          "INSERT INTO orders (id,restaurant_id,branch_id,table_id,order_number,order_type,subtotal,total,currency,customer_notes) VALUES (?,?,?,?,?,'dine_in',?,?,?,?)"
        ).bind(orderId,restaurant.id,table.branch_id,table.id,orderNumber,total,total,restaurant.currency||"KES",notes).run();

        const statements=lines.map(x=>env.DB.prepare(
          "INSERT INTO order_items (id,order_id,menu_item_id,item_name,quantity,unit_price,line_total) VALUES (?,?,?,?,?,?,?)"
        ).bind(x.id,orderId,x.menu_item_id,x.item_name,x.quantity,x.unit_price,x.line_total));
        await env.DB.batch(statements);
        return json({success:true,order_id:orderId,order_number:orderNumber,total,currency:restaurant.currency||"KES"});
      } catch(e) { return json({error:"Could not submit order: "+e.message},500); }
    }

    if (url.pathname === "/api/kitchen" && request.method === "GET") {
      if (!env.ADMIN_PIN) return json({error:"Kitchen PIN is not configured in Cloudflare."},503);
      if (request.headers.get("X-Admin-Pin") !== env.ADMIN_PIN) return json({error:"Incorrect kitchen PIN."},401);
      try {
        const orders=await env.DB.prepare(
          "SELECT o.id,o.order_number,o.order_status,o.total,o.created_at,t.table_number FROM orders o LEFT JOIN dining_tables t ON t.id=o.table_id ORDER BY o.created_at DESC LIMIT 100"
        ).all();
        const result=[];
        for(const o of orders.results||[]){
          const items=await env.DB.prepare(
            "SELECT item_name,quantity FROM order_items WHERE order_id=?"
          ).bind(o.id).all();
          result.push({...o,items:items.results||[]});
        }
        return json({orders:result});
      } catch(e){return json({error:"Could not load kitchen orders: "+e.message},500);}
    }

    if (url.pathname === "/api/kitchen/status" && request.method === "POST") {
      if (!env.ADMIN_PIN) return json({error:"Kitchen PIN is not configured in Cloudflare."},503);
      if (request.headers.get("X-Admin-Pin") !== env.ADMIN_PIN) return json({error:"Incorrect kitchen PIN."},401);
      try{
        const body=await request.json();
        const allowed=["confirmed","preparing","ready","served","completed","cancelled"];
        if(!allowed.includes(body.status)) return json({error:"Invalid order status."},400);
        const result=await env.DB.prepare(
          "UPDATE orders SET order_status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?"
        ).bind(body.status,String(body.id||"")).run();
        if(!result.meta.changes) return json({error:"Order not found."},404);
        return json({success:true});
      }catch(e){return json({error:"Could not update order: "+e.message},500);}
    }

    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(html,{headers:{"Content-Type":"text/html;charset=UTF-8","Cache-Control":"no-store"}});
    }
    return new Response("Not found",{status:404});
  }
};
