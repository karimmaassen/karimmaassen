const time = document.querySelector("time");
const local = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit", second: "2-digit"
});
function updateTime() {
  const value = local.format(new Date());
  time.textContent = value;
  time.dateTime = value;
  const [h,m,s] = value.split(":").map(Number);
  for (const [hand,angle] of [["hour",h*30+m/2],["minute",m*6+s/10],["second",s*6]]) {
    document.getElementById(hand).style.transform = "rotate(" + angle + "deg)";
  }
}
updateTime();
setInterval(updateTime,1000);

const theme = document.querySelector(".theme");
function applyTheme(dark) {
  document.documentElement.classList.toggle("dark",dark);
  theme.setAttribute("aria-pressed",String(dark));
  document.querySelector('meta[name="theme-color"]').content = dark ? "#171715" : "#f6f5ef";
}
try { applyTheme(localStorage.getItem("km-theme") === "dark"); } catch {}
theme.hidden = false;
theme.addEventListener("click", () => {
  const dark = !document.documentElement.classList.contains("dark");
  applyTheme(dark);
  try { localStorage.setItem("km-theme",dark ? "dark" : "light"); } catch {}
});

const form = document.querySelector(".contact-form");
const message = form.elements.namedItem("message");
const email = form.elements.namedItem("email");
const send = form.querySelector("button");
const statusLine = form.querySelector(".response");
const fallback = form.querySelector(".fallback");
const mailto = fallback.href;

function clearStatus() {
  statusLine.textContent = "";
  fallback.hidden = true;
  fallback.href = mailto;
  message.setCustomValidity("");
}
form.addEventListener("input", clearStatus);
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (send.disabled) return;
  clearStatus();
  if (!message.value.trim()) {
    message.setCustomValidity("Please enter a message.");
    message.reportValidity();
    return;
  }

  const data = new FormData(form);
  if (data.get("_honey")) return;
  const endpoint = new URL(form.action);
  endpoint.pathname = "/ajax" + endpoint.pathname;
  const controller = new AbortController();
  const slow = setTimeout(() => {
    statusLine.textContent = "Still sending. Please keep this page open. There’s no need to send again.";
  }, 8000);
  const timeout = setTimeout(() => controller.abort(), 90000);
  send.disabled = message.readOnly = email.readOnly = true;
  send.textContent = "Sending…";
  try {
    const response = await fetch(endpoint, {
      method: "POST", headers: {Accept: "application/json"},
      body: data, signal: controller.signal, credentials: "omit"
    });
    const result = await response.json();
    if (!response.ok || String(result.success) !== "true" || /activat|confirm your email/i.test(result.message || "")) {
      throw new Error("Unconfirmed submission");
    }
    form.reset();
    statusLine.textContent = "Thanks, your message has been sent.";
  } catch {
    statusLine.textContent = "I couldn’t confirm delivery. Your message is still here. Try again or email me directly.";
    const body = message.value + "\n\nReply to " + email.value;
    fallback.href = mailto + "?subject=Website%20enquiry&body=" + encodeURIComponent(body);
    fallback.hidden = false;
  } finally {
    clearTimeout(slow);
    clearTimeout(timeout);
    send.disabled = message.readOnly = email.readOnly = false;
    send.textContent = "Send message";
  }
});
