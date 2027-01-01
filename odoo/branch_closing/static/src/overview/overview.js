import { registry } from "@web/core/registry";
import { DeskPage } from "@androw_desk/js/pieces";

const INK = { 200: "#8fae7f", 100: "#8aa6bd", 50: "#c98d6c", 20: "#7fb5a4", 10: "#d3aa63", 5: "#79a9c4" };

/** The open drawer: every banknote in its own slot, as tall as it was counted. */
export class ClosingOverview extends DeskPage {
    static template = "branch_closing.Overview";
    source = ["branch.closing", "desk_data"];

    setup() {
        super.setup();
        this.state.branch = 0;
    }
    get picked() {
        return this.state.d.branches.filter((branch) => branch.now && (!this.state.branch || branch.id === this.state.branch));
    }
    get slots() {
        const sum = {};
        for (const branch of this.picked) {
            for (const [note, quantity] of branch.now.notes) {
                sum[note] = (sum[note] || 0) + quantity;
            }
        }
        return [200, 100, 50, 20, 10, 5, 1, 0.5].map((note, index) => {
            const count = sum[note] || 0, x = 34 + (index % 4) * 180, y = index < 4 ? 74 : 222;
            return { note, count, x, y, coin: note < 5, ink: INK[note], total: note * count, layers: [...Array(Math.min(7, Math.ceil(count / 6))).keys()] };
        });
    }
    get totals() {
        const sum = (key) => this.picked.reduce((all, branch) => all + branch.now[key], 0);
        return { expected: sum("expected"), counted: sum("counted"), diff: sum("diff") };
    }
    /** how far the scale leans: a big difference leans more, up to 14 degrees */
    lean(branch) {
        const ratio = branch.now.diff / (branch.tolerance || 10);
        return Math.max(-14, Math.min(14, ratio * 4)) * (this.rtl ? -1 : 1);
    }
    move(days) {
        const day = new Date(this.state.d.day + "T12:00:00");
        day.setDate(day.getDate() + days);
        return this.load(day.toISOString().slice(0, 10));
    }
    cell(closing) {
        return !closing ? "none" : closing.flag ? (closing.diff < 0 ? "short" : "over") : closing.diff ? "near" : "even";
    }
}
registry.category("actions").add("branch_closing.overview", ClosingOverview);
