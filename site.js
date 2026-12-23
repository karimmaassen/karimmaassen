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

function showProject(hash) {
  const target = document.getElementById(hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.open = true;
}
document.querySelector(".lead a").addEventListener("click", e => showProject(e.currentTarget.hash));
window.addEventListener("hashchange",() => showProject(location.hash));
showProject(location.hash);
