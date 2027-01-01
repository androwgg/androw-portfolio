import { useState } from "@odoo/owl";
import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";
import { DeskPage } from "@androw_desk/js/pieces";

/** The roads between the main warehouse and the branches, with a truck on every road that has goods on the way. */
export class RequestOverview extends DeskPage {
    static template = "branch_request.Overview";
    source = ["branch.request", "desk_data"];

    setup() {
        super.setup();
        this.state.branch = 0;
        this.ui = useState(useService("ui"));
    }
    get roads() {
        const { branches, requests } = this.state.d, tall = this.ui.isSmall, flip = (x) => (this.rtl ? 940 - x : x);
        return branches.map((branch, index) => {
            const mine = requests.filter((request) => request.branch === branch.id), part = (index + 0.5) / branches.length;
            // from the side on a wide screen; on a phone the warehouse is on top and the shops are below it
            const x = tall ? part * 400 : flip(index % 2 ? 690 : 780), y = tall ? 400 : part * 400 + 16;
            const path = tall ? `M200 226C200 300 ${x} 240 ${x} 346` : `M${flip(250)} 226C${flip(440)} 226 ${flip(430)} ${y} ${flip((index % 2 ? 690 : 780) - 62)} ${y}`;
            return { ...branch, x, y, path, truck: mine.some((request) => request.state === "approved"), asked: mine.filter((request) => request.state === "sent").length, short: mine.some((request) => request.state === "sent" && request.short) };
        });
    }
    get turn() {
        return this.ui.isSmall ? "0deg" : this.rtl ? "auto 180deg" : "auto";
    }
    get size() {
        return this.ui.isSmall ? [400, 474] : [940, 440];
    }
    get hub() {
        return this.ui.isSmall ? "200 104" : `${this.rtl ? 790 : 150} 226`;
    }
    get rows() {
        const order = { sent: 0, approved: 1, draft: 2, done: 3 };
        return this.state.d.requests.filter((request) => !this.state.branch || request.branch === this.state.branch).sort((a, b) => order[a.state] - order[b.state]);
    }
    count(state) {
        return this.state.d.requests.filter((request) => request.state === state).length;
    }
    level(row) {
        return Math.min(100, (row.there / Math.max(row.there, row.asked, 1)) * 100);
    }
    async approve(request) {
        await this.orm.call("branch.request", "action_fill_available", [[request.id]]);
        await this.press("branch.request", [request.id], "action_approve");
    }
}
registry.category("actions").add("branch_request.overview", RequestOverview);
