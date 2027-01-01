import { registry } from "@web/core/registry";
import { DeskPage, lateWord } from "@androw_desk/js/pieces";

/** Twelve glass tubes, one for each month: what came in, what is late, and what is still coming. */
export class InstallmentOverview extends DeskPage {
    static template = "sale_installments.Overview";
    source = ["sale.installment", "desk_data"];

    setup() {
        super.setup();
        this.state.month = this.state.month || null;
        this.lateWord = lateWord;
    }
    get tubes() {
        const top = Math.max(...this.state.d.months.map((month) => month.paid + month.late + month.left), 1);
        return this.state.d.months.map((month) => {
            const share = (value) => (value / top) * 100;
            return { ...month, total: month.paid + month.late + month.left, h: { paid: share(month.paid), late: share(month.late), left: share(month.left) } };
        });
    }
    get parts() {
        const { paid, late, left } = this.state.d;
        return [{ v: paid, c: "var(--good)" }, { v: late, c: "var(--bad)" }, { v: left, c: "rgba(255,255,255,.3)" }];
    }
    get share() {
        const { paid, late, left } = this.state.d;
        return Math.round((paid / (paid + late + left || 1)) * 100);
    }
    get rows() {
        const { rows } = this.state.d;
        return this.state.month ? rows.filter((row) => row.month === this.state.month) : rows.filter((row) => row.status === "late").sort((a, b) => b.late - a.late);
    }
    get soon() {
        return this.state.d.rows.filter((row) => row.status === "due");
    }
    pick(key) {
        this.state.month = this.state.month === key ? null : key;
    }
}
registry.category("actions").add("sale_installments.overview", InstallmentOverview);
