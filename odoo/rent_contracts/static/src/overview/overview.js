import { registry } from "@web/core/registry";
import { DeskPage } from "@androw_desk/js/pieces";

/** The street at night: a lit window is a rented unit, a dark one is empty, a red one owes rent. */
export class RentOverview extends DeskPage {
    static template = "rent_contracts.Overview";
    source = ["rent.unit", "desk_data"];

    setup() {
        super.setup();
        this.state.unit = 0;
    }
    /** shops and storage are at street level, homes and offices above them, two to a floor */
    get street() {
        return this.state.d.buildings.map((building) => {
            const ground = building.units.filter((unit) => ["shop", "store"].includes(unit.kind)), above = building.units.filter((unit) => !ground.includes(unit));
            const floors = [];
            for (let index = 0; index < above.length; index += 2) {
                floors.unshift(above.slice(index, index + 2));
            }
            return { name: building.name, ground, floors };
        });
    }
    get picked() {
        const units = this.state.d.buildings.flatMap((building) => building.units.map((unit) => ({ ...unit, building: building.name })));
        return units.find((unit) => unit.id === this.state.unit) || units.sort((a, b) => b.late - a.late)[0];
    }
    look(unit) {
        return unit.late > 0 ? "late" : unit.status;
    }
    get bars() {
        const top = Math.max(...this.state.d.months.map((month) => month.paid + month.late + month.left), 1);
        return this.state.d.months.map((month) => ({ ...month, h: ["paid", "late", "left"].map((key) => (month[key] / top) * 100) }));
    }
    async newContract(unit) {
        await this.action.doAction({ type: "ir.actions.act_window", res_model: "rent.contract", views: [[false, "form"]], context: { default_unit_id: unit.id } });
    }
}
registry.category("actions").add("rent_contracts.overview", RentOverview);
