import { onMounted, onWillUnmount } from "@odoo/owl";
import { registry } from "@web/core/registry";
import { DeskPage } from "@androw_desk/js/pieces";

/** Each doctor's door: the number inside, who is next, and the day as a line. */
export class ClinicOverview extends DeskPage {
    static template = "clinic_queue.Overview";
    source = ["clinic.appointment", "desk_data"];

    setup() {
        super.setup();
        onMounted(() => (this.timer = setInterval(() => this.load(), 20000)));
        onWillUnmount(() => clearInterval(this.timer));
    }
    /** the busy doors come first: on a phone they are the ones you see */
    get doctors() {
        const busy = (doctor) => this.of(doctor, "inside").length * 100 + this.of(doctor, "waiting").length;
        return [...this.state.d.doctors].sort((a, b) => busy(b) - busy(a));
    }
    of(doctor, ...states) {
        return doctor.visits.filter((visit) => states.includes(visit.state));
    }
    queue(doctor) {
        return this.of(doctor, "waiting").sort((a, b) => a.number - b.number);
    }
    /** the day runs from the first visit of any doctor to the last one */
    get span() {
        const all = this.state.d.doctors.flatMap((doctor) => doctor.visits);
        const from = Math.floor(Math.min(...all.map((visit) => visit.from), 1440) / 60) * 60, to = Math.ceil(Math.max(...all.map((visit) => visit.from + visit.minutes), 0) / 60) * 60;
        return { from, size: Math.max(to - from, 60) };
    }
    get hours() {
        const { from, size } = this.span;
        return [...Array(size / 60 + 1).keys()].map((step) => ({ at: (step * 6000) / size, text: `${((from / 60 + step + 11) % 12) + 1}:00` }));
    }
    at(minute) {
        return ((minute - this.span.from) / this.span.size) * 100;
    }
    get waiting() {
        return this.state.d.doctors.reduce((sum, doctor) => sum + this.of(doctor, "waiting").length, 0);
    }
    total(state) {
        return this.state.d.doctors.reduce((sum, doctor) => sum + this.of(doctor, state).length, 0);
    }
    call(visit, method) {
        return this.press("clinic.appointment", [visit.id], method);
    }
}
registry.category("actions").add("clinic_queue.overview", ClinicOverview);
