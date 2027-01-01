// Refreshes the numbers every 5 seconds. If the network drops, the last numbers stay on the screen.
const root = document.querySelector(".cq");
const put = (key, text) => { root.querySelector(`[data-k=${key}]`).textContent = text; };

async function refresh() {
    try {
        const answer = await fetch(root.dataset.url, { cache: "no-store" });
        if (!answer.ok) return;
        const data = await answer.json();
        for (const key of ["doctor", "specialty", "waiting", "minutes"]) put(key, data[key]);
        put("now", data.now || "...");
        root.querySelector("[data-k=next]").replaceChildren(...data.next.map((number) => {
            const item = document.createElement("li");
            item.textContent = number;
            return item;
        }));
    } catch {
        // offline: try again on the next round
    }
}
setInterval(refresh, 5000);
