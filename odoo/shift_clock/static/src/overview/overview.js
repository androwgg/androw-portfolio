import { registry } from "@web/core/registry";
import { DeskPage } from "@androw_desk/js/pieces";

/** Today as lanes against each person's shift, and the month as a card of punches. */
export class ShiftOverview extends DeskPage {
    static template = "shift_clock.Overview";
    source = ["shift.sheet", "desk_data"];

    month(step) {
        const [year, month] = this.state.d.month.split("-").map(Number);
        return this.load(new Date(Date.UTC(year, month - 1 + step, 1)).toISOString().slice(0, 10));
    }
    count(...states) {
        return this.state.d.people.filter((person) => states.includes(person.today.state)).length;
    }
    get span() {
        const all = this.state.d.people.map((person) => person.today);
        const from = Math.max(Math.floor(Math.min(...all.map((one) => Math.min(one.from, one.in || one.from)), 1440) / 60) * 60, 0);
        return { from, size: Math.max(Math.ceil(Math.max(...all.map((one) => Math.max(one.to, one.out || 0)), 60) / 60) * 60 - from, 60) };
    }
    at(minute) {
        return Math.min(Math.max(((minute - this.span.from) / this.span.size) * 100, 0), 100);
    }
    bar(from, to) {
        return `inset-inline-start:${this.at(from)}%;inline-size:${this.at(to) - this.at(from)}%`;
    }
    clock(minute) {
        const hour = Math.floor(minute / 60) % 24;
        return `${((hour + 11) % 12) + 1}:${String(minute % 60).padStart(2, "0")}`;
    }
    get hours() {
        const { from, size } = this.span;
        return [...Array(Math.floor(size / 120) + 1).keys()].map((step) => ({ at: (step * 12000) / size, text: this.clock(from + step * 120) }));
    }
    excuse(person, day) {
        if (day.state === "late" || day.state === "absent") {
            return this.action.doAction({ type: "ir.actions.act_window", res_model: "shift.excuse", views: [[false, "form"]], target: "new",
                context: { default_employee_id: person.id, default_date: day.date } }, { onClose: () => this.load(this.state.d.month) });
        }
    }
}
registry.category("actions").add("shift_clock.overview", ShiftOverview);
